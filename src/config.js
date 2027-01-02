// config.js — game data only (balance, weapons, passives, enemies).
// No logic and no DOM: this file ports as-is to any engine (JSON/ScriptableObject/Resource).

const CONFIG = {
  targetViewWidth: 300,        // render pixels across the short side of the screen
  wideView: 0.79,              // a wide (desk) screen: its height × this counts as the short side (720 px tall → ×2)
  pixelsPerUnit: 1.7,          // art pixels per world unit (gameplay stays in world units)
  hero: { maxHp: 100, speed: 58, radius: 5, magnet: 38, iframes: 0.4,
          // Медальон возмездия: each wound strikes back, per level of the medallion: every foe within r + rPer × level
          // (× area) takes dmg × level (× might, so crits and the smith's bonus count) and is thrown back. Most of the bot's
          // wounds are the shamans' shots, with no one near: three medallions (48 forest runs) won 28 at dmg 12 r 34, 31 at
          // dmg 16 r 40; three Зачарованный щит 35, nothing given 32
          revenge: { dmg: 16, r: 40, rPer: 4, kb: 170 },
          // Знак ловчего: the toughest foe on the screen (most health left) is marked; the hero's blows on it are
          // dmg + dmgPer × level stronger (×1.3 at the first level, ×1.7 at the fifth). Struck down, it heals heal +
          // healPer × level and leaves xp times more crystals; the next mark comes gap s later. A mark that slips off the
          // screen by more than `margin` is dropped
          mark: { dmg: 0.2, dmgPer: 0.1, heal: 3, healPer: 1, xp: 1, gap: 1.2, margin: 10 },
          // Перламутровая раковина: a foe's shot that would wound the hero glances off with chance + chancePer × level
          // and flies straight back at `speed` at the foe nearest (within `seek`) to where it was shot from, or back the way it
          // came: dmg + dmgPer × level (× might)
          shell: { chance: 0.1, chancePer: 0.1, dmg: 14, dmgPer: 6, speed: 220, seek: 40 },
          // Туманная вуаль: a foe's shot in flight (the same plain shots the shell turns) within r + rPer × level (× area) of
          // the hero flies slow + slowPer × level slower (its time runs on as usual, so it melts away sooner)
          veil: { r: 26, rPer: 3, slow: 0.25, slowPer: 0.07 },
          // Подорожник: share + sharePer × (level − 1) of each wound goes into a pool (at most `cap` of the hero's health,
          // and never more than he is missing); once he has gone `wait` s unhurt, it mends back at `rate` health a second.
          // Another wound stops the mending and starts the wait again; any other healing fills the same gap first
          plantain: { share: 0.25, sharePer: 0.07, wait: 1, rate: 8, cap: 0.3 },
          // Часы с кукушкой: every `every` s (the first `first` s after they were found) the clock ticks for `warn` s over the
          // hero, then the cuckoo calls once a level, `beat` s apart; at each call every weapon works `extra` times more on top
          // of its own pace for `rush` s. With no foe within `near` the hands wait. `shut` s it takes to fade
          cuckoo: { first: 5, every: 15, warn: 1.2, beat: 0.7, rush: 0.3, extra: 4, near: 130, shut: 0.5 },
          // Шапка-невидимка: when it is rested, a foe's blow that would wound the hero lands on thin air (`grace` s nothing else
          // can wound him either) and the cap hides him for dur + durPer × (level − 1) s: all but guardians, elites and the Lord
          // lose him, rush (`rush` × their pace) to where they last saw him and mill about there within `claw`, doing nothing
          // else, and he walks right through them. Then it rests rest + restPer × (level − 1) s
          hat: { dur: 2, durPer: 0.5, rest: 24, restPer: -2, first: 2, grace: 0.4, rush: 1.25, claw: 9 },
          // Коромысло: two pails on a yoke across the hero's shoulders, filled by turns, a crystal of xp each time (`need` +
          // needPer × (level − 1) to a pail; one that is full lets the other have them). The left one holds dead water: full, and
          // `min` foes within reach, it goes over where they stand thickest, a wave `len` × area long that widens from `near` to
          // `far` to each side as it runs for `run` s: dmg + dmgPer × (level − 1) to each, thrown on by `kb` and wet for `wet` s
          // (slowed). `rest` s between two waves. The right one holds living water: full, and the hero short of that much health,
          // it is poured over him for heal + healPer × (level − 1); `drink` s between two
          yoke: { need: 16, needPer: -2, rest: 4, min: 3, len: 105, near: 13, far: 34, run: 0.75, dmg: 16, dmgPer: 8, kb: 190, wet: 1.2, heal: 4, healPer: 1, drink: 9 },
          // Ванька-встанька: every every + everyPer × (level − 1) s (the first `first` s after he was found), once `need` foes are
          // within `near`, a wooden roly-poly hops `off` out towards them (`rise` s) and teases them for `life` s: walkers within
          // call × area go for him, not for the hero. He sways, `beat` s to a side, `start` of a full lean at first, `keep` of
          // it left with each swing; whoever stands at him (within `touch`) shoves him, `push` more lean apiece, up to `most`,
          // and he goes over away from them and comes back at them. At the end of each swing his head strikes everyone on that
          // side within (reach + far × lean) × area: dmg + dmgPer × (level − 1), `soft` of it for no lean at all, thrown back by
          // kb + kbFull × lean. The hero running into him gives him a full lean (`shove` near, `rest` s between two), dashing
          // sets him whirling for `spin` swings, all round at once. At the end he hops up and comes down hard (`bow` × the
          // blow within bowR × area, dazed `daze` s), and is gone; also once the hero is `far0` off
          vanka: { first: 3, every: 14, everyPer: -1, near: 85, knot: 30, need: 4, off: 24, rise: 0.45, life: 5, call: 80, stop: 13, beat: 0.48, start: 0.35, keep: 0.92, touch: 13, push: 0.15, most: 4,
                   reach: 19, far: 20, dmg: 8, dmgPer: 3, soft: 0.5, kb: 15, kbFull: 35, shove: 13, rest: 1, spin: 4, bow: 1.5, bowR: 36, kbBow: 190, daze: 0.9, fall: 0.36, off0: 0.75, far0: 260 },
          // Стеклянные бусы: a wound snaps the string (not again for every + everyPer × (level − 1) s) and n + nPer × (level − 1) beads
          // roll out all round from him, v[0]–v[1] at first, slowed by `fric`. Whoever treads on one (all but guardians, `over`:
          // those that fly, and those that float) falls on his back, away from the hero: dmg + dmgPer × (level − 1), slid by `kb`,
          // `down` s neither stepping nor biting (an elite only reels, half as long); he doesn't slip again for `again` s after. As he goes
          // over he knocks down up to `fan` more behind him, `step` s later, within `reach` of where he falls, for `share` of the
          // blow, and they the next, `chain` times. The bead shoots out from under his foot (`kick`) and rolls on; under the
          // `trips`th it cracks. After `wait` s the hero can gather them (within `pick`): each mends `mend` and brings the new
          // string `quick` s nearer. Those left are gone after `life` s, blinking for the last `blink`
          beads: { every: 15, everyPer: -1, soft: 0.5, n: 10, nPer: 2, v: [60, 150], fric: 1.9, over: ['bat', 'vulture', 'wraith'], dmg: 16, dmgPer: 8, kb: 60, down: 1.8, again: 1.5,
                   fan: 2, step: 0.1, reach: 13, share: 0.6, chain: 2, kick: 75, trips: 3, wait: 0.7, pick: 14, mend: 1, quick: 0.3, life: 12, blink: 1.5 },
          // Охотничий рог: every need + needPer × (level − 1) foes felled in one streak (Серия: no wound, no pause over
          // CONFIG.streak.gap) the horn sounds, though never again within rest + restPer × (level − 1) s of the last call
          // (the count runs on meanwhile): every foe within (r + rPer × level) × area is thrown back kb (elites a third of
          // it, as any blow; guardians stand) and a plain one (as Страшная личина would scare) runs off for `fear` s
          horn: { need: 30, needPer: -4, rest: 6, restPer: -0.5, r: 54, rPer: 6, kb: 150, fear: 4 },
          // Медвежья лапа: every blow throws foes back kb × level harder; a foe flying faster than `min` that crashes into
          // another (ahead of it, touching) knocks it over: share + sharePer × level of the blow that threw it (at least
          // dmg + dmgPer × level; × might), times its speed over `ref` (at most `cap`), and sends it on at `pass` of that
          // speed (elites less), so a pack goes over like skittles. The flyer keeps `keep` of its speed; one foe is knocked
          // again only after `cool` s. Three levels since C168 (was five at 0.2 / 3 / 0.1 a level): the last one as strong as
          // the fifth was, and it takes no item slot (`free` in PASSIVES)
          paw: { kb: 1 / 3, min: 40, dmg: 6, dmgPer: 5, share: 0.8, sharePer: 0.17, ref: 100, cap: 1.5, pass: 0.6, keep: 0.35, cool: 0.3 },
          // Чаша мудреца: a crystal of experience picked up counts twice with the chance PASSIVES.chalice.per × level (all of
          // its value, Мудрость and the druid's bonus included). Its gold twin and «×2» rise off the hero at most once in
          // `fxGap` s (late in a run a vacuumed field brings hundreds a second), and so does its chime
          sage: { fxGap: 0.12 },
          // Огниво: a blow (not a scorch: a flame tick, a burn, poison) sets the foe alight with the chance PASSIVES.flint.per
          // × level: it burns `t` s, `k` of the blow every BURN.every s (a stronger fire it already has is kept), and one that
          // dies burning sets its neighbours alight (spreadFire). Its sparks and strike show at most once in `fxGap` s
          flint: { t: 3, k: 0.3, fxGap: 0.08 },
          // Лисий хвост: a foe's blow (a bite, a shot, its rope or sting: anything that comes from a foe, not a map's fire
          // or a trial's ring) misses with the chance PASSIVES.foxtail.per × level. The hero is out of reach `iframes` s
          // after (or the next frame's touch would try again) and runs `speed` times as fast for `t` s
          fox: { iframes: 0.4, speed: 1.25, t: 0.8 },
          // Страшная личина: a plain foe that comes within `reach` of touching the hero takes fright with the chance
          // PASSIVES.dread.per × level, tried every `every` s while it stays that near: for `t` s it runs from him at `run`
          // of its pace, bites no one and does nothing else; after it cannot be scared again for `rest` s. Not guardians,
          // elites, a magpie, a statue head, eggs, links of a chain, nor one busy at something (a windup, a latch, a dive)
          dread: { reach: 14, every: 0.5, t: 1.6, run: 1.3, rest: 4 },
          // Калёный наконечник: a shot of the hero's (an arrow of the magic bow, a soul's pale fire, an idol's dart, a blown
          // shot thrown back; not a captive archer's arrow) that would stop in a foe flies on through it with the chance
          // PASSIVES.temper.per × level, at most `most` times for one shot; each time it does it glows hotter and strikes
          // `heat` of its first damage harder. Its sparks and clink show at most once in `fxGap` s
          temper: { most: 3, heat: 0.25, fxGap: 0.06 },
          // Искра в склянке: a blow that fells a foe with damage to spare throws PASSIVES.spill.per × level of what was left
          // over as a spark at the nearest other foe within `r` (not one a spark is already flying at). It flies `fly` s and
          // strikes as it is (might and crits are already in it, so they are not counted twice), at `kb`. A foe the spark
          // fells throws one on in turn, at most `hops` in a chain; less than `min` is not thrown
          spill: { r: 46, fly: 0.07, hops: 3, min: 1, kb: 25 },
          // Волчий капкан: while the hero runs, a trap is set at his feet `back` behind him every `every` s (`everyPer` less
          // a level), no nearer than `gap` to another armed one, at most `max` armed (the oldest goes). The first walker
          // whose feet come within `r` of it springs it: `dmg` (+ `dmgPer` a level), then held fast `hold` s (+ `holdPer`),
          // and while held every blow on it strikes `frail` harder; a guardian or the Lord only wounded. An armed trap rusts
          // away after `life` s; a sprung one opens `open` s after its foe is free (or `slip` further off, knocked out of
          // it) and is set again, `bites` catches in all, with at least `reset` s of its life left. Forest 48, five levels
          // from the start: one bite, every 4 s, no `frail`: 23 wins (24 without); as now 28 and 22 on two seed samples
          // (24 and 20 without); every 2 s, held 1.5 s: 28
          trap: { every: 2.5, everyPer: -0.3, back: 6, gap: 14, max: 8, r: 4, dmg: 16, dmgPer: 8, hold: 1.2, holdPer: 0.2, life: 16, open: 0.3, slip: 7, bites: 3, reset: 4, frail: 0.5 },
          // Свисток ласки: a weasel trots at the hero's heels; every `every` s (`everyPer` less a level) it runs at `speed` to
          // the best gem lying beyond the magnet's reach and within `reach` (the richest, the nearer the better: value / (1 +
          // d / `near`)), and there every gem within `scoop` (+ `scoopPer` a level) flies to the hero as if the magnet had
          // caught it; then it runs back. `home`: how far behind his heels it trots. Forest, level 5 from the start, two 48-run
          // samples: 21 and 23 wins vs 22 and 17 without it, median life 869 / 871 s vs 466 / 424 (~170 errands, ~1 500 gems a run)
          weasel: { every: 6, everyPer: -0.6, reach: 240, near: 100, scoop: 24, scoopPer: 6, speed: 150, home: 9 },
          // Табунщик's swing (stat lassoSpin = how long one turn takes): once his noose has a foe, he swings it once round
          // himself before he lets go. It is drawn in to `r` from him in the first `grow` s; every foe it touches on the way
          // round (within the two foes' radii + `pad`) takes `dmg` of the lasso's blow and is knocked `kb` away from him,
          // once a turn. Then it flies on out along the way it was going, the lasso's `toss` beyond the circle
          spin: { r: 26, grow: 0.12, dmg: 0.6, kb: 70, pad: 3 },
          // Княжна's shatter (stat crownSplit = how many): a shard of her crown that fells a foe bursts there into that many
          // smaller ones, fanned `a` either side of its way on; each carries `dmg` of its blow, stops in the first foe it meets
          // and flies `life` of the whole shard's way. They do not burst again
          shatter: { a: 0.45, dmg: 0.6, life: 0.5 },
          // Свечница's stubs (stat dollMelt): each foe a pin of hers fells leaves a pool of wax `r` wide (`flat` of it deep)
          // for `life` s, at most `max` at once (the oldest goes). A walker in it is slowed for `slow` s at a time and has
          // wax on it for `tag` s after it is out: the doll pricks it along with the kinds it chose. A guardian only gets
          // the wax on it
          stub: { r: 14, flat: 0.6, life: 6, max: 14, slow: 0.4, tag: 3 },
          // Метельщица's leaves (stat leafHeap): where a pile of `min` foes or more was struck, a heap of dry leaves `r` wide
          // (`flat` of it deep) lies smouldering for `life` s, at most `max` at once. A walker that steps in it catches fire
          // for `burn` s, `k` of the broom's damage a tick. A heap the broom passes over goes along with the pile: it counts
          // for `as` foes more, and the whole pile catches fire
          leaf: { min: 3, r: 14, flat: 0.62, life: 7, max: 8, burn: 2, k: 0.4, as: 3 },
          // Зеркальщица's mirrors (stat glass): every `every` s she sets one down behind her (not within `apart` of another, `max`
          // at once). When a hare of light lands within `reach` of one, its reflection leaps out of the glass to the spot
          // across from there, onto the thickest of the foes within `aim` of it (if there is anybody), and burns them for `share`
          // of the hare's blow. `gap`: s between two reflections out of one mirror, `open`: s before a new one works. After
          // `uses` reflections, or `life` s, it shatters: the splinters strike all within `burst` for `burstK` of the blow
          glass: { every: 4, apart: 40, max: 3, reach: 100, aim: 40, share: 0.7, gap: 0.25, open: 0.3, uses: 5, life: 14, burst: 28, burstK: 1.2 },
          // Лоскутница's quilts (stat quilt): each foe she has sewn that falls, whoever fells it, and each that falls under a quilt
          // leaves a scrap of cloth. Out of `need` scraps she makes a quilt and throws it over the thickest of the foes within
          // `range` (`min` of them at least), `lead` nearer to her than they stand now. It flies `fly` s and lies for `lie` s,
          // `hw` × `hh` to each side: whoever is under it can't step, bite or shoot (an elite for `elite` of the time, a
          // guardian throws it off), and blows wound it `frail` more. `off`: s it takes to come apart, `gap`: s between two quilts
          // Гребень Яги (stat comb): with `need` foes or more within `near` of the hero he throws a comb at them, every + everyPer × (level − 1) s
          // apart. It flies `fly` s to a place `back` towards the thick of them, and in `grow` s a wood stands there: an ellipse half + halfPer ×
          // (level − 1) to each side across the way to them, `deep` along it. For stand + standPer × (level − 1) s whoever steps in is caught: it
          // creeps on at `creep` of its pace (an elite at `elite`), neither bites nor shoots; a shot sticks in the trees; a guardian walks through,
          // and so does the hero. `warn` s before the end the trees creak, then for `fall` s they fall away from him, on both sides if he stands
          // among them, and `blow` s into it strike whoever is caught or stands within `reach` of the wood on that side: dmg + dmgPer × (level − 1),
          // `up` more by the minute, dizzy for `daze` s. Wild strawberries ripen among the trees, berry + berryPer × (level − 1) of them: whoever is wounded
          // and passes within `pick` of one gets heal + healPer × (level − 1) health
          comb: { first: 5, every: 13, everyPer: -0.8, need: 4, near: 58, fly: 0.3, back: 14, half: 40, halfPer: 4, deep: 19, grow: 0.3, stand: 4.4, standPer: 0.35, creep: 0.1, elite: 0.35,
                  warn: 0.7, fall: 0.55, blow: 0.4, reach: 26, dmg: 20, dmgPer: 8, up: 0.12, kb: 130, daze: 0.9, berry: 2, berryPer: 0.75, heal: 3, healPer: 0.25, pick: 12 },
          // Рукавичка (stat mitten): with `need` foes or more within `near` of the hero, or a shot that would strike him in `dread` s, he drops his mitten, every
          // everyPer × (level − 1) s apart: it flies `air` s to where they stand thickest (`heap` round), toss[0]..toss[1] from him, and grows as big as a hut. For `life` s
          // foes within `call` hurry in out of the cold (`rush` × their speed), one every `gap` s through the cuff (cuff[0]..cuff[1] from its middle as it fills, `mouth` how near),
          // each `into` s on its way; there is room + roomPer × (level − 1) places, one bigger than `big` takes two. Till it is full it also catches the shots within `shots` of it.
          // Then it lies stuffed for `wait` s. If he comes within `on` of it with `least` foes in it, or stuffed, he puts it on: each foe in it was worth heal + healPer ×
          // (level − 1) health, and out they fly, one every `volley` s, to where the crowd is thickest, `fly` far at `v`, bowling over whoever they meet: dmg + dmgPer × (level − 1), `share`
          // of it to those they meet, `daze` s dizzy. For warm + warmPer × foes s the warm mitten on his hand wards off pads + 1 for every `per` foes blows, `spare` s between two, and
          // slaps whoever stands on that side within `slap` for `palm` of the damage. Not put on in time, it bursts: they fly `out` far all ways with `loose` of the damage. `up`: all of it stronger by the minute
          mitten: { first: 5, every: 23, everyPer: -1, need: 4, near: 62, dread: 0.3, heap: 28, toss: [24, 42], air: 0.35, life: 5.5, call: 63, rush: 1.5, gap: 0.16, into: 0.2, cuff: [9, 17], mouth: 7, room: 5, roomPer: 1, big: 6.6, shots: 50, wait: 4.5,
                    least: 3, on: 15, heal: 1, healPer: 0.25, volley: 0.08, fly: 105, v: 260, pad: 2, dmg: 18, dmgPer: 7, share: 0.6, kb: 150, daze: 1, warm: 3, warmPer: 0.25, pads: 1, per: 4, spare: 0.35, slap: 30, palm: 0.8, out: 52, loose: 0.6, up: 0.12 },
          // Удочка (stat rod), «Ловись, рыбка, большая и маленькая»: every + everyPer × (level − 1) s apart, with `need` foes within `reach`, he casts his line (`fly` s in the air) where they stand thickest, `near` to `far` from him. Round the float a pool
          // of `pond`; after `nib` s the biggest plain foe in it bites (`hooks` of them, one more every other level), nobody within `wait` s: he winds it in and tries again in `again` s. The hooked ones are held fast and bite nobody; and the fish makes off, `line` from him, round him towards where he is running, `swim` rad a second: he has `win` s to run `pull` away from it, turning as it does (so much of each
          // step counts as leads straight away from it, and `slack` of it is lost if it leads towards it): out they fly, `air` s over his head, and come down where they stand thickest within `wide` rad of his way and `close` to `deep` from him (nobody there: `ahead` of him, `fan` apart): dmg + dmgPer × (level − 1), `size` more for each unit of its radius over 5, `row` for each one in a row before it (`rowMax` at most), to all within r + rPer × (level − 1), thrown `kb`,
          // stunned for `daze` s, an elite × `big`, a guardian × `boss`, the catch itself `life` of its full health on top. While he runs away from the fish (`sure` of his step or more leads away from it) nobody can hurt him (`calm` s on). Then he runs × `quick` for `dart` s, and nobody can hurt him for `guard` s. Then he casts again at once, `bout` times in all. Too late: it is off the hook, dizzy for `slip` s, the row is over and so is the
          // fishing. Every `can` of them make a fish soup: soup + soupPer × (level − 1) health, and its steam throws all within `steam` back (`push`). `up`: the blows grow so much a minute
          rod: { first: 5, every: 7, everyPer: -0.4, need: 3, hooks: 2, reach: 84, near: 22, far: 74, fly: 0.35, pond: 26, nib: 0.5, wait: 2, again: 2.5, win: 2.4, pull: 32, line: 48, swim: 1.5, haul: 70, lag: 0.3, slack: 0.5, sure: 0.5, calm: 0.15, air: 0.5, ahead: 60, fan: 0.5, wide: 1, close: 34, deep: 82, dmg: 42, dmgPer: 7, up: 0.14, size: 0.05, row: 0.08, rowMax: 8, life: 0.3,
                 big: 1.5, boss: 2.5, r: 34, rPer: 2, kb: 150, daze: 1.2, slip: 0.5, bout: 3, quick: 1.2, dart: 0.7, guard: 0.35, can: 4, soup: 7, soupPer: 1, steam: 56, push: 140 },
          // Море в бутылке (stat sea), the children's game «Море волнуется раз»: every + everyPer × (level − 1) s apart, with need + needPer × minutes foes within `reach`, the bottle tips over (`pour` s) and pours out three waves, one in
          // `beat` s. Each rises `back` behind the hero and rolls `len` past where he stood at `v`, the way he ran as it rose, wide + widePer × (level − 1) to each side, the edges `curve` ahead of the middle. Whom its crest (`thick` deep) finds
          // it carries along, drawing them together (`draw`): an elite by `heavy` of the way, a guardian stays put; wash + washPer × (level − 1) damage (a guardian × `boss`), dizzy for `tumble` s; shots in its way are washed off; he runs × `surf`
          // with it, and nobody can hurt him then (`guard` s ahead); among the figures he runs × `rush`. Then «Замри!»: who got wet stands as a figure of the sea for hold + holdPer × (level − 1) s (an elite × `stiff`), bites nobody, and its shell lets only `shell` of any blow through; in the first `part` s they move `gap` apart, so that he can run among them. After `hush` s the hero touches one (`touch` beyond his size and its own)
          // and it bursts: dmg + dmgPer × (level − 1), `more` more for each further wave it was in, and `life` of its full health, an elite × `big` instead, `share` of it to all within `r`, thrown `kb`, dizzy for `daze` s. Every `healPer` of them gives 1 health; all of them in time,
          // and at least `least`: `all` more. `up`: the blows grow so much a minute
          sea: { first: 6, every: 24, everyPer: -1, need: 6, needPer: 0.5, reach: 100, pour: 0.45, beat: 1, v: 150, back: 34, len: 116, wide: 62, widePer: 5, thick: 15, draw: 1, curve: 16, heavy: 0.35, surf: 1.3, rush: 1.3, guard: 0.12, tumble: 0.4, wash: 3, washPer: 1,
                 up: 0.14, hold: 3.3, holdPer: 0.2, stiff: 0.6, shell: 0.3, hush: 0.35, part: 0.45, gap: 7, touch: 11, dmg: 26, dmgPer: 9, more: 0.35, life: 0.3, big: 1.5, boss: 2.5, r: 30, share: 0.5, kb: 150, daze: 0.6, healPer: 4, least: 6, all: 3 },
          // Уздечка (stat uzda), a bridle with a spell on it: every + everyPer × (level − 1) s apart, with `need` foes within `reach`, it flies out (`air` s) and bridles a plain one of them, of a kind he has not ridden yet, the strongest; that one
          // runs up under the hero (`hop` s) and carries him for time + timePer × (level − 1) s. It goes where the stick points, turning `turn` rad/s, never quite still (`slow`); × `v` as fast as he walks, up to `vMore` more after `rise` s straight ahead (a
          // gallop), and quicker or slower as it was itself (`quick`: its own speed that counts as 1, `least`, `most`). Whoever is before its breast, `body` + its size round, is trodden down (once in `again` s): dmg + dmgPer × (level − 1) (`up`: more by the minute,
          // `gal`: more at a gallop, `heft`: more by its size), an elite × `big`, a guardian × `boss`, thrown aside by `kb`, dizzy for `daze` s. Turn it round sharply (more than `rear` rad), and it rears and strikes out with its hind legs where it was going:
          // all within `kickR` and `kickA` rad for kick + kickPer × (level − 1), thrown `kickKb`, a guardian × `kickBoss`, shots there break, not sooner than `kickEvery` s. Wounds go to the mount, it bears `lives` (one more from the size `big2`), `guard` s apart.
          // At the end (or at a dash) he jumps off, `safe` s nobody can hurt him, and it runs on alone, straight ahead, for `run` s at `runV`, treading × `runK`, and drops
          uzda: { first: 5, every: 36, everyPer: -1.5, need: 4, reach: 84, air: 0.4, hop: 0.3, time: 5, timePer: 0.25, slow: 0.45, v: 1.15, vMore: 0.4, rise: 1.2, turn: 5, quick: 28, least: 0.9, most: 1.2, body: 8, again: 0.7, dmg: 12, dmgPer: 4, up: 0.14, gal: 0.6, heft: 0.15,
                  big: 1.4, boss: 2, kb: 150, daze: 0.5, rear: 1.9, kick: 26, kickPer: 9, kickR: 46, kickA: 1.05, kickKb: 260, kickBoss: 2.5, kickEvery: 0.8, stand: 0.24, lives: 4, big2: 7, guard: 0.5, safe: 0.5, run: 1, runV: 190, runK: 1.5 },
          // Платок для жмурок (stat zhmur), blind man's buff: every + everyPer × (level − 1) s apart, with `need` foes within `reach`, the hero throws a kerchief over the eyes of the strongest plain one, no nearer than `from`; `air` s
          // in the air, `spin` s they spin him round. Then for time + timePer × (level − 1) s he is «it»: no weapon touches him, he feels his way at `v` (turns `turn` rad/s) to where the hero clapped last (every `clap` s). All plain
          // foes within call + callPer × (level − 1) of him come running at `run` to tease him, `ring` out of his reach (+ `row` for the second and the third row), stand there and hold their breath: they bite nobody, cast nothing. Whomever his arms meet, arm + armPer × (level − 1) farther than he is wide, is caught: dmg + dmgPer × (level − 1)
          // (`up`: more by the minute), an elite × `big`, a guardian × `boss` (these again after `again` s, off a guardian he bounces for `back` s), thrown aside by `kb`, dizzy for `daze` s; shots break on his arms. Each one gives
          // the hero heal + healPer × (level − 1) health. `win` or more, and the game is won: `mend` health, crystals within `pull` fly to him, the next one `sooner` s sooner. If he catches the hero, from `fair` s on, it is over at once
          zhmur: { first: 5, every: 32, everyPer: -1.5, need: 5, reach: 92, from: 34, air: 0.45, spin: 0.7, time: 6, timePer: 0.4, v: 50, turn: 6, clap: 0.6, call: 100, callPer: 4, run: 85, ring: 7, row: 9, arm: 9, armPer: 1, dmg: 24, dmgPer: 8, up: 0.14,
                   big: 1.5, boss: 3, again: 1.2, back: 0.4, kb: 150, daze: 0.8, heal: 0.3, healPer: 0.05, win: 8, mend: 5, pull: 120, sooner: 3, fair: 0.8, far: 230 },
          // Молодильное яблоко (stat apple): every + everyPer × (level − 1) s apart, with `need` foes or more together within `reach`, the hero throws a golden apple there, `air` s in the air. It bursts:
          // whoever is within r + rPer × (level − 1) of it, most + mostPer × (level − 1) of the plain ones, is a child again for life + lifePer × (level − 1) s. No weapon touches a child, nor does it bite:
          // it runs away from the hero (`v`, for `go` s, then it looks back for `look` s; farther than `far` it only teases him), and he is «it», `chase` times as fast. Whom he tags, `arm` farther
          // than he reaches, goes home, for good, and leaves its crystal and heal + healPer × (level − 1) health. All of them tagged, `least` or more: his second youth, `mend` health, `young` × his
          // speed for `glad` s, the next apple `sooner` s sooner. Not tagged they grow up again, `daze` s dizzy. Elites and guardians the apple only hits: dmg + dmgPer × (level − 1), `up` more by the
          // minute, a guardian × `boss`; shots within reach of the juice fizzle out
          apple: { first: 4, every: 20, everyPer: -1.2, need: 3, reach: 78, air: 0.55, r: 40, rPer: 3, most: 7, mostPer: 1, life: 5, lifePer: 0.4, v: 36, go: 0.7, look: 0.35, far: 72, chase: 1.15, arm: 6, heal: 1, healPer: 0.5,
                   least: 4, mend: 6, young: 1.25, glad: 4, sooner: 4, daze: 0.6, dmg: 26, dmgPer: 8, up: 0.14, boss: 3, kb: 90 },
          // Неразменный пятак (stat pyatak), which always comes back to its owner: every + everyPer × (level − 1) s apart, the blow of a foe about to wound the hero is bought off: no wound, and for
          // `safe` s nobody can touch him. The coin flies at `v` to a plain foe about `toss` away from him, `reach` at most. It holds the coin up and admires it for `hold` s, neither walks nor bites,
          // and the others within `call` leave the hero and crowd round it (`rush` × their speed, `stop` from it), biting nobody. Felled in that time, it drops the coin, and home that comes from head
          // to head, `hops` + hopsPer × (level − 1) of them, no more than `leap` from one to the next: dmg + dmgPer × (level − 1) each, `up` more by the minute, `daze` s dizzy. With it comes the change:
          // back + backPer × (level − 1) of the wound it bought off as health, a coin of gold for `gold` heads or more, and the next ransom `quick` s sooner. Not felled, the coin slips from its
          // fingers and flies home with nothing. No one takes it near a guardian or an elite: then it rolls `roll` away and lies for `lie` s; picked up within `pick`, it is ready `quick` s sooner too
          pyatak: { first: 3, every: 18, everyPer: -1.5, safe: 0.6, toss: 52, reach: 95, v: 250, hold: 4.5, call: 70, rush: 1.25, stop: 12, hops: 2, hopsPer: 1, leap: 62, dmg: 16, dmgPer: 3, up: 0.14, kb: 70, daze: 0.7,
                    back: 0.5, backPer: 0.1, gold: 3, quick: 3, roll: 46, rolls: 0.6, lie: 6, pick: 13 },
          // Клубок-путеводник (stat clew): with `need` foes or more within `near` of the hero, or a shot that would strike him in `dread` s, a ball of red wool leaps down and rolls off, every +
          // everyPer × (level − 1) s apart: first the way where the fewest stand within `far` (those to the sides and behind count `away`, his own way `keep`), then every `ask` it looks `look`
          // ahead and turns aside from whoever is within `see` of there, by `turn` rad/s at most. It rolls at `v`, `len` + lenPer × (level − 1) far, and knocks aside
          // whom it meets (`r` its radius, bump + bumpPer × (level − 1), dizzy for `daze` s). Behind it lies the thread, a point every `gap`. He winds up each
          // point he comes within `on` of (what he skips is lost); for `hold` s after each he runs `speed` × faster, no foe's blow or shot can
          // touch him (`spare` s between two that miss), and whoever is within `trip` of him falls for `down` s. The whole thread gives heal +
          // healPer × (level − 1) health. All wound up, the ball rolls back over those who chase him, at `back`, big[0]..big[1] in radius and `least`..1 of
          // dmg + dmgPer × (level − 1) by how much of the thread he wound; all blows are `up` stronger by the minute. Not touched for `wait` s it is gone
          clew: { first: 4, every: 15, everyPer: -1.1, need: 4, near: 62, dread: 0.3, far: 130, keep: 0.5, away: 0.2, ask: 12, look: 28, see: 36, turn: 7, v: 215, len: 140, lenPer: 8, r: 5, bump: 10, bumpPer: 4, kb: 120, daze: 0.6, gap: 6,
                  on: 13, hold: 0.45, speed: 1.25, spare: 0.25, trip: 8, down: 1.2, heal: 6, healPer: 1.5, wait: 4.5, back: 165, big: [6, 12], dmg: 24, dmgPer: 9, least: 0.4, up: 0.12, shove: 150 },
          // Сон-трава (stat yawn): with `need` foes or more within `at` of the hero the nearest one yawns, and with it the `casters` nearest
          // shooters within `sees`, every + everyPer × (level − 1) s apart. A yawn takes `yawn` s and catches: `gap` s into it the `fan`
          // nearest within `reach` who haven't yawned yet start yawning too (a shooter counts as `keen` nearer), most + mostPer × (level − 1)
          // of them at one go. Whoever has yawned falls asleep for nap + napPer × (level − 1) s (an elite `elite` of that, a guardian never
          // yawns): it neither walks, bites nor shoots. The first blow (not a burn) strikes a sleeper deep + deepPer × (level − 1) harder and
          // wakes it, dazed for `groggy` s. `dream` foes caught at one go bring a prophetic dream: the next blow at the hero turns out to
          // have been that dream, he is out of reach for `awake` s, and whoever dealt it yawns
          yawn: { first: 4, every: 14, everyPer: -1, at: 95, need: 4, sees: 128, casters: 2, yawn: 0.75, gap: 0.24, fan: 2, reach: 40, keen: 14, most: 10, mostPer: 4, nap: 3.2, napPer: 0.35, elite: 0.5, deep: 1, deepPer: 0.15, groggy: 0.5, dream: 8, awake: 0.9 },
          // Игрушечник (stat clack) carries a Bogorodskoye toy: a peasant and a bear on two sliding bars, each with a hammer, an anvil between them. While he
          // runs the bars are drawn (`least` … `most` units of way since the last blow, a dash counts); a sharp turn (the cosine to where he was heading, smoothed over
          // `ease` s, under `turn`) lets them go and one of the two strikes the ground, by turns: the peasant hits hard (`dmg`), the bear flings them
          // wide (`kb`) and leaves them dizzy for `daze` s. `r`, `dmg`: at the shortest and at the full run; `grow`: more damage by the minute; standing
          // still for `keep` s lets the bars slip back; with nobody within the blow they stay drawn. A whipped top that spins within the blow flies off as if lashed, enemy shots in it are knocked down; for `guard` s
          // (at the shortest and at the full run) nobody can hurt him
          clack: { least: 36, most: 100, rest: 0.8, turn: -0.2, ease: 0.2, keep: 0.6, grow: 0.1, guard: [0.2, 0.6],
                   man: { r: [24, 42], dmg: [14, 46], kb: 70, daze: 0 }, bear: { r: [34, 60], dmg: [6, 18], kb: 190, daze: 0.9 } },
          // Коза-дереза (stat goat): a run of `least` … `most` units without a sharp turn (the cosine to where she was heading, smoothed over `ease` s, under
          // `turn`; standing for `keep` s ends it too) and her horns are down. The first foe before her (the bodies within `reach` of one another, the cosine
          // to her way over `cone`) cannot bite her: she tosses it, and it flies `fly` units on along her way at `v`, knocks aside all it meets (bodies within `pad`:
          // `share` of the blow, `side`, dizzy for `daze` s) and enemy shots, and takes its `dmg` on landing. `fly`, `dmg`, `guard`: at the shortest and at the
          // full run; `grow`: more damage by the minute. An elite, a guardian and whoever a noose would not hold stays where it is: `big` times the blow,
          // `stagger` s it walks slowly, and the `near` ones behind it get a `share`. `guard`: s when nobody can hurt her; `rest`: s to the next butt. Every `row`-th butt, each within `lull` s of the one
          // before and no wound between, she stamps: `wait` s later all within `r` are struck, dizzy, their shots fall. While the horns are down they break enemy shots that
          // come within `parry` of her from before her, as many as there are
          goat: { least: 28, most: 80, turn: 0.2, lose: 0.6, ease: 0.25, keep: 0.4, rest: 1.2, reach: 13, cone: 0.35, parry: 14, dmg: [24, 48], grow: 0.15, big: 1.8, near: 30, fly: [70, 115], v: 290, edge: 12,
                  pad: 4, share: 0.65, side: 130, daze: 0.9, kb: 150, stagger: 1.2, guard: [0.4, 0.75], row: 3, lull: 9, stomp: { wait: 0.36, r: 62, dmg: 14, kb: 70, daze: 1.3 } },
          // Кот учёный (stat bayun): «идёт направо — песнь заводит, налево — сказку говорит». `way` units of way to the right fill the right half of the chain at
          // his feet, as many to the left the left one (only the way sideways counts). Heading right with the right half full, he sings as soon as a foe stands before him
          // (the cosine to his way over `cone`) within `r`: the song runs ahead at `v`, strikes, throws back, leaves dizzy for `daze` s and breaks enemy shots. Heading left with
          // the left half full, he tells a tale to the `n` nearest within `r`: they sleep for `nap` s (an elite `elite` of it; Сон-трава's sleep, the first blow at a sleeper is
          // twice as hard), a guardian walks slowly for `slow` s, shots within `r` fall. `rest`: s from one to the next. A song and a tale within `keep` s of each other:
          // `wait` s after the second the golden chain runs round him, `r` wide, opening for `open` s and turning for `hold` s: it strikes whoever crosses it, the same
          // foe not for `again` s, throws it out, and shots break on it (`w`: how thick it is). `grow`: more damage by the minute; `guard`: s when nobody can hurt him as it opens
          bayun: { way: 180, rest: 0.7, grow: 0.14, guard: 0.45, song: { r: 88, v: 240, cone: 0.5, dmg: 12, kb: 95, daze: 0.4 }, tale: { r: 74, n: 6, nap: 1.8, elite: 0.5, slow: 1.6 },
                   chain: { keep: 9, wait: 0.45, r: 56, w: 7, open: 0.25, hold: 1.1, again: 0.7, dmg: 15, kb: 45, daze: 0.4 } },
          // Птичница (stat divo) and her wonder goose, out of the tale «Диво дивное, чудо чудное»: whoever touches it sticks to it, and whoever touches him sticks too. The goose waddles `back` units behind her along the way she has come, the plain foes
          // stuck behind it, `step` apart; within `touch` of the goose or of any of them (edge to edge) the next one sticks, at the least `beat` s after the last, up to `most` + `mostPer` a minute; gold draws them: within `lure` of the goose or of the last in the string they are pulled to it, `pull` a second. They walk after her (no faster than `run`), bite nobody,
          // and a shot that comes at them stays in them. The last one within `catch` of her (edge to edge), `need` or more of them in the string and the first `least` s in it (once he is nearer than `lee` of the string's length, that is she has turned round for him, nobody can hurt her): the goose shakes itself, from the tail on, one each `ripple` s, off they fly: `dmg` a
          // blow (+ `grow` a minute, + `row` for each in the string), the one who flies × `self`, an elite × `big`, a guardian × `boss`, everybody within `r` of it once a shake, thrown `kb`, `daze` s dizzy; she gets `mend` health for each and is × `quick` as
          // fast for `dart` s, safe for `guard` s from each of them on. Nobody caught the tail in `hold` s: they come off by themselves, `loose` s dizzy. Then the goose takes `rest` s to preen itself.
          // `full`: with no room left the string elbows its way: whoever is within `pad` of them gets `part` of a blow and is thrown `kb`, the same one after `again` s (looked at each `every` s)
          divo: { back: 15, step: 10, most: 10, mostPer: 0.5, touch: 8, goose: 5, beat: 0.25, lure: 60, pull: 50, run: 190, catch: 12, lee: 0.8, need: 4, least: 1.2, ripple: 0.05, dmg: 26, grow: 0.14, row: 0.06, self: 1.5, big: 1.5, boss: 2.5, r: 28, kb: 170, daze: 1.2,
                  mend: 0.5, quick: 1.25, dart: 1.5, guard: 0.8, hold: 14, loose: 1, rest: 1.5, full: { every: 0.1, again: 0.7, pad: 3, part: 0.3, kb: 90 } },
          // Пострел (stat scamp), a boy who is everywhere at once: he runs through between two foes no more than `gap` apart (edge to edge), each within `reach` of him, and both rush at him and knock their heads together: dmg (`grow`: more by the
          // minute), an elite × `big`, a guardian × `boss` (neither is moved), others within `r` × `share`; `daze` s dizzy, thrown `kb` apart. At the least `beat` s between two such, the same foe again after `again` s; nobody can hurt him for
          // `guard` s and he is × `quick` as fast for `dart` s. After `need` of them, with `least` foes or more within `look`, they play «Ручеёк» with him: the nearest `most` hop into two rows before him, `first` off and `step` from pair to pair,
          // `side` to either side, hands held up, for `stay` s. He runs through: nobody can hurt him in there (`wide`), each pair he has passed knocks heads × `more`. Through to the end: `mend` health, × `quick` as fast for `glad` s. Strayed `out` from it: the rest let go, `loose` s dizzy
          scamp: { gap: 56, reach: 42, slant: 0.45, back: 3.5, rush: 0.13, dmg: 20, grow: 0.14, big: 1.5, boss: 2.5, r: 22, share: 0.5, kb: 60, daze: 1.3, beat: 0.12, again: 2.2, guard: 0.3, quick: 1.25, dart: 0.6,
                   need: 5, least: 6, look: 130, most: 10, first: 34, step: 21, side: 15, hop: 0.38, stay: 3.4, wide: 22, more: 1.6, mend: 3, glad: 2.5, out: 40, loose: 0.6 },
          // Леший (stat leshy), the wood goblin of the old tales, as tall as the crowd round him: foes within `near` of him count (an elite `elite`, a guardian `boss`), past the first, at `need` of them (`more` a minute later on, `most` at the most) he is at his full height. He grows from nothing to
          // the full in `up` s, shrinks in `down` s. From the height `least` on every `stride` of his way (`long` more at the full) his foot comes down `ahead` of him, to the left, to the right: all within `r` + `rh` × his height are struck for
          // `dmg` + `per` × his height (`grow`: more by the minute), an elite × `big`, a guardian × `boss2`, thrown `kb`, `daze` s dizzy. His bark takes up to `bark` of every wound. At the full height, every `rest` s at most, he hoots:
          // plain foes within `loud` lose their way and walk round and round him for `lead` s (× `trot` as fast, `ring` from him) and bite nobody, shots there fall, elites stand `stun` s; `guard` s nobody can hurt him.
          // `sizes`: the heights at which he looks taller (`slack` lower he looks smaller again). With no more than one near for `hush` s he is lower than the grass: shots fly over him, and he is × `quick` as fast
          leshy: { near: 62, elite: 3, boss: 8, need: 5, more: 0.6, most: 14, up: 1.8, down: 5, least: 0.25, stride: 21, long: 0.5, ahead: 9, side: 4, wide: 7, r: 13, rh: 15, dmg: 5, per: 10, grow: 0.14, big: 1.3, boss2: 2, kb: 40, daze: 0.15, bark: 0.2,
                   rest: 14, loud: 115, lead: 2.5, trot: 1.5, ring: 34, stun: 0.8, guard: 0.6, hush: 0.7, quick: 1.12, sizes: [0.25, 0.5, 0.8], slack: 0.06 },
          // Горшеня (stat crock), the potter: a big pot stands on his back `first` s into the run, and `every` s after the last one broke: the wheel turns as he walks, `idle` as fast while he stands. With it there and a foe
          // within `near` of him (from edge to edge), or a shot on its way, he only has to stand still for `stop` s, and he is under it, `r` wide: nobody can hurt him, shots break on it. A wound with the pot ready does the same. Plain foes
          // within `call` hurry there (× `haste`); each one within `reach` of the clay raps on it every `bang` s: one more, an elite `elite`, a guardian `boss`, a shot `shot`. At `full` of them, or after `t` s, it bursts by
          // itself, and as soon as he sets off, though not before `least` s (`scared` after a wound). The burst strikes all within `ring` + `ringPer` a rap for `dmg` + `per` a rap (`grow`: more by the minute), an elite × `big`, a guardian
          // × `boss2`, throws them back by `kb`, `daze` s dizzy; crystals within `pull` fly to him. `sherds` + `more` a rap sherds fly `fly` far at `v`, `share` of the blow to each they meet, `through` foes at most: the way he
          // sets off, `cone` to either side of it, all round if it burst by itself. `guard` s after he is still safe, for `run` s he is × `brisk` as fast. Fewer than `few` raps, and the next pot is ready sooner, `quick` of the time at least
          crock: { first: 3, every: 16, idle: 0.4, near: 40, stop: 0.1, r: 16, call: 170, haste: 3, reach: 6, bang: 0.7, elite: 2, boss: 4, shot: 1, full: 12, t: 3.2, least: 0.35, scared: 0.7, dmg: 20, per: 4, grow: 0.16, ring: 40, ringPer: 1.6,
                   big: 1.4, boss2: 3, kb: 150, daze: 0.8, pull: 70, sherds: 6, more: 0.5, fly: 105, v: 230, share: 0.5, through: 3, cone: 0.8, guard: 0.6, run: 1.2, brisk: 1.25, few: 6, quick: 0.4 },
          // Колобок (stat kolob), who got away from everybody: a foe who has come within `near` of him (from edge to edge) and is `slip` farther off again is one more he got away
          // from (the same foe not again for `again` s, one who has bitten him neither; an elite counts as `elite`, a guardian as `boss`, a shot that has just missed him as one); one of them each `beat` s goes into his song. With
          // `need` of them the song is over and he rolls for `t` s, `speed` times as fast; the stick turns him no faster than `turn` rad/s, let go he looks for the crowd within `look` himself.
          // Nobody can hurt him then nor for `guard` s after, shots within `pad` of him break, crystals within `pull` fly to him. Whoever he meets takes `dmg` (`grow`: more by the minute): a plain
          // foe flies off like a skittle, `fly` units at `v`, and knocks over those in his way for `share` of it, `daze` s dizzy; an elite takes it × `big`, a guardian × `boss2`, and off him he bounces
          // (`lock` s no steering). `strike` foes in one roll, and the next song begins with `gift` of them. `every` s after a roll he sings no song
          kolob: { need: 6, near: 38, slip: 4, again: 3, beat: 0.28, elite: 2, boss: 3, every: 3, t: 1.5, speed: 2.1, turn: 6, look: 95, pad: 8, dmg: 20, grow: 0.16, kb: 140, big: 1.5, boss2: 3, lock: 0.3, fly: 56, v: 230, share: 0.5, daze: 0.8,
                   strike: 12, gift: 2, pull: 48, guard: 0.5 },
          // Китоврас (stat pave), who «не ходил путём кривым, но прямым»: `least` units of a straight run (a turn sharper than the cosine `turn` starts it anew; standing for `keep` s too) with
          // `need` foes within `near` (an elite or a guardian is enough), and a road `len` long and `w` to each side rolls out before him at `v`, no sooner than `every` s after the last one.
          // Before him it is empty: foes are moved aside to its edges at `part` units a second (an elite at half of it, a guardian only wades), enemy shots on it fall; he runs `speed` times as
          // fast. Behind him those within `side` of its middle line close in on it at `draw` and run after him along it, `haste` units a second faster than they can. Within `t` s at its end (`end` units short of it will do) he strikes with his hooves: a wave runs back along the road at `wave`, `tail` units
          // past its beginning, and strikes whoever is within `side` of its middle line: those on the road itself `follow` times as hard; and all within `ring` of him. Dizzy for `daze` s, thrown
          // back; for `guard` s nobody can hurt him. Off the road by more than `off` or `back` units backwards: it fades, no blow. `grow`: more damage by the minute
          pave: { least: 26, turn: 0.86, ease: 0.25, keep: 0.25, every: 6, near: 115, need: 3, len: 100, w: 14, v: 260, part: 150, draw: 45, haste: 30, wade: 0.4, speed: 1.3, t: 2.8, end: 3, off: 10, back: 10,
                  wave: 300, tail: 26, side: 34, ring: 42, dmg: 15, follow: 2, grow: 0.14, kb: 120, daze: 0.8, guard: 0.5 },
          // Змеёвка (stat gild), the Great Snake's daughter: with `need` foes or more within `near` of her, or wounded (and `every` s gone since the
          // last time) she turns into a little snake for `t` s: `speed` times as fast, out of everyone's reach. Those who pressed her and whom she
          // slips by (within `r`) turn to gold for `hold` s (an elite `elite` of that, a guardian not at all): they stand, bite nobody,
          // and gold is soft: +`frail` to every blow. Felled so, it flies to pieces `fuse` s later: `dmg` and `share` of its health to all
          // within `burst` of it, gold ones and all, and mends her by `mend`. Every `coin`-th leaves a coin. A golden one strangled is two meals to Золотой полоз
          gild: { first: 5, every: 5, near: 33, need: 3, t: 1.3, speed: 1.6, r: 12, after: 0.4, hold: 5, elite: 0.5, frail: 0.6, fuse: 0.12, burst: 32, dmg: 8, share: 0.3, kb: 50, mend: 1, coin: 12, tail: 34 },
          quilt: { need: 20, range: 85, min: 4, hw: 37, hh: 25, lead: 8, fly: 0.45, lie: 3, elite: 0.5, frail: 1, off: 0.5, gap: 1 },
          // Гусляр's soloist (stat solo): with each tune of the psaltery the hardiest walker within `call` comes out to dance squatting
          // through the crowd. It goes `step` a beat where the foes stand thickest, no nearer to him than `near`, no further than
          // `call` and never out of the view, and on every beat kicks out: whoever is within `r`, but for the ring, takes `dmg` of the
          // tune's blow and is thrown away (`kb`); an elite kicks `elite` as hard. On the last beat it kicks `wide` as far and `fin`
          // times as hard and drops, `worn` of its health gone (an elite's `wornE`), dazed for `daze` s. Felled before that, another
          // takes its place
          solo: { call: 110, near: 34, step: 27, r: 26, dmg: 0.9, kb: 80, elite: 1.5, wide: 1.4, fin: 1.6, worn: 0.5, wornE: 0.1, daze: 1.2 },   // forest 48: dmg 1.4, r 28, kb 110, fin 2 gave 39 wins, this 32
          // Сказочница's hand shadows (stat tale): as her splinter flares (Лучина) and no other is out, she folds her hands before
          // it, and a beast of shadow comes to life `lead` s later, by turns a wolf, an owl, a hare. It acts `beats` times, `beat` s
          // apart, `dmg` of a shadow's bite at a blow, and is gone `out` s after the last. The wolf: its head on a long neck, now
          // `near`, now `far` from her, where the foes stand thickest; it snaps shut on everyone within `r` and holds them for
          // `daze` s; `look` s later it turns (`turn` rad/s, `ease` units/s) on the next knot, no further round than `swing`. The owl spreads its
          // wings over her: each beat throws everyone within `r` away (`kb`), the last one dazes for `daze` s. The hare leaps off
          // behind her, `step` a hop, the first `run` hops, then stands and teases: walkers within `call` go for it instead of her.
          // On the last beat it is gone, and those crowding within `r` knock their heads together: `dmg` and dazed for `daze` s
          tale: { lead: 0.25, out: 0.3,
                  wolf: { near: 40, far: 62, r: 27, beats: 4, beat: 0.4, dmg: 2, daze: 0.35, look: 0.16, swing: 1.4, turn: 7, ease: 160 },
                  owl: { r: 68, beats: 4, beat: 0.36, dmg: 0.6, kb: 150, daze: 0.8 },
                  hare: { step: 20, run: 3, call: 95, stop: 9, beats: 9, beat: 0.34, r: 32, dmg: 2.5, daze: 1.2 } },
          // Застывший миг: once the hero is below `low` of his health, time all but stops for the foes for `dur` s
          // (+ `durPer` a level): they, their shots and all they throw move at `slow` of their pace (enemySystem and
          // hazardSystem run on that much of the step). Then it rests `every` s (`everyPer` a level). `fade`: the veil's
          // fade in and out. Forest 48 at level 5 from the start: 21 / 20 wins (--seed0 48) vs 12 / 19 without it,
          // median life 749 / 755 s vs 420 / 485; about 1.5 stops a run
          stasis: { low: 0.4, dur: 2.5, durPer: 0.25, every: 60, everyPer: -6, slow: 0.3, fade: 0.25 } },
  graze: 7,   // a foe's shot that comes within this of touching the hero and flies on past him: a near miss (whoosh, streak, counted)
  dash: { cd: 6, dur: 0.16, dist: 44, iframes: 0.3,   // Рывок: a short dash the player triggers, untouchable for a moment
          // Перо буревестника, per level: the dash comes back `cd` sooner (a share of 6 s) and cuts every foe it passes within
          // `r` for `cut` (times might), throwing it aside at `kb`
          feather: { cd: 0.15, cut: 18, r: 9, kb: 110 } },
  maxEnemies: 320,
  maxGems: 220,
  maxWeapons: 4,
  maxPassives: 4,
  xpForLevel: (lvl) => Math.round(4 + (lvl - 1) * 3 + Math.pow(lvl - 1, 1.45)),
  spawn: { base: 1.0, perMin: 1.3, max: 14 },   // enemies per second
  hpScalePerMin: 0.25,                           // enemy HP multiplier growth
  late: { from: 8, hp: 0.06, dmg: 0.012, spawnMax: 24, spawnPerMin: 2 },   // after minute 8 growth turns quadratic
  // Погоня за рекордом (main.js chaseTick): the clock counts down the last `lead` s to this map's best time (only a best
  // of `from` s or more, under the Lord's hour); «новый рекорд!» stays `hold` s
  chase: { lead: 60, hold: 5, from: 90 },
  finale: { at: 900, gold: 150, spawnMul: 0.35, cap: 140 },  // minute 15: the Dusk Lord comes; beating him wins the run.
                                                  // His arrival scatters the small fry, and the crowd stays under `cap` while he fights
  bog: { cell: 100, chance: 0.5, r: [14, 24], flat: 0.62, slow: 0.6, safe: 45, foot: 5, riseT: 0.5 },   // Туманная топь: pools of mire, the hero wades
  // Сугробы (maps with `banks`): banks of deep snow fixed for the run, like the pools of mire: at most one per `cell`
  // (`chance` of one), `rx` [min, max] across and `flat` as deep, kept inside its cell, none within `safe` of the start.
  // Everyone wades over them, but a foe's shot (an orb, a hex, an arrow, a quill; not a rolling snowball nor anything
  // thrown to land) that flies into one is buried in the snow. Its sound and cue no oftener than `gap` s
  snowbank: { cell: 110, chance: 0.55, rx: [18, 30], flat: 0.42, safe: 60, gap: 0.2 },
  // Тонкий лёд (maps with `thinice`): sheets of thin ice fixed for the run, on the grid of the banks (CONFIG.snowbank.cell),
  // in a cell with no bank (`chance` of one), `rx` [min, max] across and `flat` as deep, none within `safe` of the start.
  // The hero and light foes walk over it. A walker that weighs (its kind's health ≥ `heavy`) cracks it: `crack` s later it
  // breaks, and the hole lies open `open` s (it freezes over in the last `refreeze`). A walker in an open hole falls in,
  // once a hole: it swims `swim` s, held, and takes `dmg` of its full health (an elite half). Guardians, fliers and spirits
  // never. The hero wades through open water as through mire
  thinice: { chance: 0.45, rx: [16, 26], flat: 0.5, safe: 70, heavy: 40, crack: 0.45, open: 9, refreeze: 2, swim: 2.2, dmg: 0.35, gap: 0.2 },
  // Падаль (maps with `carrion`): a troll, a boar or a scorpion (`from`; an elite too, a guardian never) felled there leaves
  // its carcass on the sand for `life` s (no more than `max` lie at once: the oldest goes). A desert vulture up in the
  // sky that has made its first `hunt` dive(s) and sees one within `see` (and no more than `per` birds on it, and time enough
  // left to eat) forgets the hero and glides down to it at `glide`; on the sand it pecks `eat` s, bites nobody and can be struck, then flies off sated.
  // Its cry no oftener than `gap` s
  carrion: { from: ['troll', 'boar', 'scorpion'], hunt: 1, life: 12, max: 6, see: 150, per: 2, glide: 80, eat: 4, gap: 0.3 },
  chronicle: { keep: 30 },                       // Летопись: how many recent runs are kept
  // Мастерство оружия: foes each weapon has beaten over all runs (its evolution counts for it); at each step it earns
  // a rank (бронза, серебро, золото) and gold for the shrine, banked with the run
  mastery: { steps: [1000, 5000, 20000], gold: [50, 100, 200], names: ['бронза', 'серебро', 'золото'], of: ['бронзы', 'серебра', 'золота'] },
  // Походный мешок (Sanctuary): `at` s into the run (past the map's title) the hero opens his pack: a card choice of items
  // he has not got yet, no weapons, once per level of it
  kit: { at: 3 },
  trace: { every: 5, max: 240, marks: 80, brink: 0.25, safe: 0.5 },   // Ход забега: the hero's lowest health every 5 s (halved past 240), turning points; «на волоске» below 25% and back over 50%
  quests: { gold: [40, 60, 90], bonus: 60, map: 300, hero: 300 },   // Поручения дня: gold by tier, for all three; 5 minutes on a map / with a hero
  thief: { first: 110, every: 140, life: 15, fly: 2.2, perch: 1.1, swat: 0.25, far: 0.36, coins: 5, coin: [6, 9] },   // Сорока-воровка
  endless: { lordEvery: 300, swarmIn: 20, eliteIn: 40, bossIn: 100,   // Вечная ночь after the win: when things come back
             grow: { after: 180, hp: 0.2, dmg: 0.1 } },   // Ночь крепнет: from `after` s into the night, every minute foes come ×(1+hp) tougher
                                                         // and ×(1+dmg) harder-hitting, compounding
  dmgScalePerMin: 0.08,                          // enemy contact damage growth
  bossEvery: 180,                                // seconds
  // Страж в ярости: wounded below `at` of its health, a map's guardian walks `speed` times faster and slams `every` times
  // as often (the wind-up stays as long, so the ring is as fair to read); its next slam may come after `soon` s
  guardRage: { at: 0.35, every: 0.65, speed: 1.3, soon: 0.8 },
  // Глыба стража: a guardian the hero keeps away from (farther than `far`, nearer than `range`, on screen) stops and tears
  // a boulder out of the ground (`heft` s), then hurls it at the hero's feet, `lead` of the way he will go while it flies
  // (no further than `reach`); it flies `fly` s and comes down in a ring `r` across: `mul` of the guardian's touch to the
  // hero inside (not dashing). First `first` s after it comes, then every `every` s (in a rage × guardRage.every);
  // `rest` s to straighten up
  guardThrow: { far: 60, range: 150, first: 5, every: 6.5, heft: 0.8, fly: 0.95, lead: 0.6, reach: 150, r: 15, mul: 0.6, rest: 0.35 },
  // Пороховая ночь (a trial): a fallen foe's charge burns `fuse` s, then bursts in a ring of `r`: `dmg` to the hero
  // standing in it, `foeDmg` (as a weapon's blow) to every foe in it, so a burst can finish the weak ones and set off the
  // next charge. At foeDmg 25 the chains mowed the crowds down and the trial made the run easier (bot that steps out of
  // the rings, forest 96: 84 wins against 76 without it); at 8 they only finish the wounded
  powder: { fuse: 0.7, r: 14, dmg: 12, foeDmg: 8 },
  swarmEvery: 70,                                // seconds, ring of bats
  potionChance: 0.012,
  magnetChance: 0.004,                           // Звёздный компас: pulls every gem on the map
  critChance: 0.08, critMult: 2,
  levelUpWave: { radius: 48, push: 260 },
  // elite enemies carry a chest; each one is born with a gift (`traits`, picked at random):
  //   swift    — fast (capped just under the hero's base speed), but frailer
  //   ward     — a shield of `ward` × its health soaks hits first and grows back `after` seconds after the last hit
  //   volatile — bursts into a ring of slow orbs when it falls
  //   leader   — every `every` seconds calls `n` of its kind to its side
  //   frost    — breathes cold round it: inside the frost the hero walks slower
  //   shade    — sinks into its shadow and comes up ahead of the hero
  //   bind     — chains foes round it to itself: they take part of every blow on it
  //   viscous  — time runs thick round it: the hero's shots crawl through the circle
  //   twins    — walks between hollow doubles of itself that soak up the hero's blows
  //   glutton  — swallows the foes round it, grows on them, and spills crystals for them all when it falls
  //   charm    — a charm stone rises behind the hero: while it stands, blows on the elite mostly glance off
  //   hurler   — grabs a foe next to it and throws it where the hero is running
  //   rewind   — its echo walks `back` s behind it; now and then it steps back into the echo and takes back its wounds
  //   burr     — flings fans of burdock burrs at the hero: every burr stuck on him makes each wound heavier
  //   leech    — drinks the hero's light while he stands in its ring, and spills all it drank, and half as much again, when it falls
  //   tabor    — beats a tambourine: before the beat the crowd round it stands still, then the beat runs through it and it bounds at the hero
  //   swap     — trades places with the hero: two threads run between them, and he lands where it stood, in the middle of its crowd
  //   toy      — a wind-up toy: its key drives it in bursts; run right round it and the spring breaks, and it whirls through its own crowd
  //   matry    — sits inside three painted wooden dolls, one in another: each opens as it falls and a smaller one jumps out; a plain foe climbs into an empty one
  //   door     — knocks three times and two doors draw themselves in chalk, one by her crowd, one ahead of the running hero: the crowd walks in at the one and out at the other
  //   lapta    — bats a ball at the hero as in the old game of lapta: where it is to land a ring lights up, and if he stands in it he bats it back, right through her crowd
  //   balloon  — every blow blows her up: taut as a ball she can be kicked through her own crowd by running into her; if nobody does, the air rushes out and she darts at the hero
  //   mantle   — a royal mantle with a long train: she throws it out at the hero like a red carpet and her court runs along it; step on it, and everybody falls, and the mantle is his for a while
  //   thimble  — plays the shell game: three great thimbles come down, one over her, two over foes beside her, and trade places; touch the right one, or get a punch on the nose
  //   brush    — paints three little men round the hero that get up when the paint is dry; he smears them by running over them, and with all three gone she is a picture herself, to be rubbed out
  //   photo    — takes pictures with a box on three legs: a frame on the ground runs ahead of the hero, clicks shut and flashes; foes in it pose and bite nobody, whoever is on the picture stands brown as an old photograph, the hero too is dazzled if he is on it, and so is she
  //   gossip   — whispers an order down a string of tin cans from ear to ear through the crowd: who hears it right rushes at the hero; he runs through the string, the word gets garbled, and who hears nonsense goes back to tell her off
  //   weep     — weeps three streams: her tears lie in puddles round the hero, and whoever treads in one goes flying, he too; enough tumbles make her laugh till she drops, too few and she howls
  //   rope     — she and one of the crowd turn a long skipping rope over the hero; he runs under it three times between the beats, and it winds them both up and lashes out at the crowd
  //   stilt    — climbs onto tall stilts and stamps after the hero: while one stilt is in the air he runs into the other and knocks it out, and she comes down like a tree on whoever is there
  elite: { first: 120, every: 100, hpMul: 6, xpMul: 5,
           traits: {
             swift:    { name: 'Стремительная элита', speed: 1.7, cap: 0.95, hp: 0.65 },
             ward:     { name: 'Элита под оберегом', ward: 0.5, regen: 0.3, after: 3 },
             volatile: { name: 'Взрывная элита', orbs: 10, speed: 38, r: 4, dmg: 0.6, life: 3.2 },
             leader:   { name: 'Элита-вожак', every: 6, first: 2, n: 3 },
             // gathers light for `windup` s, then gives back `heal` of their max HP to every hurt foe within `r`
             // (not to itself, not to a guardian); tries again `every` s later, or in half a second if nobody near was hurt
             mend:     { name: 'Целящая элита', every: 5, first: 2.5, windup: 0.6, r: 50, heal: 0.3 },
             // hoarfrost round it, `r` wide and `flat` as tall (an ellipse, as it lies on the ground): the hero inside walks
             // at `slow` of his pace, a quarter second longer after he steps out. A dash still carries him out
             frost:    { name: 'Стужевая элита', r: 40, flat: 0.62, slow: 0.65 },
             // sinks into its shadow (`sink` s, out of reach), and `warn` s later comes up `ahead` before the hero, where he is
             // heading (standing, between him and where it was); a dark mark shows the spot all that time. Up again (`rise` s)
             // it neither moves nor bites. Tries every `every` s while the hero is `near`..`far` off; not burrowers, fliers, ticks
             shade:    { name: 'Теневая элита', every: 6, first: 4, near: 60, far: 180, sink: 0.4, warn: 0.7, rise: 0.35, ahead: 45 },
             // throws a glowing chain to each of up to `n` foes within `r` of it (one every `gap` s, the first `first` s after
             // it comes); every chain takes `per` of each blow on it and passes it, split evenly, to the foes at the other ends.
             // A chain snaps when its foe falls, goes under or strays past `snap`; a new one is thrown `every` s after that
             bind:     { name: 'Связующая элита', n: 3, r: 60, snap: 110, first: 1.2, gap: 0.3, every: 4, per: 0.25 },
             // time runs thick round it: the hero's flying shots (arrows, axes, spears, gusts, darts, cracks) inside a circle
             // `r` across move and age at `slow` of their pace, so they reach the crowd round it late. A shot loosed inside the
             // circle flies as usual: the way past it is to close in. Blades round the hero, auras, beams, lightning are not shots
             viscous:  { name: 'Вязкая элита', r: 44, slow: 1 / 3 },
             // walks between `n` hollow doubles of itself, `gap` × its size apart in a line across its way to the hero. A double bites
             // nobody and bursts at the first blow, but it draws the hero's weapons like the real one; a burst one grows
             // back `regrow` s later. Every `every` s all of them shimmer and the real one takes another place in the line.
             // Only the real one casts a shadow
             twins:    { name: 'Двоящаяся элита', n: 2, gap: 3.4, first: 0.5, every: 6, regrow: 4 },
             // swallows the nearest plain foe within `reach` of its edge every `every` s (the first `first` s after it comes),
             // `max` at most: each meal adds `hp` of the max HP it came with (and heals as much), `grow` to its size and `dmg` to
             // its bite; the swallowed flies into it over `fly` s. No kill, no crystal for the swallowed: when the glutton
             // falls it spills crystals worth `spill` × all their experience in a ring round it
             glutton:  { name: 'Ненасытная элита', first: 2, every: 2.5, reach: 8, max: 8, hp: 0.15, grow: 0.07, dmg: 0.05, fly: 0.3, spill: 2 },
             // as it comes a charm stone rises `dist` from the hero, behind him as the elite sees it (± `spread` rad), tied to it
             // by a thread of light: while the stone stands, every blow on the elite does `cut` of its harm. The hero's touch
             // breaks the stone at once; a weapon's blow chips it (`hits` blows, at least `rest` s apart). If the elite falls
             // first, the stone crumbles
             charm:    { name: 'Заговорённая элита', cut: 0.2, dist: [60, 90], spread: 1.1, hits: 4, rest: 0.25, r: 7 },
             // `n` stones whirl round it, `R` beyond its edge (the ring is drawn `flat` as tall, as it lies on the ground),
             // `spin` rad a second. A stone shares the grid with the lanterns: a shot that meets it is spent on it, and any
             // weapon's blow chips it (`hits` blows, at least `rest` s apart); a broken stone grows back `regrow` s later.
             // A stone that sweeps into the hero strikes him for `dmg` of its elite's bite. With the elite gone they fall
             gyre:     { name: 'Элита в каменном вихре', n: 3, R: 9, flat: 0.8, spin: 2.2, r: 4, hits: 2, rest: 0.2, regrow: 8, dmg: 0.6 },   // first draft n 4, hits 3, regrow 7: a lone bolt reached the elite one shot in five
             // swings an iron chain over its head for `windup` s (a red line runs to the hero) and, the hero still within `near`
             // × 1.15 and not in a dash, claps a shackle on his ankle: for `hold` s he is chained to it, the chain as long as the
             // gap then plus `slack` (`min`..`len`). Pulling past its length he keeps `drag` of his way and drags the elite after
             // him. A dash snaps the chain, and the elite's fall drops it. It throws again `every` s later (half that on a miss),
             // first `first` s after it comes, while the hero is within `near` and on screen; one chain on the hero at a time
             shackle:  { name: 'Кандальная элита', first: 2.5, every: 8, near: 100, windup: 0.7, hold: 5, slack: 8, min: 36, len: 110, drag: 0.5 },
             // grabs the nearest plain foe within `reach` of its edge and heaves it up over its head for `lift` s (standing still),
             // then hurls it at the hero: it flies `air` s and comes down where he will be, `lead` of the way he runs in that
             // time ahead of him (no further than `aim`); a red ring `r` wide (`flat` as tall) marks the spot from the grab on.
             // The landing strikes the hero there for `dmg` × the elite's bite and every plain foe there for `foe` of its max
             // HP (the thrown one too, which then lies dazed `daze` s). Tries every `every` s (the first `first` s after it
             // comes) while the hero is `near`..`far` off and in sight; with nobody to grab it looks again in `retry` s
             hurler:   { name: 'Элита-метательница', first: 2, every: 5, retry: 0.4, reach: 10, near: 40, far: 160, lift: 0.5, air: 0.75, lead: 0.8, aim: 90, r: 20, flat: 0.62, dmg: 1.5, foe: 0.3, daze: 0.8 },
             // its echo, a pale copy of itself, walks `back` s behind it (where it was then, as hurt as it was then; a note every
             // `tick` s). Hurt by `gain` of its max HP or more since then, it turns its glass (`windup` s, the first `first` s after it
             // comes, then every `every` s), steps back into the echo and takes back every wound since. The hero's touch breaks the
             // echo (one at least `young` s old): it starts afresh. An echo left more than `far` off (thrown, swept round) is let go
             rewind:   { name: 'Возвратная элита', back: 2.5, tick: 0.1, first: 4, every: 6, windup: 0.6, gain: 0.04, retry: 0.5, young: 1.5, far: 120 },
             // its hide is thick with burdock burrs. With the hero within `near` and in sight it bristles for `windup` s (the
             // first `first` s after it comes, then every `every` s; `retry` s on when he is out of reach), then flings `n` burrs
             // in a fan, `fan` rad apart, at where he stands; they fly `speed` for `range` and lie where they fall `lie` s more.
             // A burr in flight (`r`) or on the ground (within `catch` of him) sticks to the hero who meets it, unless he is
             // mid-dash: no harm, but each one stuck makes every wound on him `frail` heavier, `max` at most (a new one pushes
             // the oldest off). Each falls off `stick` s after it stuck; when its elite falls, all of its burrs wither and drop
             burr:     { name: 'Репейная элита', first: 2, every: 4.5, retry: 0.5, near: 150, windup: 0.55, n: 3, fan: 0.3, speed: 105, range: 165, r: 3, catch: 4, lie: 5, stick: 6, max: 4, frail: 0.15 },
             // drinks the hero's light: while he is within `r` of it (the ellipse squashed by `flat`, as drawn round it) and it
             // is in the open, each second it drinks `rate` × the crystals of his next level from what he has gathered toward it
             // (never below none: no level is lost; a sip sounds every `beat` s). What it drank glows in it; when it falls it
             // spills `back` × all of it in crystals round where it fell
             leech:    { name: 'Элита-пиявка', r: 58, flat: 0.62, rate: 0.06, back: 1.5, beat: 0.5 },
             // beats a tambourine every `every` s (the first beat `first` s after it comes) while the hero is within `far`. For `hush` s
             // before a beat the plain foes within `r` of it (an ellipse, `flat` as tall) barely move (`still` of their pace); the beat
             // runs out over the ground at `wave` units a second, and each foe it reaches bounds at the hero for `surge` s at
             // `fast` times its pace (no faster than `cap` × the hero's base speed). When it falls they lose the time: all
             // the foes in its circle stand dazed for `daze` s
             tabor:    { name: 'Элита с бубном', first: 1.6, every: 2.8, hush: 0.9, r: 78, flat: 0.75, far: 170, wave: 230, still: 0.1, fast: 2.6, cap: 1.9, surge: 0.5, daze: 1.6 },
             // trades places with the hero. With him in sight, `min`..`near` off and free (not in the air, on a chain or a line), it
             // stands still for `windup` s (the first `first` s after it comes, then every `every` s; `retry` s on when it can't),
             // two threads running between them. A dash, or getting further than `near` × `slip`, breaks the threads and it lies
             // dazed `whiff` s. Else each flies to the other's place (`air` s, swinging `bow` of the way out to a side, out of
             // everyone's reach): he lands where it stood, safe for `grace` s more, and it, dazed `daze` s, where he did
             swap:     { name: 'Элита-подменыш', first: 2.2, every: 7, retry: 0.4, min: 34, near: 125, slip: 1.2, windup: 0.9, air: 0.42, bow: 0.16, grace: 0.6, daze: 0.8, whiff: 1.5 },
             // a brass key turns in its back: for `run` s the spring drives it at `fast` times its pace (no faster than `cap` × the
             // hero's speed), falling to `slow` as it runs down; then it stands `rest` s while the key winds itself up again (the
             // first `first` s it stands too). The hero within `near` (no closer than `touch` of its edge) turns the key as he runs
             // round it, either way; running back, or staying off (`back` rad a second), lets it down again. While the key is in, her
             // brass case takes the sting out of blows (`cut` of their harm gets through). At `turns` full turns
             // the spring breaks: it whirls off like a top, `legs` runs of `leg` s each, `speed` at the start of each, every one
             // towards the most plain foes; each it meets takes `foe` of its max HP (at least `dmg`) and is thrown (`kb`). Then it
             // lies dazed `daze` s. From the break to the end of the daze blows on it are `frail` heavier; after that it walks on
             // like any other
             toy:      { name: 'Заводная элита', first: 0.8, run: 3, rest: 1.1, fast: 2, slow: 0.5, cap: 0.95, near: 85, touch: 4, back: 0.5, turns: 0.75, cut: 0.5, legs: 3, leg: 0.55, speed: 165, foe: 0.5, dmg: 20, kb: 210, daze: 1.6, frail: 1 },
             // a nesting doll: she sits inside `n` painted wooden shells, one in another. Each shell, and she herself at the end,
             // has `part` of her max HP, is `big` as big, `pace` as fast (no faster than `cap` × the hero) and bites `bite` as hard.
             // Down to nothing, a shell falls open in two halves and the next doll leaps out (`air` s, out of reach) up to `leap`
             // towards the hero, never nearer to him than `clear`. The halves lie there `lie` s: the hero's foot (`tread` past his
             // own size, from `young` s on) breaks them, crystals worth `gem` of hers in them. From `wait` s on the nearest plain
             // walker within `call` makes for them (`rush` times its pace), climbs in at `into` and slams the lid: it goes on inside
             // (`size` across, if it is smaller) at `trot` of its pace, the shell taking `shell` × its max HP before a blow finds it; then it breaks and leaves it dazed
             // `daze` s. Any shell of hers that breaks strikes everyone else within `burst` with its splinters: a plain foe for `foe`
             // of its max HP (at least `dmg`). When she falls for good every shell of hers goes, one each `fuse` s
             matry:    { name: 'Элита-матрёшка', n: 3, part: [0.42, 0.32, 0.24, 0.2], big: [1, 0.82, 0.66, 0.55], pace: [0.95, 1.15, 1.35, 1.8], cap: 0.95, bite: [1, 0.9, 0.8, 0.7],
                         air: 0.42, leap: 30, clear: 36, lie: 9, young: 0.2, tread: 8, gem: 0.12, wait: 1.4, call: 75, rush: 1.3, into: 6, trot: 0.8, shell: [3, 2.2, 1.5], size: [8, 6.6, 5.4],
                         daze: 0.9, burst: 42, foe: 0.5, dmg: 20, kb: 130, fuse: 0.12 },
             // stands and knocks three times, `knock` s in all (the first `first` s after it comes, then `every` s after its doors are
             // gone; `retry` s on when the hero is not `near`..`far` off or fewer than `min` plain walkers are within `call` of it).
             // Meanwhile two doors draw themselves in chalk: one `beside` it, where its crowd is thickest, the other `ahead` of the
             // hero, `side` rad off the way he runs (no nearer to the edge of the view than `edge`). Then they stand open for `open`
             // s: walkers within `call` of the first make for it (`rush` times their pace), go in at `into` past their own size, one
             // every `gap` s, `max` in all, and `pass` s later come out of the second with a `push` at the hero. His hand on either
             // (`touch` past his own size, from `young` s on) slams both, and so does the fall of the elite: everyone within `bang` of
             // either is struck for `foe` of its max HP (at least `dmg`) and lies dazed `daze` s, whoever was between them is thrown
             // back out of the first, and the elite, if it stands that near, gets it on the nose: `own` of its max HP and the daze
             door:     { name: 'Элита-привратница', first: 1.5, every: 7, retry: 0.5, near: 45, far: 210, min: 3, knock: 0.9, beside: 26, ahead: 78, side: 0.6, edge: [14, 26], open: 4.5, call: 85, rush: 1.5,
                         into: 4, gap: 0.24, max: 10, pass: 0.3, push: 110, young: 0.15, touch: 9, bang: 36, foe: 0.5, dmg: 20, kb: 150, daze: 1.3, own: 0.08 },
             // stands still, throws a ball up over its head for `toss` s and bats it at the hero (the first `first` s after it comes, then
             // `every` s after the last ball is gone; `retry` s on when he is not `near`..`far` off). The ball flies `fly` s to a ring drawn
             // on the ground `lead` ahead of him, `side` rad off the way he runs (no nearer to the edge of the view than `edge`, no further from the elite than `span`). If he
             // stands in the ring as it lands (within `catch` past his own size, `flat` of that up and down) he bats it back at `back` units/s: whoever it meets on its
             // way (within `cut`) is struck for `foe` of its max HP (at least `dmg`). It bats that one back in turn, the flight `faster`
             // times as long; his return number `need` it misses, and takes `own` of its max HP and `daze` s of stars, and the ball
             // glances on through its crowd, `pin` foes in all, each within `pinFar` of the last, at `pinV` units/s. A ball he lets fall
             // hops on at him: `hop` s, no further than `hopFar`, and wounds him for `hurt` × its bite within `hopR`. While its
             // ball is in play it stands (or comes up to within `keep` of him) and fends blows off with the bat: they are worth `guard`
             lapta:    { name: 'Элита с лаптой', first: 1.2, every: 5, retry: 0.4, near: 34, far: 130, keep: 72, span: 94, toss: 0.65, fly: 1.3, faster: 0.84, lead: 46, side: 0.5, edge: [16, 28], catch: 13, flat: 0.72, back: 270, cut: 8,
                         foe: 0.4, dmg: 18, kb: 120, need: 2, own: 0.3, daze: 2.4, pin: 8, pinFar: 62, pinV: 300, hop: 0.6, hopFar: 55, hopR: 8, hurt: 0.9, guard: 0.5 },
             // Надутая элита: a blow blows her up by its share of `per` of her max HP (no more than `gulp` at a time): she grows by `swell` and slows down by `slack`.
             // Let be for `dry` s she loses `leak` a second. Full, she is a ball for `hold` s: bobs on the spot, bites nobody, blows are worth `guard`. The hero running
             // into her (within `touch`) kicks her off, the way he runs, at `speed` units/s for `fly` s: whoever she meets is struck for `foe` of its max HP (at least
             // `dmg`), a guardian for `boss` of hers, and that stops her. Then she bursts: those within `boom` are struck for `bang`, dizzy for `reel` s, and she loses
             // `own` of her max HP and lies flat for `daze` s. Felled while taut she bursts too. Nobody kicked her: `legs` times she takes aim for `aim` s (a red
             // lane shows where) and darts at `zip` units/s for `leg` s, wounding him for `hurt` × her bite, then lies flat for `tired` s
             balloon:  { name: 'Надутая элита', per: 0.2, gulp: 0.25, dry: 1.6, leak: 0.12, swell: 0.5, slack: 0.4, hold: 4.2, guard: 0.35, touch: 3, speed: 260, fly: 0.36, foe: 0.45, dmg: 20, kb: 170, boss: 0.8,
                         boom: 48, bang: 0.35, reel: 1.2, own: 0.3, daze: 2.2, aim: 0.45, legs: 3, leg: 0.36, zip: 320, hurt: 1, tired: 0.9 },
             // Элита в мантии: a train of `n` points `seg` apart, `half` wide to each side, trails after her; while it is hers a blow is worth `guard`. Every `every` s
             // (first after `first`) with the hero `near` … `far` off she stops, gathers it up for `wind` s (a red lane shows where it will go) and throws it out `len` long in
             // `roll` s: him it catches it wounds for `hurt` × her bite. It lies for `lie` s: foes within `call` of it get onto it (`draw` units/s) and run along it `rush` times as fast, till they are
             // `leap` from him.
             // The hero who steps on it (within `touch`), lying or trailing, pulls it from under them all: `foe` of a foe's max HP (at least `dmg`), flat for `daze` s; she loses
             // `own` of hers and lies for `fell` s. For `wear` s the mantle is his: wounds are lighter by `soft`, and who treads on his train (once in `again` s) slips: `trip` of its
             // max HP (at least `tripMin`), flat for `slip` s. `reel`: how fast the cloth is drawn in, units/s
             mantle:   { name: 'Элита в мантии', n: 8, seg: 9, half: 9, guard: 0.55, first: 1.2, every: 3, retry: 0.4, near: 22, far: 108, wind: 0.6, len: 118, roll: 0.24, hurt: 0.9, lie: 2.4, call: 42, draw: 50, leap: 32,
                         rush: 1.7, touch: 3, foe: 0.4, dmg: 20, kb: 60, daze: 1.5, own: 0.3, fell: 2.4, wear: 8, soft: 0.4, again: 1.8, trip: 0.12, tripMin: 8, slip: 0.9, reel: 60 },
             // Элита-напёрсточница: the shell game. With the hero within `far` (first after `first` s, then `every` s after the last game; `retry` when it can't be) she stands,
             // and for `drop` s three thimbles, `R` in radius, come down in a row `gap` apart: the middle one over her, the others over a plain foe within `call` of their places, or
             // over nothing. Under them nothing reaches anybody. Then they trade places `n` times, two at a time, along half rings `bow` deep, each trade shorter: from swap[0] to swap[1] s.
             // The row glides after him at `trail` units/s once he is over `keep` away, and shoves the crowd aside. Then for `wait` s he may pick (from `young` s on): his touch
             // (within `touch` of a thimble) lifts it. For the last `hint` s hers gives her away: it shivers, a scrap of her light under its rim.
             // Hers: she loses `own` of her max HP and lies for `daze` s, `coins` coins of `gold` fly out, and the thimbles bound off through the crowd, `hops` times each, `hop` s a time, no
             // further than `leap`: whoever is within `r` where one comes down is struck for `foe` of its max HP (at least `dmg`) and dizzy for `dizzy` s. Another: a fist on a spring
             // gives him `hurt` × her bite. Nobody has picked in time: she comes out and mends `mend` of her max HP. Either way those under the others bound at him, `fast` times as fast for `rage` s
             thimble:  { name: 'Элита-напёрсточница', first: 1.4, every: 6, retry: 0.4, far: 112, drop: 0.6, R: 11, gap: 34, call: 24, n: 4, swap: [0.5, 0.32], bow: 14, keep: 58, trail: 46,
                         wait: 3.8, young: 0.4, hint: 1.5, touch: 4, own: 0.3, daze: 2.4, coins: 3, gold: 2, hops: 4, hop: 0.3, leap: 62, r: 20, foe: 0.4, dmg: 20, kb: 110, dizzy: 0.8, hurt: 0.9, mend: 0.1, fast: 2.2, rage: 0.6 },
             // Seeing him within `far` she climbs on for `up` s and strides after him: a stilt goes up and comes down where he is (till `lock` s before it lands), at most `reach` from the
             // other and `gap` at least, in `lift` s; it strikes whoever is within `r`: the hero for `hurt` of her blow, a foe for `foe` of its health; then both stand for `rest` s. Up there
             // she bites nobody and blows on her count for `guard`. After `steps` steps, or if he is beyond `leave`, she hops off (`off` s) and climbs on again `every` s later.
             // While one stilt is in the air the running hero knocks out the other (within `touch` of it): she totters for `sway` s and falls along the line of his
             // run, ahead of him or back, whichever way there are more of them, `len` long and `half` to each side: the foes there lose `crush` of their health (`dmg` at least) and reel for `reel` s, a guardian loses `boss` of hers; she loses `own` and lies for `daze` s
             stilt:    { name: 'Элита на ходулях', first: 1.6, every: 6, retry: 0.4, far: 120, leave: 190, up: 0.7, lift: 0.72, lock: 0.32, rest: 0.28, off: 0.35, reach: 60, gap: 15, r: 13, hurt: 1.5,
                         foe: 0.25, guard: 0.6, steps: 12, touch: 5, sway: 0.42, len: 88, half: 15, crush: 0.45, dmg: 16, boss: 0.5, own: 0.28, kb: 90, reel: 0.8, daze: 2.4 },
             // «Сейчас вылетит птичка!», old masters of light-writing with a box on three legs. Seeing him within `far` she sets it up at arm's length (`arm`) in `set` s and gets under the black cloth: stands there and bites nobody. A frame on the ground, 2 × `hw` by 2 × `hh`, slides off from the box after the hero, `follow` of the way a second but no
             // faster than `pan`, making for where he will be in `lead` s; after `aim` s it clicks shut, and `lock` s on comes the flash. Foes with the frame upon them smile and stand still; of the plain ones no farther than `crave` from it `most` at a time want to be on the picture too: they forget him and run into it, `keen` a second. At the flash whoever is on the picture turns brown and stands so for `still` s, and blows fall `frail` heavier; every `face` of them bring a coin; the plain foes round about, no farther than `glare` from the frame, blink for `blink` s. If the hero is on it himself (not in
             // the midst of a dash), it is spoilt: he blinked; the foes are let go, and he is dazzled, × `dim` as fast for `blind` s. If she is on it herself, she stands so for `shock` s and loses `self` of her health, the box tips over, and he gets `gift` gold. `reel` pictures, `rest` s between them, and she packs up for `every` s; also if he goes farther than `leave`,
             // or she is thrown more than `tie` from the box. If she is felled, the box takes the picture it was at by itself and falls
             photo:    { name: 'Элита-светописец', first: 0.4, every: 6, retry: 0.4, far: 115, leave: 150, arm: 10, tie: 40, set: 0.35, aim: 1.2, lock: 0.5, rest: 2, reel: 3, hw: 30, hh: 22, lead: 0.5, pan: 260, follow: 10, still: 2.6, frail: 0.7, face: 3, crave: 130, most: 14, keen: 125, glare: 34, blink: 1, blind: 1.2, dim: 0.5, shock: 3, self: 0.35, gift: 8 },
             // «Испорченный телефон», the children's game. Seeing him within `far` she strings tin cans on a thread from ear to ear: n + nPer × minutes plain foes (no more than `max`, no fewer than `least`), each `near`…`hop` from the last, as near as can be to a
             // ring `ring` round the hero; a can every `lay` s, and `wait` s on she whispers. The word runs along, `say` s from one to the next. They prick up their ears meanwhile: nearer than `ring` to him × `stroll` as fast, and bite nobody; she herself goes at `trudge`. If one falls, the nearest within `pick`
             // takes up his can, or the thread joins his neighbours. The hero runs through the thread: it hums for `hum` s, and a word on it, or coming to it in that time, is garbled; once more at each thread, up to `silly` times; for `guard` s after he runs through one nobody can hurt him. The last one has it: all who heard it right
             // rush at him, × `rush` as fast for `rage` s, and bite × `nip`. Who hears nonsense goes back to her at once, × `back`, for no longer than `walk` s, and tells her off: `scold` of her health each, `more` of that more for each garbling after the first, and
             // are dizzy for `sulk` s. If they are `red` of all who heard, she blushes: stands for `shame` s with her face in her hands, blows `frail` heavier, and he gets `gift` gold. If she is felled meanwhile, the word runs on, and who heard nonsense only stands there dizzy. She starts again `every` s after the word is out
             gossip:   { name: 'Элита-сплетница', first: 0.5, every: 8, retry: 0.4, far: 125, n: 5, nPer: 0.3, max: 8, least: 3, near: 26, hop: 74, pick: 46, ring: 56, lay: 0.08, wait: 0.3, say: 0.6, stroll: 0.3, trudge: 0.5, hum: 1.3, guard: 0.8, silly: 3,
                         rush: 2.3, rage: 3.2, nip: 1.25, back: 3, walk: 5, scold: 0.035, more: 0.5, sulk: 1.6, red: 0.6, shame: 3, frail: 0.5, gift: 8 },
             // Царевна-Несмеяна of the tales, whom nobody could make laugh. Seeing him within `far` she weeps: `n` great tears, `gap` s apart, fly for `air` s and lie as puddles `r` round, `ring` from him all about, for `life` s; she herself goes at `trudge` of
             // her speed. A plain foe that treads in one goes over: it lies `lie` s, sliding on for `slide` and losing `trip` of its health (at least `tripMin`), and takes `fan` more along, theirs too, `chain` deep; it keeps its feet for `again` s after. He slips
             // as well: `skid` s straight on, × `v` as fast, no steering, and bowls over all within `bowl` of him; then he keeps his feet for `grip` s. Each foe down cheers her up by 1, his own slip by `own`. With need + needPer × minutes of it she
             // laughs till she drops: `cut` of her health gone, on her back for `fun` s, blows `frail` heavier, the foes within `catch` laugh with her for `giggle` s, and he gets `gift` gold. All the puddles dry first, and with less than half of it she
             // stands, draws breath for `wind` s and howls: within `wail` he is wounded by her bite × `hurt` and slides off, away from her. She weeps again `every` s later
             weep:     { name: 'Элита-несмеяна', first: 1.6, every: 8, retry: 0.4, far: 115, n: 4, ring: 46, gap: 0.3, air: 0.55, r: 15, life: 7, trudge: 0.55, lie: 1.3, slide: 26, trip: 0.1, tripMin: 4, fan: 1, chain: 2, again: 2,
                         skid: 0.45, v: 1.7, bowl: 7, grip: 1.2, own: 3, need: 9, needPer: 0.5, fun: 4, cut: 0.25, frail: 0.5, catch: 85, giggle: 2.2, gift: 8, wind: 1.1, wail: 72, hurt: 1.2 },
             // Seeing him within `far` she sends her brush to paint `n` little men in a ring of `ring` round him, one after another, `line` s each. The paint is wet for `dry` s more; then the man gets up and goes
             // for him: a skeleton's strength with `hp` of its health, `quick` × as fast, and never over `most` of them about. Whoever runs over a picture, within `w` of its middle, smears it: the foes within `blot` of it
             // have paint in their eyes for `blind` s. All `n` smeared, and the brush has painted her: flat on the ground she lies for `flat` s, a picture herself, no weapon finds her, those who stand on her step back `gap` from her edge, and the foes within `spray` stare for
             // `stare` s. Now the hero rubs her out: every step he runs within `wide` of her edge takes `per` of her health, `cut` in all. With that rubbed away, or her time up, she peels herself off, stands for `up` s, and paints again `every` s later
             brush:    { name: 'Элита-рисовальщица', first: 1.6, every: 7, retry: 0.4, far: 125, n: 3, ring: 42, line: 0.5, dry: 2, w: 10, hp: 0.8, quick: 1.35, most: 6, xp: 1, blot: 28, blind: 1,
                         flat: 4.5, gap: 16, spray: 60, stare: 2.2, wide: 9, per: 0.007, cut: 0.65, up: 1.5 },
             // Seeing him within `far` she throws the end of a skipping rope to a plain foe within `pick` of her, and it hops into its place in `call` s: she and it stand `half` to either side of a
             // middle that glides after the hero, `trail` a second. Round goes the rope: it whips the ground every `beat` s, each time `quick` of that, never under `least`; whoever is within
             // `w` of the line then is struck: the hero for `hurt` of her blow, a foe for `foe` of its health (`dmg` at least), it is tossed the way the rope goes and reels for `reel` s.
             // The hero runs under it: from `arm` on one side of the line to `arm` on the other between the ends, unstruck, is one, and one a round is all; at `need` she and her mate are wound up in the
             // rope, `knot` s, and it lashes out for `r` round them: the foes there lose `lash` of their health (`hard` at least), a guardian `boss` of hers; she loses `own` and
             // lies for `daze` s, her mate loses `mate`. After `beats` beats, or if he is beyond `leave`, she winds the rope up, and turns it again `every` s later
             rope:     { name: 'Элита со скакалкой', first: 1.6, every: 6, retry: 0.4, far: 100, leave: 130, pick: 120, call: 0.7, half: 42, trail: 24, beat: 1.25, quick: 0.95, least: 0.85, w: 5, hurt: 1.2,
                         foe: 0.25, dmg: 12, kb: 90, reel: 0.5, arm: 10, need: 3, beats: 10, knot: 0.4, r: 60, lash: 0.6, hard: 18, boss: 0.4, mate: 0.6, own: 0.45, daze: 3.5 },
           } },
  gold: { coinChance: 0.025, coinMin: 1, coinMax: 3, elite: 15, boss: 50, chest: [10, 25] },
  // Сундук стража: a guardian (not the Lord) leaves a bigger, iron-bound chest: `picks` rewards one after another (the
  // first opens with its scene, the rest follow straight on), and `gold` instead of the plain chest's
  guardChest: { picks: 2, gold: [30, 50] },
  // lanterns turn up just past the edge of the view; a weapon hit or a touch breaks one and it drops a find
  props: { first: 25, every: 24, max: 2, r: 5, coin: [3, 6], gem: 5,
           drops: [['coin', 2], ['turnip', 3], ['cloth', 3], ['fern', 3], ['salute', 3], ['sword', 4], ['seine', 4], ['mortar', 4], ['mirage', 4], ['ward', 4], ['potion', 4], ['gem', 3], ['saucer', 4], ['chalk', 4], ['magnet', 3], ['scroll', 3], ['freeze', 3], ['key', 3], ['drum', 4], ['flies', 3], ['league', 4], ['kasha', 4], ['milk', 4], ['suma', 4], ['knights', 4], ['koschei', 4], ['emelya', 4], ['swatter', 4]],
           scroll: 0.5,      // Громовой свиток: every non-boss enemy on screen takes half its max HP + 10
           freeze: 4,        // Ледяная печать: seconds every non-boss enemy stands frozen
           drum: { t: 8, rate: 1.5 },   // Боевой барабан: for `t` s every weapon works `rate` times as fast (its clock runs faster)
           // Банка светлячков: for `t` s `n` fireflies circle the hero `r` away (each swinging in and out), and each stings a foe
           // within `reach` of it for `dmg` (might and crits count), then rests `hit` s; at night each is a small light
           flies: { t: 15, n: 8, r: [16, 32], spin: 1.6, dmg: 10, hit: 0.5, reach: 6 },
           // Рябиновый оберег: for `t` s `n` rowan berries circle the hero `r` away; each turns aside one blow (any wound that
           // goes through hurtHero: bites, shots, map events), popping, and he is safe `iframes` s after. A fresh one refills them
           ward: { t: 45, n: 3, r: 13, spin: 2.4, iframes: 0.5 },
           // Морок: a flask of lilac haze. The hero's double stands where he drank it for `t` s; plain walkers within `r` of it
           // (the ones a rune would draw) go for it instead of him, `pull` of their step; it beckons in a wave every `wave` s.
           // When its time is out (or he is a screen away) it bursts: foes within `burst` wade, slowed, `slow` s
           mirage: { t: 7, r: 120, pull: 1, wave: 1.2, burst: 45, slow: 2.5, warn: 1.5 },
           // Ржавый ключ: somewhere `dist` away (a random way) a buried cache shows, a gold arrow pointing to it; reach it within
           // `t` s (within `r` + the hero's own) and it bursts open: a chest at that spot and `coins` coins round it. In time it
           // sinks back (nothing lost). A fresh key while one waits only winds its time back to full
           key: { dist: [180, 260], t: 30, r: 10, coins: [4, 7], coin: [2, 4] },
           // Обережный мел: the hero draws a chalk circle `r` round his feet (a flattened ring, `squash`) that stands `t` s where
           // he drew it. No foe but a guardian or the Lord steps over the line: a foe inside is thrown out (`kb`), one that
           // presses in stays at the rim (sparks every `fxGap` s at most); a foe's shot that flies into the ring crumbles on
           // the line, so do pine cones and clumps of mire thrown into it; a guardian's boulder, snowballs and map events
           // come over it as before. The last `warn` s the line flickers.
           // A fresh piece of chalk draws a new circle where he stands. A foe on the line is seared `sear` every `tick` s (might
           // and crits count). As the circle wears out the line flares: foes within `flare` past it are thrown back
           // (`flareKb`) and wade `slow` s, so he is not left in a ring of them. A first draft without the searing and the
           // flare was a trap: a bot that stood in every circle won 15 of 48 forest runs, 20 with circles that did nothing
           chalk: { t: 8, r: 26, squash: 0.66, kb: 140, warn: 2, fxGap: 0.12, sear: 6, tick: 0.5, flare: 26, flareKb: 220, slow: 2 },
           // Летучая ступа: the hero climbs into a witch's mortar and for `t` s flies `lift` above the crowd, `speed` × as quick
           // (`up` s to rise). Nothing reaches him there, nothing on the ground (mire, ice, rock, traps) holds him, and the
           // broom sweeps crystals to him from `gather` × as far. For the last `warn` s a ring on the ground shows where he
           // will come down; he can still steer. Then it drops (`down` s) and smashes: every foe within `r` (the ring is
           // flattened by `squash`) takes `dmg` × the foes' health growth (might and crits count), is thrown out (`kb`) and
           // lies dazed `daze` s; he is safe `grace` s more. A fresh mortar in the air winds the time back. Holding on to its rim,
           // he fights at `arms` of his pace: a first draft with the weapons at full pace cleared the ground beneath him, and he
           // came down on 1.3 foes a landing; now they gather under him, 13 a landing
           mortar: { t: 6, up: 0.45, lift: 17, speed: 1.35, gather: 2.5, arms: 0.3, warn: 2, down: 0.25, r: 42, squash: 0.7, dmg: 45, kb: 240, daze: 1.2, grace: 0.8 },
           // Сапоги-скороходы: seven-league boots out of the old tales. For `t` s he does not walk where the stick points, he leaps
           // there: `len` far, `air` s over everyone's heads (nothing reaches him), then stands `rest` s (safe the first `grace`)
           // and is off again; let the stick go, and he stays where he is while their time runs. Each landing stamps: every foe
           // within `r` (flattened by `squash`) takes `dmg` (× the foes' health growth), is thrown out (`kb`) and lies dazed `daze`
           // s. A step that came down on a foe counts, a step on bare ground starts the count again: each in a row is `grow` wider
           // and `per` harder (up to the sixth), and the `seven`th is a seven-league one (`big`): further, higher, wider, `dmg` ×
           // as hard, a coin of `gold` if it struck anyone. Crystals fly to him from `gather` × as far. When their time is
           // out the boots slip off his feet (he is safe `after` s) and run on without him: `solo.n` steps (one more for every `solo.per` of the longest
           // row, `solo.most` at most), each to where the crowd is thickest, `solo.dmg` × as hard. A fresh pair while he
           // wears one winds the time back
           league: { t: 10, first: 0.25, len: 54, air: 0.38, rest: 0.13, grace: 0.12, after: 0.8, lift: 24, r: 23, grow: 1.6, squash: 0.72, dmg: 20, per: 0.08, kb: 105, daze: 0.5, seven: 7, warn: 2, gather: 1.5,
                     big: { len: 80, air: 0.62, lift: 48, r: 54, dmg: 2, kb: 210, daze: 1.2, gold: [3, 6] },
                     solo: { n: 3, per: 5, most: 7, wait: 0.35, len: 58, air: 0.36, rest: 0.1, lift: 20, r: 26, dmg: 1.2, look: 150 } },
           // Репка: the turnip of the old tale. A seed sown behind him (`back`) swells in `grow` s into a giant turnip, and plain foes from
           // within `call` of the end of the row run up (`rush`, or `run` × their own pace; `way` at once at most) and pull: the first by its
           // leaves (`first` from the middle of it), each next one holding the one before (`pitch` apart), `most` in all. In the row there
           // are no bites, no spells, and his weapons take off only `guard` of a blow. The row swings round after the hero, its end at
           // `swing` a second. They pull and pull, and can't pull it out: with `need` or more in the row he runs up to its end
           // (`reach`) and takes hold as the mouse did. A moment (`heave`), and out it pops: they topple one over another, `domino` s
           // apart, each for `dmg` + `each` × its place (× the foes' health growth), dazed `daze` s, and the turnip flies over
           // them for `air` s and comes down `over` beyond the end: `land` + `landEach` × (how many pulled) to everyone within `r` (`squash` as
           // deep as wide; an elite takes `elite` of it, a guardian `boss`). He is safe from the grip till `safe` s after it lands.
           // It splits: a slice for every `per` who pulled (`heal` each; none in «Без зелий»), coins (`gold` each), and for `full` in the row a chest. Nobody
           // comes in `t` s: they have it out by themselves at `self` of the force, and there is nothing to gain
           turnip: { t: 18, back: 20, grow: 1.4, call: 120, way: 4, rush: 75, run: 1.3, first: 19, pitch: 9, most: 10, need: 6, full: 10, guard: 0.12, swing: 42, reach: 13, beat: 0.9,
                     heave: 0.4, air: 0.75, domino: 0.055, over: 14, dmg: 24, each: 4, daze: 1.2, kb: 120, land: 40, landEach: 6, r: 56, squash: 0.75, elite: 0.8, boss: 0.5, safe: 0.4,
                     self: 0.5, per: 3, heal: 5, gold: [3, 5], coins: 4, lie: 1.6 },
           // Яблочко на блюдечке: the silver saucer of the old tales with an apple rolling on it. For `t` s a painted saucer (`r`, `squash` as deep
           // as wide) lies under his feet and goes where he goes; it tilts the way he runs. The apple (`size`: unripe, ripe) rolls down the
           // tilt (`tilt`), and back to the middle when it lies flat (`bowl`), a little slower each time (`drag`): run, and it runs before him; stop
           // or turn, and it flies back at those behind. Faster than `least` it strikes whoever it meets, one foe no more often than every
           // `again` s: `dmg` + `fast` × its speed, up to `ripe` more as it ripens (× the foes' health growth; an elite takes `elite` of it, a guardian
           // `boss`); shots it meets are crushed. Hard against the rim (`hard`), the porcelain rings (`clang`): whoever stands there is struck, thrown
           // out and dazed. With `need` struck it is ripe. When the time is out it jumps into his hand (`bite` s) and he eats it: `heal` from the first to
           // the second as it is ripe (none in «Без зелий»), and a ripe one leaves `seeds` crystals of `gem`
           saucer: { t: 14, lay: 0.6, r: 64, squash: 0.8, start: 34, size: [8.5, 12], tilt: 640, lean: 9, bowl: 9, drag: 0.45, bounce: 0.6, dash: 1.7,
                     least: 45, dmg: 9, fast: 0.13, ripe: 0.6, again: 0.4, kb: 95, daze: 0.4, elite: 0.8, boss: 0.5, need: 24,
                     clang: { hard: 130, rest: 0.45, r: 30, dmg: 16, push: 150, daze: 0.9 }, rumble: 34, late: 2.5, bite: 0.55, heal: [6, 30], seeds: 6, gem: 3 },
           // Горшочек каши: the pot of the old tale that cooks by itself, and won't stop till it is told to. It stands where he picked it up and boils
           // for `t` s: the porridge runs over the brim and spreads on the ground (`r`: at first, at last; `squash` as deep as wide). It smells good:
           // whoever a lure draws (no guardian) and is within `call` goes to it (`rush` × his pace), stands round the pot (`stop`) and eats, and he who
           // has smelt it has no mind for biting. Blows sink into the porridge: a plain foe in it takes `soft` of a weapon's. Whoever walks into it wades
           // (`wade` of the pace), so does he (`hero`), only less. Once it has boiled `first` s and he has been `out` from it, he may come back and lay a
           // hand on it (`grab`): «Горшочек, не вари!» The porridge runs back into the pot in `pull` s and drags every plain walker standing in it along
           // (`drag` a second), and the pot spits it all out again (`boom`): everyone within `r` takes `dmg` (× the foes' health growth) and `part` of
           // his health, both from raw to done (an elite `elite` of its health, a guardian `boss`), is thrown out and dazed. The longer it boiled, the
           // harder. Then a bowl for him: `heal` from raw to done (none in «Без зелий»); from `ripe` on (a share of `t`) it is a good porridge: his blows
           // are stronger by `might` for `strong` s, and `coins` of `gold` and `seeds` crystals of `gem` fly out with it. He is safe from the grip till
           // `safe` s after the pot spat. The last `late` s the lid rattles. Not told in time, it boils over (`over`: to `r`, gone in `t` s): nothing for
           // him, and whoever stands in it has eaten himself whole again. Each pot is a pot of its own: two may boil at once
           kasha: { t: 12, r: [18, 66], squash: 0.72, first: 4, out: 32, grab: 14, call: 190, rush: 1.25, stop: 15, wade: 0.5, hero: 0.85, soft: 0.2, late: 2.5, ripe: 0.75, pull: 0.7, drag: 125, near: 9,
                    boom: { r: 70, dmg: [12, 44], part: [0.2, 0.9], elite: [0.1, 0.3], boss: [0.02, 0.06], kb: 230, daze: 1.2 },
                    heal: [6, 30], might: 0.4, strong: 15, coins: 4, gold: [2, 4], seeds: 6, gem: 3, safe: 0.8, eat: 0.5, done: 1.8,
                    over: { r: 78, t: 2.4 } },
           // Двое из сумы: «Двое из сумы!» Two lads with cudgels leap out of a sack (`up` s) and run with him for `t` s, one before him and one behind, `side` away (`run`: their pace, at least).
           // The line between them has no front or back: it turns with the way he runs (`turn` rad/s at most) by the shorter way. Each takes a swing (`swing` s) at whoever comes
           // within `beat.r` of him, every `beat.every` s: `dmg` × the foes' health growth and `part` of his health (elites and guardians only so much), thrown off by `kb`. A plain foe no
           // bigger than `big` within `near` of one of them is the ball: the lad runs up, strikes, and he flies to the other lad (`v` a second, never quicker than `least` s; `hold` s on the cudgel), who
           // strikes him back, and so on till he falls apart (`self` of his health a blow, so some ten passes, however weak he was). Whoever stands in his way, within `r`, is bowled over sideways, once a flight, no oftener than `again` s.
           // One ball at first, a second and a third after `more` passes. When the time is up both wind up (`wind` s) and bat all they have into the thickest of the crowd within
           // `far` of him, so that he sees it (`end`: `air` s, `apart` between them), where each bursts within `r`; then back into the sack (`gone` s). A second sack meanwhile: `t` longer
           suma: { t: 13, up: 0.55, side: 46, run: 150, turn: 4.4, swing: 0.26, big: 9, near: 50, v: 200, least: 0.3, hold: 0.09, r: 9, dmg: 9, part: 0.13, elite: 0.035, boss: 0.007, kb: 80, again: 0.3, self: 0.1,
                   more: [6, 16], beat: { every: 0.6, r: 19, dmg: 10, part: 0.12, elite: 0.03, boss: 0.006, kb: 110 },
                   end: { wind: 0.6, far: 90, air: 0.5, apart: 16, r: 27, dmg: 16, part: 0.35, elite: 0.1, boss: 0.02, kb: 130, daze: 1.4 }, gone: 0.6 },
           // Тридцать три богатыря: the sea splashes out of the lantern, and `n` knights in scales like fire come out of it, one every `each` s, with old Chernomor. For `t` s they march with him.
           // He runs: they are a wall before him, `cols` files `side` apart, ranks `row` apart, the first `ahead` of him, its ends bent back (`bow`); it turns with him (`turn` rad/s at most, each man runs `run` a
           // second at least), so a turn sweeps the crowd like a door. He stands for `still` s: they lock shields in a ring round him, `ring.gap` a man, never closer than `ring.min`, `ring.squash` as deep
           // as wide; as long as there are `ring.hold` of them nobody gets in, and whoever is inside is pushed out (`ring.out` a second). No foe walks through a man (`r`; `outw` how much of the shove is away from
           // the hero; elites give way `heavy` as much, a guardian `giant`), and each foe who presses on them breaks a shield every `bite` s, an elite `gash`, a guardian `crush`: a man at a blow; a foe's shot within `shot` of one breaks on another. Every `every` s each stabs the nearest foe within `reach`: `dmg` × the foes'
           // health growth and `part` of his health (elites and guardians only so much), a push of `kb`. A man has `hp` shields; the last one gone, and he is foam: the man behind steps forward.
           // When the time is up the old man calls (`end` s), and those who are left go home as a wave into the thickest of the crowd (`wave`: `v` a second, `len` far, `w` + `more` a man to either side), each foe is struck once,
           // `part` + `full` × the share of the men left, carried along (`carry` of its pace), dazed. Another such lantern meanwhile: the ranks are full again and the time begins anew
           knights: { t: 13, n: 33, each: 0.024, cols: 11, side: 8.6, row: 9, ahead: 38, bow: 0.011, run: 125, turn: 3.2, still: 0.3, ring: { gap: 8, min: 18, squash: 0.85, hold: 12, out: 150 }, r: 5, outw: 1.3, heavy: 0.5, giant: 0.2,
                      hp: 5, bite: 1.1, gash: 2, crush: 5, reach: 11, every: 0.7, dmg: 8, part: 0.12, elite: 0.02, boss: 0.004, kb: 40, stab: 0.24, shot: 8, few: 10, end: 0.6,
                      wave: { v: 150, len: 82, w: 24, more: 1.3, band: 16, carry: 0.8, dmg: 14, part: 0.12, full: 0.2, elite: 0.06, boss: 0.012, kb: 120, daze: 0.9 }, gone: 0.5 },
           // Мухобойка: a green fly as big as a fist gets out of the lantern, and out of the sky after it comes a swatter as big as a barn door. For `t` s the fly circles the hero (`orbit` away) and every `buzz` s comes down on somebody's
           // head: within `reach` of him, on the side he is heading for (`cone`: how wide), where the most of them stand within `r` (an elite counts for `elite` heads, a guardian for `boss`). Everybody would like to swat it: plain foes within `lure` of it run there, `pull` a second (the second figures: when it sits on the hero); if the one it sits on falls, it hops over to the next. `sit` s later, splat! It hits whoever is within `r` of the
           // fly: `dmg` + `share` of their health, an elite `hard[0]`, a guardian `hard[1]`, and they are as flat as pancakes for `flat` s; then they pop up and shove those within `pop` of them. The fly is always gone by then.
           // Who stands still for `still` s gets the fly on his own head: the shadow grows for `self` s, and for the last `lock` of them it doesn't move any more. Get out from under it, and it lands on everybody who was at his heels: `wide` × as far and
           // `more` × as hard. Stay (within `own` of the middle), and he is the pancake: `hurt` of his health, `squash` s.
           // While it sits on him, plain foes only stare at it and don't bite.
           // At the end the fly sits down on the swatter itself: it aims for `aim` s, hits its own head and comes to pieces, `coins` gold among them. Another lantern's fly: the time starts again
           swatter: { t: 15, orbit: [20, 30], buzz: 0.8, go: 0.3, reach: 84, cone: 0.2, r: 25, lure: [62, 105], pull: [48, 72], elite: 4, boss: 6, sit: 0.5, dmg: 4, share: 0.35, hard: [0.09, 0.012], flat: 1.5, pop: 14, kb: 110,
                      still: 0.35, self: 0.9, lock: 0.42, wide: 1.5, more: 1.5, own: 11, hurt: 0.08, squash: 0.8, down: 0.28, warn: 2, aim: 1.1, gone: 0.9, coins: 4 },
           // Емелина печь: «по щучьему веленью, по моему хотенью: ступай, печь, сама!» A stove rises under the hero (`up` s) and for `t` s carries him, `speed` × as fast as he walks. It goes where the stick points, but is slow to turn: `turn`
           // radians a second, less `stiff` of that when hot; let the stick go, and it rolls on at `idle` of its pace (`ease`: how soon it picks up). Whoever gets under it (`long` ahead and behind, `r` to each side) takes `dmg` + `share` of his health,
           // an elite `elite`, a guardian `boss` (and the stove all but stops, `bump` of its pace), is thrown aside (`kb`) and lies flat as a pancake for `flat` s; the same foe again only after `every` s. Every one of them is a `log` on
           // the fire (an elite three): the stove gets hot, up to `more` faster and `hotter` harder, and cools by `cool` a second; from `hot` on it glows. Bites reach him up there by `soft` less.
           // For the `wish[i]`-th foe under it, and then for every `next`, the pike makes one more wish come true (`say` s till it does), in turn. Two pails: for `t` s they trot at its sides, `off` away, and whoever is within `r` of one is splashed
           // (`dmg` + `share`) and slips for `slip` s. An axe flies at `v` to the strongest within `reach` of him, `n` of them one after another (`dmg` + `share`, `elite`, `boss`), and every blow is firewood: `log` more heat. A sledge runs out ahead,
           // `len` at `v`, `r` wide (`dmg` + `share`, `elite`, `boss`, `kb`, `flat`).
           // Its time out (told `warn` s before), he jumps off, safe for `grace` s, and it sneezes: soot within `r` (`dmg`, `daze` s, `kb`), and out of its mouth fly hot loaves, one for every `per` it ran over, `most` at most, `heal` health each. `gone` s later it is no more.
           // Another stove on the way: the time starts again and `again` more heat
           emelya: { up: 0.6, t: 10, speed: 1.3, more: 0.35, turn: 2.9, stiff: 0.3, idle: 0.55, ease: 3, long: 9, r: 14, dmg: 20, share: 0.22, elite: 0.07, boss: 0.012, bump: 0.35, kb: 190, flat: 0.9, every: 0.7,
                     log: 0.055, cool: 0.2, hot: 0.6, hotter: 0.5, soft: 0.5, wish: [6, 14, 24], next: 12, say: 0.5, warn: 2, again: 0.3, grace: 0.8, gone: 0.9,
                     pails: { t: 4.5, off: 25, r: 13, dmg: 10, share: 0.12, slip: 1.1 },
                     axe: { n: 5, v: 250, reach: 95, dmg: 40, share: 0.4, elite: 0.12, boss: 0.02, log: 0.1 },
                     sled: { len: 190, v: 260, r: 15, dmg: 40, share: 0.4, elite: 0.12, boss: 0.02, kb: 220, flat: 1.2 },
                     end: { r: 56, dmg: 30, daze: 1.4, kb: 200, per: 8, most: 5, heal: 4 } },
           // Кощеев ларец: «смерть его на конце иглы, игла в яйце, яйцо в утке, утка в зайце, заяц в сундуке». The casket comes down on chains beside him (`land` s), shakes and bursts (`up` s), and out leaps a
           // hare. It hops from head to head, `hare.len` at a leap (`air` s, then `rest` s: from the first to the last over `tire` leaps), to where the most foes stand, but keeps `shy` away from the hero and within `ring` of him: so he drives it
           // before him. Whoever stands within `r` of the place it comes down on has his death on the needle now (`most` at most), and freezes with fright for `fright` s. When one of them falls,
           // his place goes to the nearest foe within `pass`, and every `third` such death takes hold of one more: his weapons make it grow. The hero lays hands on the hare (`grab`, not before `first` s; it digs itself in after `t` s, and all is lost), and a duck
           // flies out of it: round him, `ring` away, `spin` a second for `t` s, `high` up, and takes whoever is within `r` of its shadow. Its time out, or the hero under it (`scare`, after `first` s), it drops
           // an egg: down in `fall` s; he is within `catch` of the spot, and he has it. If not, it is smashed, and the needle lies there `lie` s, losing a death every `leak` s, till he picks it up (`grab`).
           // Then he bends it (`bend` s, nobody whose death is on it stirs) and it snaps: they fall one after another (`rip` s for every unit from him), plain ones whatever health they had, an elite loses `elite`
           // of hers, a guardian `boss`. For every `per` of them a coin of Кощей's gold, `coins` at most. Another casket meanwhile: the hare is fresh again, or the next one comes down when the needle is broken
           koschei: { land: 0.3, up: 0.9, side: 20, most: 40, pass: 110, third: 3,
                      hare: { t: 11, first: 0.8, len: 40, air: 0.36, lift: 15, rest: [0.12, 0.42], tire: 12, ring: 76, shy: 44, grab: 13, r: 24, fright: 0.9, late: 2.5 },
                      duck: { t: 3.4, first: 0.8, ring: 56, squash: 0.85, spin: 2.1, lag: 30, high: 27, r: 20, scare: 13 },
                      egg: { fall: 1.3, catch: 14, lie: 5, leak: 0.2, grab: 13 },
                      bend: 0.8, rip: 0.005, elite: 0.3, boss: 0.06, per: 4, coins: 6, gold: [2, 4], gone: 0.6 },
           // Крынка молока: «молочная река, кисельные берега». He runs, and the milk pours out of the jug behind him (on a `rope` of slack, a point every
           // `gap`) till `len` of the river is poured or `lay` s are up. It runs back the way he came (`flow` a second) between banks of kissel: milk to `w` from
           // its middle, kissel `bank` wider, `squash` as deep as wide, spreading in `grow` s. Kissel is sticky: whoever walks into it goes at `stick` of his pace
           // (a plain foe, an elite, a guardian). A plain walker who gets into the milk is carried off, back to where the jug was picked up, and there the river
           // spits him out (`spit`: flies `dist` in `air` s, within a fan of `fan`, takes `dmg` × the foes' health growth and `part` of his health, `share` of the
           // blow goes to whoever he comes down on within `r`, lies dazed); it won't take him again for `again` s. Who is stuck in kissel has no mind for biting (elites and guardians have). Whoever stands in the
           // milk drinks: `sip` health a second, up to so much a jug. An elite is only pushed along (`elite` of
           // the flow) and struck for `elite` of its health at the mouth. It runs `t` s once it is poured. If it has carried off `need`, they have churned it: it turns to
           // butter (`butter`), whoever stands in it goes down, and coins and crystals lie along it; then it dries up (`gone` s)
           milk: { len: 230, rope: 11, gap: 6, lay: 7, w: 9, bank: 6, squash: 0.85, grow: 0.5, flow: 84, stick: [0.4, 0.55, 0.75], t: 9, elite: 0.35, again: 1.6, sip: [4, 24],
                   spit: { dist: [40, 84], air: 0.5, fan: 2, r: 16, dmg: 14, part: 0.3, share: 0.5, elite: 0.06, kb: 70, daze: 1.1 },
                   need: 15, butter: { t: 1.7, daze: 1.6, coins: 4, gold: [2, 4], seeds: 6, gem: 3 }, gone: 0.9 },
           // Скатерть-самобранка: the tablecloth of the old tales that lays itself. It rolls out behind him (on a `rope` of slack, so it
           // follows his way in smooth bends) till `len` of it is laid or `lay` s are up; shorter than `least`, it rolls on by itself at
           // `self` a second. Every `seat` along it, `off` to either side, is a place with a dish. Any plain foe or elite within `call`
           // of a free place runs to it (`run` × its pace, `rush` at least), sits down and eats (`eat` s a dish, an elite twice as
           // fast): no steps, no bites, no spells; full, it dozes where it sits. A dish no one sits at yet heals the hero `bite` if he
           // is hurt and walks by it (`reach`), and is gone. `t` s after it is laid, or when every dish is empty, the cloth rolls itself up from
           // its first end (`roll` a second): the guests, and any plain foe within `sweep` of the roll, are rolled up in it, `most` at
           // most; an elite is only thrown off. At the last end it ties itself in a knot (`tie` s), hops, and shakes them all out: each takes
           // `dmg` + `each` × (how many) (× the foes' health growth; an elite `elite` of it, a guardian `boss`), so does whoever stands within
           // `r` (flattened by `squash`), and is thrown out (`kb`), dazed `daze` s. A coin of `gold` for every `per` who ate their fill,
           // `coins` at most, and from `need` on a chest. A fresh cloth while one lies fills the dishes again and winds the time back
           cloth: { len: 130, lay: 5, least: 50, self: 80, rope: 16, step: 4, wide: 8, seat: 11, off: 13, call: 54, run: 1.8, rush: 48, t: 9, eat: 2.4, bite: 3, reach: 8,
                    roll: 120, sweep: 17, most: 40, tie: 0.6, dmg: 34, each: 1.5, elite: 0.6, boss: 0.3, r: 44, squash: 0.7, kb: 210, daze: 1.2, per: 4, coins: 6, gold: [2, 4], need: 18 },
           // Цвет папоротника: the fern flower of the old tales burns in his hand for `t` s, and whoever carries it must not look
           // back. It keeps his way, which follows where he runs (`ease` a second): step against it (the cosine under `look`) for
           // longer than `grace` s in all, and the flower goes out, the ferns let go. Plain foes and elites that were before him,
           // within `ahead`, and are left behind within `wide` of him are caught by ferns: rooted `hold` s (an elite `elite` of
           // it), no bites, then a flower of fire bursts on them: `dmg` (× the foes' health growth) and `splash` of it to all
           // within `r`, guardians too; one felled in the ferns bursts at once (`fuse`). The crowd right in his way (nearer than
           // part[0], within part[1] to a side) gives way at part[2] a second (an elite at half that). When the time is out and he has
           // not looked back, the earth opens `far` before him (`dig` s): a coin of `gold` for every `per` caught, `most` at most,
           // and from `need` on a chest. A fresh flower winds the time back
           fern: { t: 12, ease: 2.4, look: -0.25, grace: 0.4, ahead: 90, wide: 46, hold: 1.1, elite: 0.6, dmg: 34, r: 20, splash: 0.5, squash: 0.75, fuse: 0.12, kb: 60, part: [42, 18, 60],
                   far: 58, dig: 0.9, per: 4, most: 8, gold: [2, 4], need: 20 },
           // Невод: the hero casts a fishing net (`fly` s in the air) round the thickest knot of foes within `cast`, `open` wide,
           // and for `t` s drags it behind him on a rope `rope` long (cast further, it is hauled in at `reel` a second); it slides
           // on a little when he turns (`drag`: how soon it stops). Any plain foe no bigger than `big` that touches it is tangled
           // in it, `max` at most: it can't step, bite or cast, and lies packed in the bag, whose mouth is `r0` + `grow` × √(how
           // many) wide (flattened by `squash`). The net sweeps up crystals and coins too. No blow hurts the tangled: `share` of
           // it (more if one or two are in it: 1 / how many, so a small catch loses nothing) is stored in the strands, which glow
           // the hotter the more they hold. The last `warn` s the rope creaks; then the net is pulled tight (`haul` s) and
           // bursts: each in it and each within `wide` round it, a guardian too, takes `dmg` + `each` × (how many) (× the foes'
           // health growth) and all that the net has stored, is thrown out (`kb`) and lies dazed `daze` s.
           // A fresh net while one is out winds the time back. A first draft let the weapons fell them one by one in the net
           // (and passed a fifth of each blow to the rest): it never held more than a few
           seine: { t: 10, cast: 110, fly: 0.45, open: 40, rope: 30, reel: 90, drag: 5, big: 9, max: 40, r0: 29, grow: 1.4, squash: 0.66, share: 0.4, warn: 2, haul: 0.5, dmg: 20, each: 1, wide: 22, kb: 170, daze: 1.2 },
           // Меч-кладенец: a sword out of the old tales, too big for anyone, that hews by itself. Drawn from the ground (`up` s), it
           // stays in his hands `t` s and strikes where he goes: a sweep of `arc` to each side of his way in `swing` s, from side to
           // side, `rest` s apart, and every third (`round`) goes right round him (`spin` s). The blade is `len` long; each foe it
           // fells makes it longer by `grow`, up to `most`. A blow (`dmg` × the foes' health growth, might and crits count) throws
           // back `kb`; a foe's shot met by the blade is cut out of the air. The last `warn` s a lane shows ahead of him: at the
           // end the sword leaves his hands and flies, whirling, `far` along it at `fly`, hewing (× `thrown`) all within `wide` × its
           // length, then stands in the ground `stuck` s and sinks. A fresh sword while he holds one winds the time back, the
           // length stays. In the air or underground he does not swing, and its time waits
           // Потешные огни: a bundle of `n` rockets. He sets the first at his feet and another every `gap` he walks, a cord running
           // from each to the next; with the last one in the ground (or `t` s gone) the cord is lit at its far end, the fire runs
           // along it at `cord`, and each rocket it reaches goes up (`rise` s, `high` over the ground), leaning over to where the most
           // foes stand within `lean` of it, and bursts there. Every foe within
           // `gaze` of a rocket stops where it is and stares at the sky till `awe` s after the burst (an elite half as long, `elite`;
           // guardians don't care): no steps, no bites, no spells. `fall` s after the burst the sparks are down: each foe within
           // `r` of the spot below it (flattened by `squash`) takes `dmg` (× the foes' health growth, might and crits count), is set
           // alight `burn` s and thrown aside (`kb`). If `need` foes or more have stared at the row, the Firebird rises from the
           // last burst and flies back past the others at `speed`: all within her `r` are struck for her `dmg` and set alight,
           // all within her `gaze` stare. A fresh bundle while he holds one adds its rockets and winds the time back
           salute: { t: 12, n: 7, gap: 24, cord: 80, rise: 0.5, high: 46, fall: 0.7, r: 30, squash: 0.7, dmg: 24, burn: 2, kb: 60, gaze: 75, run: 50, lean: 50, awe: 0.9, elite: 0.5, need: 12,
                     bird: { speed: 105, high: 34, r: 26, dmg: 40, gaze: 75, away: 1 } },
           sword: { t: 10, up: 0.5, arc: 1.3, swing: 0.2, spin: 0.42, rest: 0.4, round: 3, len: 38, grow: 1.25, most: 84, dmg: 24, kb: 90, warn: 1.6, far: 120, fly: 240, wide: 0.4, thrown: 1.5, stuck: 1 },
           mimic: { from: 120, chance: 0.18 } },   // from 2:00 this share of new lanterns are Фонари-обманки (ENEMIES.mimic)
  // Алтарь обета: now and then a stone altar rises just past the edge of the view. Standing on it for `hold`
  // seconds swears a vow: for `time` seconds enemies come `spawnMul` times as fast, and killing `need` × the
  // usual number of them (kills per second, smoothed) in time drops a chest and coins. A missed vow costs nothing.
  // Туманная топь: Прилив. Every `every` s for `dur` s the mire swells to (1 + `grow`) of its size over `ramp` s and sinks
  // back at the end; as it rises, `rise` drowned climb out of the pools nearest the hero (but not right beside him)
  // Сумеречное стадо (forest): a few times a run a herd of twilight stags gallops across the field along a marked lane, in `waves`
  // passes; foes caught on it are trampled (elites and guardians only lose a share of their health), the hero is hurt once per pass
  alarm: { first: 200, every: 150, dur: 12, ramp: 0.6, speed: 1.35, xp: 2, toll: 3 },   // Набат (ruins): foes rush, gems are worth double
  // Сторожевой костёр (maps with `watch`): every `every` s (from `first`) the outpost's old watch fire flares up `dist`
  // from the hero (ahead of him if he walks). The dead are drawn to the living flame: plain walkers within `lure` turn
  // towards it (`pull`) and each one at it (within `r` + its own radius + `touch`) tramples `bite` of its `hp` a second.
  // The hero within `warm` of it mends `heal` a second. Kept burning `hold` s, it flares into a signal fire: every foe
  // within `burst` is burnt for `dmg` (+ `perMin` a minute, less to elites and guardians), thrown back `kb` and set
  // alight `burn` s, and a chest is left by it; trampled out, it smokes and is gone (`fade`). Not in the finale
  watch: { first: 270, every: 150, dist: [52, 72], r: 8, hp: 100, hold: 20, lure: 120, pull: 0.85, touch: 5, bite: 4, warm: 34, heal: 1.5,
           burst: 95, dmg: 60, perMin: 6, elite: 0.5, boss: 0.25, kb: 130, burn: 2, fade: 1.5 },
  herd: { first: 230, every: 150, waves: 3, warn: 1.7, gap: 0.9, n: 7, speed: 140, half: 16, aim: 8, spread: 90, r: 7, edge: 40, hurt: 12, elite: 0.3, boss: 0.06, kb: 120 },
  tide: { first: 240, every: 150, dur: 16, ramp: 3, grow: 0.5, rise: 3, near: 30, far: 150 },
  // Снежный перевал: Метель. Every `every` s for `dur` s the wind blows left or right (ramping over `ramp` s): it pushes
  // the hero at `push` (quicker downwind, slower against it), carries crystals at `gems` and blows floating enemies along
  blizzard: { first: 270, every: 150, dur: 14, ramp: 1.5, push: 14, gems: 6, floaters: 0.6 },
  // Снежный перевал: Лавина. Every `every` s (from `first`) the slope above rumbles and `crags` rocks stand out of the snow
  // `above` over the hero (one within `near` of him, the rest within `spread`); `warn` s later a wall of snow `depth`
  // deep rolls down the whole screen at `speed`, from just above its top edge to just below its bottom (`edge` beyond
  // the sides). Below each crag a lane `lee` wide stays clear: the snow parts round the rock. Caught in it, the hero is
  // hurt once (`hurt`) and carried `carry` s down; walkers are buried (elites and guardians lose `elite` / `boss` of
  // their health), fliers and spirits pass over; loose crystals ride down with it. A dash goes through unharmed
  avalanche: { first: 330, every: 165, warn: 2.4, crags: 3, near: 30, spread: 120, above: 30, edge: 60, lee: 26, speed: 95, depth: 28,
               hurt: 16, carry: 0.3, kb: 100, elite: 0.25, boss: 0.05 },
  // Испытание «Тень по пятам»: the hero's own shadow walks his path `delay` s behind him (the trial's `heels` mod; the path
  // is kept a sample every `step` s). It rises `rise` s after the run starts; meeting it hurts (`dmg`). Standing still
  // brings it to him: `warn` s before it arrives a ring closes in at his feet. A dash goes through it
  heels: { step: 0.05, rise: 0.6, r: 9, dmg: 10, warn: 1.2 },
  // Испытание «Тесный круг»: the dusk closes round the spot where the run began (the trial's `closing` mod). The ring's
  // radius starts at `r[0]`; at each time in `at` the next ring is shown for `warn` s, then the dusk closes to it over
  // `shrink` s. Outside it the hero burns: `dmg` (+ `perMin` a minute of the run) a blow, paced by his blink after a blow.
  // Foes, crystals and finds are not touched by it; after the last step the ring stays as it is, the night too
  closing: { r: [380, 300, 230, 175, 135], at: [160, 340, 520, 700], warn: 10, shrink: 20, grace: 0.75, tick: 0.6, dmg: 6, perMin: 0.8 },
  // Испытание «Кровавая луна»: the moon rises `first` s into the run and again every `every` s (start to start), for `dur`
  // s; `warn` s before, a warning. While it is up the foes (not guardians or the Lord) run × `speed`, every blow a foe
  // deals the hero is × `dmg`, and every crystal that falls is worth × `xp`. Speed alone helped the flee bot (foes came
  // into reach sooner: 70 forest wins of 96 against 55 with no trial), so the moon bites too and pays less
  moon: { first: 60, every: 75, dur: 15, warn: 4, speed: 1.4, xp: 1.5, dmg: 2 },
  // Испытание «Матёрые»: every `every` s a plain foe stays alive it gains a rank, up to `max`. A rank adds `hp` of the
  // health it came with (to its wound too, so it is not healed), `speed` of its pace (never past `cap` of the hero's own),
  // `dmg` of its bite and `xp` of its crystal. Not guardians, elites, lanterns, sleepers, doubles, eggs or the links of
  // a chain (they walk at their head's pace). Faster foes alone help the flee bot (they come into its weapons), and a big
  // crystal paid it well: bite +25% and crystal +50% a rank gave 57 forest wins of 96 against 55 with no trial; bite +50%
  // and crystal +20% gave 23 of 48 against 29 (every 15 s: 16; health +75%, no crystal: 26)
  seasoned: { every: 20, max: 3, hp: 0.5, speed: 0.1, dmg: 0.5, xp: 0.2, cap: 0.92 },
  // Испытание «Неупокоенные»: a plain foe that falls gets up again with the chance `chance`. `wait` s after, it climbs
  // out of the ground where it fell (`rise` s, untouchable meanwhile, like the dead the bog gives back), a pale shade
  // with `hp` of its health and `speed` times its pace; it leaves no crystal, and it does not get up a second time. Not
  // guardians, elites, doubles, eggs, the links of a chain, the drowned (they rise on their own), nor the map's odd ones
  // (the magpie, the singing face, the watchman). Weak shades changed nothing for the flee bot: a quarter rising at half
  // health with half a crystal gave forest 45 of 96 (as without the trial), with no crystal and 60% health 46; a third
  // rising at full health 37
  restless: { chance: 0.3, wait: 0.5, rise: 0.9, hp: 1, speed: 1.15 },
  // «Забытые капканы»: old traps lie about the field. While fewer than `n` armed ones lie within the ring round the hero,
  // one more is laid out of sight: `edge` past the corner of the view, at most `ring` further, never within `gap` of
  // another; one beyond the ring and `drop` more is gone. The hero's feet on one (a dash or a flight passes over): held
  // `hold` s (a dash tears free) and hurt `dmg`. A walker's feet on one: wounded `foeDmg` (not a weapon) and held
  // `foeHold` s, if any. A sprung trap is spent: it lies shut once its catch is free and is gone `open` s later.
  // Forest 48: holding the foes (2.5 s, 24 dmg) made the trial a gift to a bot that never steps on one (26 wins with
  // 40 traps against 23 without the trial): now they are only wounded. 40 traps, 1.5 s, 15: careful bot 22, blind 19
  snares: { n: 40, edge: 10, ring: 120, gap: 34, drop: 60, r: 4.5, hold: 1.5, dmg: 15, foeDmg: 12, foeHold: 0, slip: 7, open: 1, rise: 0.4 },
  // Испытание «Голодный край»: fullness counts seconds of food (`max` at the start). From `from` s it melts a second a
  // second; each fallen foe feeds `kill` s, less as the horde grows (divided by run time / `fade` once past it: there
  // are ever more foes to eat), an elite `elite` s, a guardian `boss`. Potions heal but don't feed: at 1.2% a foe they
  // came so often late in a run that they alone kept the bar full. Under `warn` s the bar under the hero flashes;
  // empty, he loses `starve` health a second, a bite every `tick` s
  // Серия: foes beaten less than `gap` s apart are one streak, and a wound ends it. From `show` the HUD counts it with a line that drains to
  // the gap; at each of `marks` it flares (a gold count rising over the hero, a chime). Nothing in the fight changes
  streak: { gap: 2, show: 10, marks: [100, 250, 500, 1000, 2500, 5000, 10000] },
  hunger: { max: 30, from: 15, kill: 1, fade: 33, elite: 8, boss: 20, warn: 10, starve: 4, tick: 0.5 },
  // «Тяжёлая сума»: the crystals gathered toward the next level weigh the hero down: his pace is × (1 − `slow` × the part
  // of the bar filled), and a level-up empties the pouch (what spills over the level stays in it). From `warn` of the
  // bar the tip comes up
  pouch: { slow: 0.35, warn: 0.6 },
  // «Шрамы»: every wound leaves a scar: `share` × the wound comes off the hero's greatest health as well (never more than
  // `cap` of it in all), and the scars stay until his next level, which heals them all (the greatest health comes back,
  // the health itself does not)
  scars: { share: 0.35, cap: 0.5 },
  // «Пугливые кристаллы»: `wake` s after it falls a crystal grows legs. With the hero closer than the magnet's reach + `near`
  // it runs from him (till it is `far` further off) at `speed` units a second (± 15%, swaying by up to `wob` rad), slower than he walks, for as long as
  // its breath lasts (`breath` s); then it sits panting for `pant` s. With him further off it gets its breath back,
  // `mend` s of it a second
  shy: { wake: 1, near: 30, far: 14, speed: 36, breath: 2.4, pant: 2.5, mend: 0.5, wob: 0.6 },
  // «Око сумрака»: `first` s into the run and then every `every` s the dusk opens an eye on the ground round the hero, a
  // lens `r` to each side and `h` up and down. It opens for `warn` s in `beats` beats, drifting after him (`follow` a second),
  // then looks for `look` s: once `grace` s have gone by, a hero who walks or dashes is seen and struck for `dmg`
  // (+`perMin` a minute), again every `again` s as long as he moves. One who never stirred it does not find: the gaze turns
  // on the foes inside instead, `burn` × the foes' health growth and a daze of `daze` s. It shuts in `shut` s
  stare: { first: 22, every: 25, warn: 2.6, beats: 3, follow: 5, look: 1.6, grace: 0.25, again: 0.8, shut: 0.45, r: 78, h: 44, dmg: 15, perMin: 1, burn: 14, daze: 1.1 },
  // Испытание «Дырявый пояс»: every `every` s one of the hero's weapons works loose (`slip` s, it dangles at his hip), the strap
  // snaps and it flies `drop` behind him and sticks in the ground (`fall` s in the air). While it lies there it does not strike, and walkers
  // within `lure` come to gape at it from `stop` off. The hero within `reach` snatches it up: `dmg` (growing with the foes'
  // health) and a daze to all within `r`, and the rested weapon works `rate` as fast for `eager` s. Left for `wait` s
  // (`alone`, when it is his only one) it flies home by itself (`home` s)
  belt: { first: 40, every: 14, slip: 1.6, fall: 0.7, drop: 85, wait: 15, alone: 7, home: 0.6, reach: 17, lure: 45, stop: 17, gape: 0.6, r: 46, dmg: 12, kb: 170, daze: 0.9, rate: 1.3, eager: 5 },
  // Испытание «Чёт и нечет»: the whole field is a chequered board, `cell` wide and high, a sun on one tile, a moon on the next. Every
  // `every` s (from the end of the last fire; `everyLate` by `late` s) two dice tumble over the hero's head for `roll` s: an even
  // sum, and the sun tiles light up, an odd one, the moon tiles; `warn` s later (`warnLate`) they burn for `burn` s. A double: the
  // suns first, then the moons, `second` s after. Whoever stands on a burning tile is burnt, the hero once a fire (`dmg`, `perMin`
  // more a minute; not within `edge` of the tile's rim), the foes in sight (`pad` past the screen) for that share of their health
  // (`foe`, `elite`, `boss`), stand hopping for `hop` s, then run `rush` as fast for `hot` s, their heels on fire
  odd: { first: 16, every: 7, everyLate: 4.6, warn: 1.9, warnLate: 1.35, late: 600, cell: [50, 40], roll: 0.9, burn: 0.45, second: 1.15, edge: 3, dmg: 13, perMin: 0.9, foe: 0.1, elite: 0.04, boss: 0.012, hop: 0.3, rush: 1.65, hot: 4, pad: 20 },
  // Испытание «Душа нараспашку»: `first` s into the run and `every` s after each homecoming the hero's breast opens (`open` s) and his soul
  // flies out (`out` s) to the far side of a line drawn `line` from him, to the left or the right. From then on it is his
  // reflection in that line: up when he goes up, but left when he goes right. `n` sparks fell out with it: they lie on its side, `near`–`far`
  // from the line, a `step` (± `sway`) apart up the field, and only the soul can take them (`get`). Every one it lacks takes `weak`
  // off his blows, till the soul flies out again. The line keeps within `rope` of him, the sparks within `tall` above and
  // below. Plain walkers within `lure` of the soul go for it, and whoever touches it (`touch`) bites him, `bite` as hard. Once he steps up to the line
  // (`join`) the two are one again; with all the sparks home a wave of light strikes everyone within `r`: `dmg` (growing with the
  // foes' health), a push `kb` and a daze of `daze` s. Apart for longer than `cold` s he freezes: `chill` of his greatest health every `tick` s
  apart: { first: 18, every: 15, open: 1.1, out: 0.5, line: 22, n: 3, near: 15, far: 35, step: 44, sway: 10, get: 11, weak: 0.12, rope: 38, tall: 66, lure: 30, touch: 1, bite: 0.4, join: 4, r: 58, dmg: 14, kb: 190, daze: 0.9, cold: 10, chill: 0.03, tick: 1 },
  // Испытание «Горе верёвочкой»: Горе, a small grey misery girt with bast, has tied itself to him. For the `first` s it lies at the end of a `rope` long line,
  // then hauls itself in, hand over hand: `haul` s for the whole rope, `still` × as fast while he stands. At `grab` it climbs on his neck: he is `slow` slower and
  // his blows `weak` weaker. He gets rid of it by running round in a ring: `turn` rad the same way (`heavy` × as much with it on his neck). `leak` rad
  // a second are lost all the while, so a wide lazy bend won't do; `idle` s without a turn, `fade` a second; and a corner of over `sharp` rad starts it anew. Then it flies `spins` times round him in `spin` s at the rope's end, and the rope strikes everyone within
  // rope + `reach` once a time round: `dmg` (growing with the foes' health) if it was at arm's length, `low` of that if it had hardly begun to haul, or sat on
  // his neck; a push `kb`, a daze of `daze` s. After that it lies `dizzy` s before it hauls again
  grief: { first: 3, rope: 40, haul: 12, still: 2, grab: 7, slow: 0.2, weak: 0.2, turn: 4.2, heavy: 1.5, sharp: 1.8, leak: 1.2, idle: 0.35, fade: 6, spins: 2, spin: 0.9, reach: 8, low: 0.4, dmg: 24, kb: 200, daze: 0.8, dizzy: 3 },
  // Испытание «Пропасть за спиной»: the crust under the field is thin. From `first` s on his feet mark it every `step`, and once he is
  // `leave` away from a mark it cracks for `crack` s, gapes open (`gape` s), stands as a pit of radius `r` (`flat` as high) for `life` s and
  // closes in `shut` s: his own way turns into a chasm behind him. A dash leaps it. If his foot goes in he is `down` s at
  // the bottom (`dmg`, growing by `perMin`), then leaps out, `up` s in the air, to sound ground `far` away; the crust within `mend` of it
  // knits at once, and for `grace` s nothing touches him. Walkers fall in too: they lose `foe` of their health (an elite `elite` of that, `min` at
  // least, not again for `again` s), sit there `hold` s, spring out (`hop` s in the air, ×`spring` as fast) and run ×`rush` for `rushT` s. Crystals that lie where it opens
  // go down with it and come up when it closes (looked for every `sift` s)
  chasm: { first: 4, step: 8, leave: 15, crack: 0.9, gape: 0.2, life: 7, shut: 0.6, r: 10, flat: 0.72, dmg: 9, perMin: 0.5, down: 0.55, up: 0.42, far: 34, mend: 36, grace: 0.9,
    foe: 0.06, elite: 0.4, min: 4, hold: 1.1, again: 5, hop: 0.42, spring: 2.6, rush: 1.35, rushT: 3, sift: 0.25 },
  // Испытание «Цу-е-фа»: stone, scissors, paper with the whole crowd. Every foe holds up one of the three for good; at `first` s, and then `rest` s after each round, with `least` foes or more within `near` of him (else
  // `again` s later), the hero's fist swings `call` s and shows his (not the one he had last). For `play` s then: whoever his sign beats bites nobody, shuffles at `meek` of its speed, takes `left` of what his weapons deal, and is broken if he runs
  // into it (`touch` beyond both their edges): `hit` of its health, `dmg` at least (grows with theirs), thrown `kb`, dizzy `daze` s, not again for `again2` s; an elite `own` of it, a guardian `boss`. Whoever beats his
  // runs `rush` × as fast and bites `bite` × as hard. He needs `part` of those that he beats within `near`, `few` to `many` points: one for a foe, `eliteFor`, `bossFor`; a bite of one that beats him takes one away.
  // Won, a giant hand flicks the thickest of the crowd, `aim` s to aim: `reach` far, `cone` rad to either side: `flick` of the health (`flickDmg` at least), an elite `flickOwn`, a guardian `flickBoss`, thrown `flickKb`.
  // Time over, it flicks him on the forehead: `hurt` + `perMin` a minute (that `soft` of it if he was all but there), pushed off at `push`; either way the hand is gone `gone` s later
  cuf: { first: 25, rest: 8, near: 200, least: 6, again: 1.5, call: 1.35, play: 12, warn: 3, touch: 3, hit: 0.6, dmg: 16, kb: 150, daze: 0.8, again2: 1.2, own: 0.12, boss: 0.02, meek: 0.85, left: 0.35, rush: 1.25, bite: 1.5,
    part: 0.3, few: 3, many: 6, eliteFor: 2, bossFor: 3, aim: 0.5, reach: 130, cone: 0.7, flick: 0.45, flickDmg: 18, flickOwn: 0.15, flickBoss: 0.04, flickKb: 330, hurt: 14, perMin: 1, soft: 0.5, push: 190, gone: 0.6 },
  // Испытание «Займи пенёк»: musical chairs with tree stumps. At `first` s, and `rest` s after each game (nobody to play with, `again` s later), if `least` plain foes are within `call`: rounds with `N` stumps in a ring of `R` about where he stood. With him there is one more than stumps, and `more` besides; they go round `out` farther off at `pace`, and the stumps themselves go the other way at `stir`, and all turn back when half the tune is over
  // (`quick` faster each round) while a hurdy-gurdy plays for `tune` s, sour the last `sour`. Who of the plain ones is within `hall` of the middle stands in a ring `stands` [nearest, how much farther at most] and watches: no steps, no bites. Within `near` of a stump while it plays: it bucks, `early` damage and a shove of `buck` for `kick` s.
  // The music stops: each dancer makes for the nearest free stump at `dash` after `wits` [s, how much more at most], and he sits down within `sit` of one. In time: a wave of `wave` [by round]: `crush` of the health, `dmg` at least (`tough` of that for an elite, `big` for a guardian), `kb`, +`mend` [by round] health, unhurt for `safe` s; the next round `breath` s later.
  // All rounds won: `gold` for each game won in a row, `row` at most, and a paper crown for `crown` s: weapons `might` as fast. Nothing left to sit on, or `rush` s gone, or he walked off farther than `leave`: `hurt` + `perMin2` a minute, all laugh for `jeer` s, and then for `rage` [s, times] they come faster
  pnk: { first: 20, rest: 15, again: 1.5, least: 4, call: 140, form: 1.1, N: [3, 2, 1], R: [34, 27, 15], more: 1, out: 18, pace: 62, stir: 26, quick: 0.18, tune: [2.6, 5.2], sour: 0.45, hall: 150, stands: [72, 30], walk: 70, near: 20, early: 3, buck: 90, kick: 0.18, kickCd: 0.7, wits: [0.3, 0.35], dash: 105, sit: 9, rush: 2.2,
    breath: 1.1, wave: [80, 95, 125], crush: 0.12, dmg: 12, tough: 0.5, big: 0.1, kb: 230, mend: [2, 3, 5], safe: 0.8, gold: 3, row: 5, crown: 8, might: 1.3, leave: 115, hurt: 14, perMin2: 0.9, jeer: 1.4, rage: [5, 1.3], show: 1.2 },
  // Испытание «Холодно — горячо»: at `first` s, and `rest` s after each search, he counts for `hide` s and a glowing stone hides under the ground `from`..`to` from him (nowhere to hide, `again` s later); then he looks for it, for `time` s. How warm he is: 1 within `take` of it, 0 from
  // `reach` on, and farther than that it does not stay behind: it creeps after him under the ground; `band` parts cold, cool, warm, hot and burning, and a voice says so when he goes from one to another (`slack` off on the way back); a tick, every `beat` s, the first number when it is coldest. Colder than `mild` he is up to `chill` slower, and his weapons up to `stall`. From `hot` on the ground smoulders round him, `glow` wide, as wide as the second when he all but
  // stands on it: every `tick` s `singe` to everyone there (grows with theirs). He leaves footprints each `step`, the last `prints` of them, in the colour of the warmth there. A plain foe that treads within `hop` of the stone jumps with `scald` of its health gone, not again for `hopCd` s.
  // Within `take`: found. It bursts out: `crush` of the health, `dmg` at least (`tough` of that for an elite, `big` for a guardian) and `kb` to all within `blast`, the crystals within `sweep` come to him, +`mend` health, `gold` for each found in a row, `row` at most, and for `thaw` s the heat goes
  // with him, and he is `pace` as fast. Time out: he freezes: `hurt` + `perMin2` a minute, `stiff` of his pace for `numb` s, and the stone goes out, `show` s in sight
  wrm: { first: 20, rest: 17, again: 1.5, from: 110, to: 175, hide: 1.2, time: 20, take: 16, reach: 215, band: [0.3, 0.5, 0.68, 0.85], slack: 0.03, beat: [0.95, 0.16], mild: 0.5, chill: 0.2, stall: 0.3, hot: 0.68, glow: [22, 46], tick: 0.4, singe: 3.5, step: 8, prints: 60, hop: 10, scald: 0.1, hopCd: 1.5,
    crush: 0.15, dmg: 14, tough: 0.5, big: 0.1, kb: 240, blast: 80, sweep: 190, mend: 2, gold: 2, row: 5, thaw: 3.5, pace: 1.15, hurt: 12, perMin2: 0.8, stiff: 0.55, numb: 3, show: 1.2 },
  // Испытание «Кто кого перетянет»: tug of war over a puddle of mud. At `first` s, and then `rest` s after each bout, with `n` foes that have a back to bend within `far` of him and in sight (else `again` s later) and no guardian within `awe`, a puddle opens `half`
  // from the hero toward the thickest of them, a rope falls over it, and `n` + `perMin` a minute of them, `most` at most, take its other end, `gap` apart, in `call` s. From then on his weapons deal those `guard` of a blow and fell none, the rest of the crowd
  // looks on, walking at `meek` of its pace (a guardian halfway to that), and his weapons pick others and he can go no further from the puddle than his end of the rope is long; they shift round after him, `turn` rad a second. Over and over they catch their breath `breath` s, draw it in for `cue` s and heave for `heave` s.
  // While they do not heave he hauls, running away from the puddle: `pull` of his pace; a slack rope they take in at `reel`, all but `ease`. A heave drags him `heft` + `per` for each of them, `grow` more each time, `brace` less if he holds
  // against it. But if the rope hangs `loose` slack (at most `near` of the way he has left to the mud) as they heave (or within `late` s of it), they sit down for `sit` s, and he hauls `free` × as well. Whoever is at the edge of the puddle (`pool` its radius, `edge` more) loses.
  // They: one after another, `lag` s apart, they slide in, in `slip` s: `crush` of the health (`dmg` at least, grows with theirs), dizzy `daze` s when it is over, `lie` s later; the wave throws the others within `wave` back at `kb`, for `spray` of
  // their health, and washes the crystals within `sweep` to him. He: `hurt` + `perMin2` a minute, `mud` of his pace for `mudT` s, and they laugh for `laugh` s. A rope `snap` too short is torn; when a guardian comes within `scare` they drop it
  knt: { first: 25, rest: 14, awe: 190, scare: 80, again: 1.5, far: 150, n: 4, perMin: 0.25, most: 7, half: 36, gap: 10, call: 1.2, guard: 0.2, meek: 0.4, turn: 1, breath: 1.15, cue: 0.55, heave: 0.45, pull: 0.04, reel: 16, ease: 3, heft: 5.5, per: 0.8, grow: 0.07,
    brace: 0.25, loose: 6, near: 0.5, late: 0.18, sit: 1.5, free: 1.7, pool: 13, edge: 2, lag: 0.1, slip: 0.35, crush: 0.45, dmg: 18, daze: 1.6, lie: 0.7, wave: 62, kb: 240, spray: 0.12, sweep: 190, hurt: 20, perMin2: 1.2, mud: 0.6, mudT: 2, laugh: 1.2, snap: 40 },
  // Испытание «Живая изгородь»: a maze of hedges. At `first` s, and then `every` s after the last one fell, `cols` × `rows` cells of `cell` units spring up round the hero, he in the middle one
  // (something solid stands in the way: `again` s later). The outer hedge is up `out` s later, the inner ones `grown` s; each is `w` to either side of its line. A way leads from every cell to every
  // other, and `loops` hedges fewer than that would need; `gates` openings in the outer one, each `path` cells off at least by the shortest way, `apart` units from one another. Foes on foot go round and through by the ways too (inside at `slow` of their speed: twigs catch at them), flyers
  // pass over, an elite or a guardian breaks through whatever it touches. He has `stay` s to get out (`warn` s before the end it stirs). Out in time, the openings shut behind him: `snap` s later the thorns
  // take `prick` of its health from each foe inside (`dmg` at least, grows with theirs), `own` from an elite, `boss` from a guardian, and hold them for `hold` s; then it withers for `wilt` s.
  // Not out in time, it closes on him: a wound of `hurt` + `perMin` a minute, and it withers
  hedge: { first: 25, every: 16, again: 1.5, cols: 5, rows: 7, cell: 34, w: 4, out: 0.2, grown: 0.9, loops: 5, gates: 3, path: 4, apart: 80, stay: 13, warn: 4, slow: 0.8, hurt: 22, perMin: 1,
    snap: 0.3, prick: 0.45, dmg: 16, own: 0.2, boss: 0.05, hold: 2.2, wilt: 0.8 },
  // Испытание «Чехарда»: leapfrog. At `first` s, and then `every` s after the last row broke up, foes on foot who stand between `near` and `far` of the hero (`n` of them,
  // `perMin` more a minute, `most` at most, all within `gather` of one of them) run into a row that points at him: `line` s, backs `gap` apart, its front no nearer
  // than `room`; not enough of them: `again` s later. `set` s they stand bent double, then every `beat` s the last leaps over all the others (`air` s) and bends down
  // `gap` ahead of the front. They set off, and with each leap turn by `turn` radians at most, toward the spot where they would meet him if he went on as he goes (`lead` s ahead at most); once the front
  // is within `lock` of him they have too much way on them to turn: straight on from there. Whoever comes down within `reach` of him wounds him by `hurt` + `perMin2`
  // a minute, and they stop to laugh for `laugh` s. If the front has gone by him then, they look round at him, miss the next back and come down
  // one on another (`fall` s, each `lag` s after the one before): each loses `crush` of its health (`dmg` at least, grows with theirs), and the heap lies there `lie` s.
  // After `leaps` leaps, or if he is farther than `lose`, they are out of breath (`pant` s). In the row their backs are hard: his weapons do `guard` of their damage, but `soft` of it to those in the heap
  vault: { first: 25, every: 12, again: 1.5, n: 5, perMin: 0.35, most: 9, near: 45, far: 145, gather: 90, room: 58, gap: 15, line: 0.9, set: 0.35, beat: 0.17, air: 0.5, turn: 0.35, lead: 2.5, lock: 42, reach: 16,
    hurt: 20, perMin2: 1, laugh: 0.9, lose: 230, leaps: 34, fall: 0.42, lag: 0.05, crush: 0.35, dmg: 14, lie: 2.4, pant: 1, guard: 0.35, soft: 1.4 },
  // Испытание «Горячая картошка»: a children's game played for real. At `first` s, and then `every` s after the last one is gone, a baked
  // potato comes flying out of the dark (from `from` away, `fall` s in the air) into the hero's hands. It bursts `fuse` s later, whoever has it.
  // While he juggles it his weapons are `weak` the weaker; after `young` s the first plain foe within `touch` of him gets it (`toss` s
  // in the air). That one shakes its hands (`shake` s), loses `sear` of its health (`low` at least) and comes running ×`rush` to give it back: every `hold` s,
  // if he is within `lob` and he gave it `safe` s ago or more, it throws it where he will be in `lead` s (`air` s in the air): he catches it if he is within `grab` of
  // that spot, else it lies there; if he is farther off it goes on to a foe within `reach` who stands `near2` closer to him. The one who has it falls: it hops to the nearest foe within `reach`, or lies there till one treads on it (`pick`).
  // Back in his hands it leaves him `min` s at least. The last `late` s it ticks. It bursts over `r`: foes lose `blast` of their health (`dmg`
  // at least, grows with theirs) and reel `dizzy` s; the hero is wounded by `hurt` + `perMin` if it was in his hands, by `part` of that if he stood within `close`.
  // If a foe had it, `bits` pieces fly out: each mends `heal`, they lie `life` s, picked up within `eat`
  spud: { first: 30, every: 15, from: 130, fall: 1.1, fuse: 8, weak: 0.4, young: 0.4, touch: 14, toss: 0.3, shake: 0.45, sear: 0.08, low: 3, rush: 1.5, lob: 62, air: 0.6, lead: 0.3, grab: 11, safe: 1.2, hold: 0.7, reach: 62, near2: 8, pick: 12,
    min: 1.8, late: 2.5, r: 48, blast: 0.6, dmg: 22, kb: 130, dizzy: 0.8, hurt: 18, perMin: 0.8, part: 0.5, close: 32, bits: 3, heal: 5, life: 8, eat: 13 },
  // Испытание «Спящий великан»: the field is the back of a sleeping giant. Every `every` s (from the end of the last time) he
  // stirs: `warn` s of groaning while arrows show which way the ground will lean, a gully sagging under the hero's feet and following
  // him till `set` s before the end. Then for `lean` s the ground slopes that way (`ramp` s to tip and to come back). Plain walkers
  // up the slope from him (up to `big` across) lose their feet and roll down it at `roll` (each its own way within `spread`,
  // `gather`: how soon it picks up speed, `trip`: the last to fall falls that much later), drawn into the gully (`half` its
  // half-width) at `draw` × how far they are from it a second, `drawMax` at most, and fetch up in a heap by him, `past` beyond him
  // at most; those below climb on. Blows on a rolling foe only `glance`. One that rolls into the hero bites `bite` as hard and
  // knocks him off his feet: he rolls along for `tumble` s at `knock`, safe for `grace` s. Crystals roll at `gem`, loose finds at
  // `loot` (as far as `edge` short of the screen's rim), the hero slides at `hero`, elites and big foes at `heavy`; guardians stand
  // fast. Then the giant settles with a thump: the rollers lie dazed for `daze` s, then get up angry, run `mad` as fast and bite
  // `madBite` as hard for `madT` s; `doze` s later all is still
  giant: { first: 24, every: 12, warn: 2.4, set: 0.9, lean: 4.2, ramp: 0.5, roll: 82, spread: 0.3, gather: 4, trip: 0.5, big: 9, half: 14, draw: 1.6, drawMax: 55, bite: 2, glance: 0.4, tumble: 0.55, knock: 85, grace: 0.9, gem: 46, loot: 30, hero: 15, heavy: 12, edge: 14, past: 40, daze: 0.7, mad: 1.6, madBite: 1.9, madT: 8, doze: 2 },
  // Пепельная пустошь: Огненный дождь. Every `every` s for `dur` s burning stones fall: each marks its spot `fall` s ahead,
  // `aim` of them where the hero is heading (`lead` s ahead), the rest scattered within `spread`; the blow hurts the hero
  // (`hurt`) and every enemy (`foe`) inside `r`, and leaves a smouldering patch
  // Пепельная пустошь: Разлом. Every `every` s (from `first`, between the fire rains) the ground cracks open in a jagged
  // line across the whole screen, `near` from the hero (side and slant by the run's bog hash, no rng). For `warn` s the
  // crack runs along its course (`grow` s end to end) and glows; then lava wells up in it for `open` s and it cools in
  // `cool`. As it opens the hero within `w` of it is burnt (`hurt`); standing in the open seam burns him `tick` (with
  // the usual pause after a wound). Every `every2` s foes in it take `dmg` + `perMin` a minute and catch fire (elites
  // and guardians a share `elite` / `boss` of it). A dash goes over it
  rift: { first: 285, every: 150, warn: 2.2, grow: 1.1, open: 6, cool: 1.5, near: [18, 34], segs: 12, jag: 6, w: 6, hurt: 14, tick: 6,
          every2: 0.5, dmg: 16, perMin: 3, elite: 0.5, boss: 0.2, burn: 1.6 },
  meteor: { first: 210, every: 150, dur: 12, rate: 1.4, fall: 1.1, r: 13, hurt: 14, foe: 45, aim: 0.45, lead: 0.9, spread: 85, near: 45,
            ember: { r: 8, life: 2.5, dmg: 3 } },
  // Хрустальные копи: Обвал. Every `every` s (from `first`) the roof cracks over the hero: an oval `r` across marks where it
  // comes down `warn` s later, centred where the hero is heading (`lead` s of running) give or take `off`. The rock hurts
  // the hero (`hurt`) and every foe (`foe`) caught under it, then lies as a heap (`mound`: r, life) that walkers have to go
  // round and fliers and spirits pass over; `squash` flattens circles into the ovals of the floor
  cavein: { first: 120, every: 75, warn: 1.7, r: 40, hurt: 22, foe: 90, lead: 0.5, off: 14, squash: 0.7, near: 70, mound: { r: 15, life: 30 } },
  // Гремучий газ (maps with `gas`): from `first`, every `every` s, `n` clouds seep up `dist` from the hero (at least `gap`
  // apart), each an oval of `r` (`squash` deep) that swells over `rise`, drifts at `drift` and thins away over the last
  // `fade` of its `life`. A blow on a foe standing in a cloud lights it: the flame runs through it for `fuse` s, then it
  // bursts: foes within `reach`·r take `foe` (times might) and are thrown out at `kb`; the hero, if still in it and not
  // dashing, `hurt`. A burst lights the clouds it touches, after `chain` s. `near`: closer than this the blast is loud;
  // a burst felling `banner` or more says so
  gas: { first: 200, every: 95, n: 3, dist: [48, 92], gap: 46, r: 24, squash: 0.7, rise: 1.5, life: 30, fade: 2.5, drift: 3,
         fuse: 0.6, chain: 0.18, reach: 1.15, foe: 70, kb: 90, hurt: 14, near: 80, banner: 5 },
  // Самоцветная жила (maps with `vein`): from `first`, every `every` s, a crystal vein pushes up out of the floor `dist` from
  // the hero (placed by a hash of the run's seed, clear of fallen rock): a solid outcrop `r` across (`squash` deep) that rises
  // over `rise` s, stands `life` s and sinks back over `sink`. It holds `n` crystals: every blow of a weapon on it (it lies in
  // the grid beside the lanterns, one blow every `rest` s) or every `dig` s of the hero standing against it (within `reach` of
  // its edge, not dashing) knocks one out: a crystal of `xp` of the level's need lands `fling` from it. The last one is its
  // heart, worth `heart` crystals. What is left when it sinks is lost
  vein: { first: 150, every: 100, dist: [42, 72], r: 9, squash: 0.7, rise: 0.8, life: 32, sink: 1.2, n: 18, rest: 0.12, dig: 0.4, reach: 4,
          xp: 0.035, heart: 4, fling: [9, 18] },
  // Старая штольня (maps with `shaft`): from `first`, every `every` s, two old shaft mouths break open in the floor: one
  // `near` from the hero, the other `far` beyond it, away from the crowd round him (placed by a hash of the run's seed).
  // A hero whose feet come within `r` of a mouth (`squash` deep) drops in and runs underground to the other at `speed`,
  // out of reach of every blow, and climbs out `step` beyond it; the crowd stays where it was. Out of the far mouth bursts
  // rock: every foe within `burst` takes dmg + perMin a minute (an elite × elite, a guardian × boss and not thrown) and is
  // thrown by `kb`. A mouth takes him again `again` s after he climbed out; after `trips` runs or `life` s (opening over
  // `rise` s) the shafts fall in over `fall` s. A run that never steps in plays as before. Mines 48 (C234): no shafts
  // 20 / 20 wins (--seed0 48), shafts with the plain bot 21, --shaft bot 20 / 17: neutral for the bot, an escape for a player
  shaft: { first: 175, every: 105, near: [34, 46], far: [120, 140], turn: 0.6, r: 8, squash: 0.6, rise: 0.6, life: 30, fall: 1,
           trips: 4, speed: 320, step: 12, again: 0.8, burst: 26, dmg: 30, perMin: 4, elite: 0.5, boss: 0.15, kb: 140, crowd: 110 },
  // Хрустальный орган (maps with `organ`): from `first`, every `every` s, five crystal pipes `r` thick grow out of the floor
  // `up` above the hero, `lane` apart, the deepest on the left. They rise over `rise` s, call their strings one by one over
  // `count` s and play a tune of `n` notes (each later organ `more` longer, `most` at most), one every `beat` s (`quick` less
  // with every organ, `least` at least). A note runs down the string of its pipe from `mouth` at `speed` till `len`; the
  // hero whose feet come within `grab` of its string and `reach` of it along the string catches it: it rings out round him,
  // a wave `ring` wide (`grow` more for every note in a row before it, `wide` at most) that strikes the foes in it for `dmg`
  // + `per` a note in a row + `perMin` a minute (a guardian × `boss`, not thrown) and throws them off by `kb`, and falls as a
  // crystal of `xp` of the level's need. The last note is golden: its wave is `gold` wide and × `loud`. While he misses none,
  // foes within `hear` of him listen: `lull` slower for every note in a row, `lullMost` at most. A tune of which he caught
  // `need` leaves a chest (`show` s on its way up out of the floor); one without a miss sings out in all its pipes: a wave
  // `full` wide for `fullDmg` (and `fullMin` a minute). Then (`coda` s) the pipes crumble over `fall` s; so they do if he goes
  // `far` away. While they stand or wait for room, the map's other events wait. Placed and tuned by a hash of the run's seed
  organ: { first: 100, every: 150, up: 72, lane: 22, r: 6, squash: 0.7, rise: 1, count: 1.5, n: 10, more: 2, most: 16, beat: 0.85, quick: 0.05, least: 0.65,
           mouth: 9, speed: 62, len: 158, grab: 10.5, reach: 9, ring: 30, grow: 2.5, wide: 54, dmg: 9, per: 1.2, perMin: 1.6, boss: 0.3, kb: 120, xp: 0.03,
           gold: 76, loud: 2, hear: 120, lull: 0.06, lullMost: 0.42, need: 0.8, show: 0.9, full: 130, fullDmg: 40, fullMin: 5, coda: 1.7, fall: 0.9, far: 190 },
  // Горячий источник (maps with `hotspring`): every `every` s (from `first`) a hot spring breaks out of the snow `dist` from
  // the hero's feet (placed by a hash of the run's seed). It opens over `open` s and steams for `life` s, the last `fade`
  // of them icing over. The hero standing in it (within `r`, the ellipse squashed by `squash`) warms up fast: `heal`
  // health a second until the spring has given `pool` (then it ices over), and frozen hands (Ледяная ворожея) thaw
  // `thaw` times faster. Foes wading in are slowed (`slow` s, refreshed while in the water); ice-born ones (`frost`) melt
  // instead: `melt` damage every `tick` s. `near`: closer than this it is loud
  hotspring: { first: 190, every: 150, dist: [45, 85], r: 15, squash: 0.62, open: 1.4, life: 26, fade: 4, heal: 8, pool: 45, thaw: 3,
               slow: 0.6, frost: ['frostling', 'wisp'], melt: 9, tick: 0.5, near: 120 },
  // Гейзеры (maps with `geyser`): every `every` s (from `first`) `n` vents crack open round the hero (`dist` from his feet,
  // at least `gap` apart; placed by a hash of the run's seed) over `open` s and live `life` s. They blow in turn, each every
  // `cycle` s: it bubbles `tell` s, then a column of steam stands `blow` s. A foe on the vent (within `r`) is scalded (`foe`
  // times might; elites `elite` and guardians `boss` of their health) and flung out at `kb`, up in the air for `toss` s. The
  // hero on it is thrown `fly` over the crowd in `air` s (the way he walks, or straight out from the vent), untouchable
  // meanwhile; landing, he knocks the foes within `land` back (`landKb`, `landDmg`). `near`: closer than this it is loud
  geyser: { first: 165, every: 150, n: 3, dist: [40, 78], gap: 44, r: 11, squash: 0.7, open: 1.2, life: 26, cycle: 6, tell: 1.2, blow: 0.6,
            foe: 60, elite: 0.12, boss: 0.03, kb: 150, toss: 0.55, fly: 100, air: 0.6, land: 30, landKb: 130, landDmg: 20, near: 90 },
  // Поющие пески: Воронка. Every `every` s (from `first`) the sand starts to sing near the hero, and `warn` s later a funnel
  // opens there (`dist` from the hero's feet, towards where he is heading) for `dur` s, gathering strength over `ramp` s
  // and losing it over the last `fade` s. Within `r` it drags walkers to its middle: the hero at up to `pull`, foes at up
  // to `foe` (`edge` of that at the rim, all of it at the middle). In the middle (`core`) it swallows common foes whole,
  // bites elites (`bite` every `tick` s) and burns the hero (`hurt`). Guardians, fliers and spirits it leaves alone.
  // Ведьмин круг (maps with `fairy`): every `every` s (from `first`) a ring of `n` pale mushrooms grows `dist` from the
  // hero (ahead of him if he walks) and stays `life` s. Standing in it (radius `r`, flattened `flat` like the ground)
  // for `need` s in all, not necessarily at once, lights its mushrooms one by one and wakes it: spores throw every foe
  // within `burst` back (`kb`) and sting it for `dmg`, the hero mends `heal`, and a chest is left in its middle.
  // A ring nobody stood in withers away over `wither` s. Not in the Dusk Lord's finale
  fairy: { first: 300, every: 150, dist: [70, 100], r: 24, flat: 0.62, n: 12, life: 16, need: 4, burst: 80, kb: 140, dmg: 30, heal: 15, wither: 1.2 },
  // Сухая гроза (maps with `thunder`): every `every` s (from `first`) a dry thunderstorm passes over: `strikes` bolts, `gap` s
  // apart, each `dist` from the hero (where, by a hash of the run's seed: no rng). For `warn` s a dark spot and a flicker
  // mark it; then the bolt strikes (`boltDmg` to foes within `boltR`) and sets the grass alight. The fire runs over the
  // ground in square cells `cell` across: a burning cell lights its eight neighbours `spread` s later (the corner ones
  // × 1.41, each × 0.7–1.3 by a hash, so the patch grows round with a ragged edge), burns `burn` s and leaves black ash
  // that will not burn again. Cells past `R` (× 0.85–1.15) from their bolt never catch, nor the damp ones (`damp` of
  // them). The hero in flames longer than `grace` s is burnt `hurt` every `tick` s; a dash goes over it. Every `every2` s
  // walkers in flames take `dmg` + `perMin` a minute and catch fire for `burnFoe` s (elites and guardians a share
  // `elite` / `boss`); fliers pass over. The ash fades over `scar` s
  thunder: { first: 190, every: 150, strikes: 3, gap: 3.5, dist: [50, 80], warn: 1.2, boltR: 16, boltDmg: 40, cell: 14, spread: 0.6,
             burn: 1.8, R: [55, 80], damp: 0.1, grace: 0.3, hurt: 6, tick: 0.7, every2: 0.5, dmg: 14, perMin: 3, elite: 0.5, boss: 0.2,
             burnFoe: 1.6, scar: 18 },
  // Болотные огни (maps with `wisps`): every `every` s (from `first`) a pale light kindles `dist` from the hero (ahead of
  // him if he walks), floating `hover` over the ground. Reaching it (within `r` of its foot) catches it: a coin of
  // `gold` + `goldStep` per light already caught falls, and it flits `fly` s on to the next spot, `dist` further along
  // its course (of `tries` spots it picks one in the mire if any: the lights lead into the bog). A light nobody
  // reaches in `wait` s goes out (`fade`). Catching the `n`-th sets the gas along the whole path alight: a flame runs
  // back from the last light to the first at `speed`, burning every foe within `w` of it once (`dmg` + `perMin` a minute,
  // less to elites and guardians) and setting it on fire (`burn` s); a chest is left at the last light. Not in the finale
  wisps: { first: 310, every: 150, n: 6, dist: [55, 80], tries: 6, turn: 1.1, hover: 11, r: 11, fly: 0.4, wait: 7, blink: 2, fade: 0.8,
           gold: 2, goldStep: 1, flare: { w: 12, speed: 220, dmg: 30, perMin: 6, burn: 2, elite: 0.5, boss: 0.25, glow: 1.4 } },
  // Болотный морок (maps with `murk`): every `every` s (from `first`) a white murk rolls over the bog: it thickens over
  // `ramp` s, lies `dur` s and thins over `fade` s. While it lies, a foe farther than the sight from the hero (`sight` in
  // the full murk, wider while it comes and goes) loses him: it walks (at `wander` of its pace) to where it last saw him,
  // sniffs about there `roam` s, then guesses again (where he is now, ± `guess` each way). Within sight it finds him
  // again. Elites, guardians, the Lord and a foe in the middle of its act never lose him. Not in the finale
  murk: { first: 200, every: 150, ramp: 3, dur: 16, fade: 3, sight: 55, wander: 0.6, roam: 2, guess: 40 },
  funnel: { first: 150, every: 100, warn: 1.6, dur: 8, ramp: 0.6, fade: 0.8, r: 52, core: 10, pull: 28, foe: 60, edge: 0.3,
            dist: [26, 38], bite: 40, tick: 0.3, hurt: 6 },
  // Жернов (maps with `mill`): every `every` s (from `first`) an old millstone breaks off its axle and comes to rest on
  // its edge `dist` from the hero (ahead of him if he walks). It is solid: walkers go round it, the hero stands against it,
  // and when he walks into it he pushes it off at `kick` (× `dash` when he dashes into it) the way from him to it. It rolls
  // on, slowing (`drag` a second) until under `min` it stops. While faster than `crush`, every walker it runs into is
  // crushed (an elite loses `elite` of its health and slows it to `eslow`, a guardian loses `boss` and stops it dead), each
  // plain one it crushes slowing it by `slow`; bats and spirits fly over it. After `life` s it cracks apart (cracks show
  // for the last `crack` s); left `far` behind, it is lost. Placed by a hash of the run's seed, not s.rng. Not in the finale
  mill: { first: 330, every: 180, dist: [42, 60], r: 9, kick: 135, dash: 1.5, drag: 1.4, min: 10, crush: 40, slow: 0.95,
          elite: 0.3, eslow: 0.4, boss: 0.06, kb: 170, life: 30, crack: 6, far: 300 },
  aimNear: 0.5,   // Цель забега: a run that came this near to an achievement offers it as the next goal
  // Шлем латника (foes with `plates`): an empty suit of plate, felled, falls apart, and `chance` of the time its helmet rolls
  // aside (`roll`) with the ember in its slit still alive; no more than `max` lie at once. The plates creep to it, and
  // `gather` s later the knight stands again with `back` of his health, once. Run into the helmet (from `wait` s on) and it
  // is kicked off the hero's way at `speed` (× `dash` in a dash), drawn to the nearest walker within `aim` whose bearing is
  // within `cone` (cosine) of it: that knight never stands again and leaves `xp` of his crystal more. It flies on slowing
  // (`drag` a second) till under `min`, and strikes every walker within `wide` of its way for `dmg` of the knight's own full health
  // (thrown `kb`), keeping `keep` of its pace after each (`stop` after a guardian); another helmet lying in its way is sent
  // on too (`pass` of the pace). Then it lies dark for `fade` s. Left `far` behind, nobody comes for it
  helm: { chance: 0.5, max: 5, roll: 46, settle: 3, gather: 4.5, back: 0.5, rise: 0.9, wait: 0.35, r: 5, wide: 8, speed: 240, dash: 1.35, aim: 110, cone: 0.82,
          xp: 0.5, drag: 1.4, min: 36, dmg: 0.6, kb: 120, keep: 0.93, stop: 0.2, pass: 0.9, fade: 1.2, far: 260 },
  // Маятник (maps with `pendulum`): every `every` s (from `first`) a great rusty blade on a chain drops from the ruins'
  // high arch and swings along a line across the hero's way: its middle `dist` ahead of him (anywhere if he stands), the
  // line square to his way (± `turn`), `amp` to each side. It comes down over `warn` s (harmless, its shadow and swing line
  // showing), then swings, a full swing there and back every `period` s, for `life` s, and rises away over `rise` s. While
  // it moves faster than `fast` of its top speed, the blade (radius `r` on the ground) cuts every foe it meets once a pass:
  // a plain one is slain, an elite loses `elite` of its health, a guardian `boss`; all thrown `kb` along the swing. The
  // hero it meets takes `hurt`, once a pass (a dash goes through). Left `far` behind, it is gone. Placed by a hash of the
  // run's seed (no s.rng). Not in the finale
  pendulum: { first: 240, every: 170, dist: [28, 40], turn: 0.35, amp: 50, period: 2.6, warn: 2, life: 22, rise: 1, fast: 0.3, r: 7,
              elite: 0.25, boss: 0.05, kb: 150, hurt: 14, far: 300 },
  // Ворота заставы (maps with `gate`): every `every` s (from `first`) a stretch of the fortress wall, `half` to each side of
  // its gateway (`open` to each side), `deep` through from its middle, comes up over `rise` s `dist` above or below the hero
  // (ahead of him if he walks that way, else on the side with fewer foes), up to `side` off to a side. It is solid: walkers
  // whose way to the hero lies through it turn, from `steer` off, for the gateway or round the nearer end; shots of foes
  // break on it, the hero's own weapons strike over it. Once he has run through the gateway and is `clear` past its middle,
  // the dead garrison is after him: `squad` skeletons (and `perMin` more a minute, `most` at most) climb out of the ground in
  // `climb` s where he came from, `from` off the wall, `abreast` in a row, rows `gap` apart, and for `chase` s run for the
  // gateway at `run` times their pace, shields up: a weapon's blow does `guard` of itself to them. The portcullis shudders and drops (over `drop` s) as soon as `full` foes are under it (twice as
  // many in the first `wait` s: the garrison is still on its way), or any at all after `late` s, or empty after `hold` s: the plain ones within `reach` of it are crushed, elites lose `elite` of their health, and whoever is within `boom` lies dazed `daze` s.
  // It stays down `shut` s (those near it press against the bars rather than go round: `bars` is how much longer a way round
  // they put up with), rises in `lift` s, and can be dropped again. `need` foes crushed, a chest comes off the tower (`show`
  // s in the air). After `life` s, or when a guardian walks into it, the wall crumbles over `fall` s: its stones strike the
  // walkers within `near` of it for `stone` (× their health growth), dazed for `stun` s. Placed by a hash of the run's seed
  // (no s.rng). Not in the finale
  gate: { first: 130, every: 165, dist: [54, 64], side: 16, rise: 1.3, half: 58, open: 15, deep: 5, steer: 130, bars: 45, clear: 9, squad: 7, perMin: 0.4, most: 12, climb: 0.5, from: 56, abreast: 3, gap: 10, run: 2.2, chase: 3.2, guard: 0.12, full: 5, wait: 1.3, late: 2.6, hold: 5, drop: 0.16,
          reach: 14, elite: 0.3, boom: 34, kb: 60, daze: 0.9, shut: 2.4, lift: 0.8, need: 10, show: 0.9, life: 30, fall: 0.9, near: 14, stone: 14, stun: 1.2, far: 260 },
  // Песчаная ладья (maps with `sail`): every `every` s (from `first`) the wind beaches a sand yacht `dist` from the hero; it
  // waits `wait` s. A hero whose feet come within `board` of it steps aboard, and for `ride` s it carries him at `speed`
  // (filling its sail over `hoist` s): it keeps its course and turns toward the stick at `turn` rad/s; it cannot stop and
  // the dash waits. Its bow rams every foe within `reach` of a point `front` ahead: dmg + perMin a minute (an elite × elite,
  // a guardian × boss and not thrown), thrown aside by `kb`, struck again no sooner than `again` s. Then the sail tears
  // and it falls to planks. Placed by a hash of the run's seed, not s.rng: a run that never boards one plays as before
  sail: { first: 210, every: 150, dist: [55, 75], wait: 25, board: 9, ride: 12, hoist: 0.5, speed: 112, turn: 2.6,
          front: 8, reach: 13, dmg: 30, perMin: 6, elite: 0.6, boss: 0.3, kb: 150, again: 0.6, spray: 0.06, fade: 1.2 },
  // Поющие пески: Призрачный караван. From `first` s, every `every` s, a ghost caravan of `n` camels, `gap` apart, walks
  // across the field at `speed` (the hero walks 58) on a level lane `side` [min, max] above or below the hero's feet,
  // from `out` past one edge of the view to `out` past the other. The ghosts let the hero through, but not the crowd:
  // walkers bump into a camel (an ellipse `r` × `r`·`squash` round its feet) and must go round, so the caravan screens
  // whoever walks beside it (fliers, ghosts, dust and guardians pass). Each camel carries `packs` bundles: the hero walking
  // into it (within `reach` of the ellipse) knocks one off every `brush` s; weapons pass through the ghosts. A bundle
  // spills, by `loot` weight, a gem worth `gem` of a level, a coin of `coin`
  // [min, max] gold or a potion, `fling` [min, max] past the ellipse. Past the far edge the camels fade over `fade` s
  // with what they still carry. While one is in view the lead camel's bell rings every `bell` s. Placed and its loot
  // drawn by a hash of the run's seed, not s.rng
  caravan: { first: 270, every: 150, n: 4, gap: 30, speed: 15, side: [30, 46], out: 30, r: 11, squash: 0.55, packs: 5,
             brush: 0.45, reach: 3, fling: [8, 16], loot: [['gem', 70], ['coin', 27], ['potion', 3]], gem: 0.045,
             coin: [1, 3], fade: 1.2, bell: 1.6 },
  // Закатная нива: Обережная борозда. Every `every` s (from `first`) a ghost plough (a соха) stands in the rye `dist`
  // [min, max] from the hero (ahead of him if he walks) and waits `wait` s. A hero whose feet come within `take` of it takes
  // its handles: for `dur` s he walks `slow` as fast, dragging it `back` behind him, and its share cuts a furrow (a point
  // each `step` the share goes). Where the share crosses the furrow it cut before, the ring it closes (at least `area` square
  // units inside) flares and burns out of the furrow: every foe whose feet stand inside (not one still under the ground)
  // takes `dmg` + `perMin` a minute (an elite × `elite`, a guardian × `boss`), at most `sparks` of them with a spark; the
  // furrow ploughs on from the crossing. Then the plough falls to dust and the furrow fades over `fade` s. Placed by a
  // hash of the run's seed, not s.rng: a run that never takes one plays as before. Not in the finale
  plough: { first: 200, every: 150, dist: [50, 70], wait: 20, take: 9, dur: 12, slow: 0.9, back: 9, step: 4, area: 900,
            dmg: 50, perMin: 10, elite: 0.5, boss: 0.25, sparks: 24, fade: 1.5 },
  // Закатная нива: Долгая тень. Every `every` s (from `first`) the sun sinks to the rim of the field for `dur` s, low in
  // the west: the hero's shadow stretches away east across the rye (bearing ± `bear` rad by a hash of the run's seed,
  // turning `turn` rad a second), from `len[0]` long to `len[1]` as the sun goes down, `w[0]` wide at his feet to `w[1]`
  // at its head. It comes up over `grow` s and fades over `fade` s. A walker whose feet touch it is held fast while it
  // stands there and `hold` s after (it still bites and casts); a guardian only wades (slowed). Fliers and spirits have
  // no feet on the ground. Not in the finale
  longshade: { first: 275, every: 150, dur: 16, grow: 2, fade: 1.5, len: [60, 110], w: [8, 13], bear: 0.45, turn: 0.03, hold: 0.5, gap: 0.3 },
  // Закатная нива: Скирда. Every `every` s (from `first`) a hay rick stands up out of the rye `dist` from the hero (ahead of
  // him if he walks), `r` round at its foot (an ellipse `squash` as deep as wide), over `rise` s. Walkers wading through its
  // loose hay go at `slow` of their pace (not guardians, fliers or spirits). It lies in the grid beside the lanterns: the
  // `hits`-th blow of the hero's weapons (one counts every `rest` s) sets it alight, and so does a burning foe wading in.
  // It burns `burn` s: every `tick` s each foe within `R` of it (the same ellipse) catches fire for `catch` s, `fire` a
  // tick (× the foes' health growth; Снопники burn double as ever), and every `ember` s a burning tuft flies `fly` s to a
  // foe within `emberR` not yet alight and sets alight all within `land` of where it falls. Then it falls in and smokes
  // away over `fade` s. Not lit in `life` s, the wind takes it. Placed by a hash of the run's seed. Not in the finale
  rick: { first: 155, every: 150, dist: [44, 64], r: 13, squash: 0.62, rise: 0.5, slow: 0.4, life: 40, hits: 2, rest: 0.2, burn: 8, R: 26,
          tick: 0.5, catch: 3, fire: 6, ember: 0.5, emberR: 80, fly: 0.45, land: 9, fade: 1.6 },
  // Закатная нива: Самовар. Every `every` s (from `first`) the mowers' samovar stands in the rye `dist` from the hero (ahead
  // of him if he walks), over `rise` s, with `cones` pine cones spilled round it, `ring` off. A cone within `take` of the
  // hero's feet flies by itself (`fly` s) into its pipe. All of them in, it whistles `whistle` s and boils for `boil` s:
  // `jets` jets of steam, `len` long and up to `w` to each side of their line, go round it, `spin` rad a second. Every
  // `tick` s a foe in a jet is scalded for `dmg` (× the foes' health growth; elites take `elite` of it, guardians `boss`)
  // and pushed away (`kb`), and a foe's shot that flies into one is blown away. Then the tea is ready for `tea` s: the hero within `cup` drinks it, mends `heal` and goes
  // `speed` × as fast for `brisk` s. Not boiled in `life` s, it goes cold and fades over `fade` s. Placed by a hash of the
  // run's seed. Not in the finale
  samovar: { first: 110, every: 150, dist: [34, 48], squash: 0.75, rise: 0.6, life: 45, cones: 5, ring: [24, 46], take: 10, fly: 0.5, whistle: 0.9,
             boil: 8, jets: 4, len: 76, w: 9, spin: 1.1, tick: 0.25, dmg: 10, elite: 0.6, boss: 0.2, kb: 90, tea: 12, cup: 15, heal: 35, brisk: 8, speed: 1.2, fade: 1 },
  // Закатная нива: Подкидная доска. Every `every` s (from `first`) a plank laid over a log drops into the rye `dist` up or down
  // the field from the hero, up to `aside` to a side: `half` from the log to either end, its far end down, the near one `up`
  // in the air. Common walkers (casters too) within `call` of the low end come and sit on it (from `sit` away; `seats` of them two abreast,
  // `pitch` apart along it and `row` across), and bite nobody; blows of the hero's weapons are worth `guard` on them. One who
  // has sat `bored` s gets off and won't come back for `shy` s. The hero's feet within `step` of the high end slam it down
  // (`dash` × as hard in a dash; an elite or a guardian treading there does it too, `heavy` ×): all who sit fly off over
  // their end for `air` s and come down `far` beyond it, spread `wide`: the fall costs one `foe` of its health, and
  // whoever is within `land` of the spot `under`, `elite` or `boss`; they lie dazed `daze` s. The hero's own stamp throws common foes and elites within `thump` of his end back (`push`), stuns them
  // for `stun` s and keeps him safe for `safe` s. The ends change places, and
  // after `still` s the plank is ready again. `need` thrown: the log splits and a chest comes up out of it (`show` s); after
  // `life` s it falls apart by itself. Not in the finale
  seesaw: { first: 65, every: 150, dist: [42, 58], aside: 22, half: 29, up: 15, rise: 0.7, life: 38, call: 75, sit: 8, seats: 8, pitch: 6.5, row: 7,
            guard: 0.25, bored: 8, shy: 5, step: 9, dash: 1.5, heavy: 1.25, still: 0.45, air: 1, far: [-14, 26], wide: 44, foe: 1, under: 0.5, elite: 0.06,
            boss: 0.015, land: 16, daze: 0.9, thump: 46, push: 200, stun: 1, safe: 1, need: 10, show: 0.9, fade: 1.2, coin: 12 },
  // Сумеречный лес: Качели, a village swing. Every `every` s (from `first`) two birch trestles with a plank on ropes come up out of the grass over `rise` s, `dist` from the hero (ahead of him if he walks), for `life` s. Meanwhile the nearest plain foe within `lure` runs up
  // (`hop` s) and swings there by itself, `sway` radians each way in `idle` s, biting nobody; `next` s after it a new one. Within `near` of it he steps on, and who was swinging flies off `throw` in `toss` s, losing `fall` of its health, and bowls over those within `body`: `bowl` of theirs.
  // Now he swings, left and right, on ropes `len` long: `amp` radians to each side, from side to side in `beat` s (hardly moving, and as high as it goes). Leaning the way he flies (`lean` of the stick) for `good` of that time takes him `up` radians higher; not leaning, one such step lower, and against
  // it for `bad` of the time, two; `lose` of these in a row, or `most` s in all, and it is over: he sits down in the grass (those about start back), dizzy for `reel` s (`slow` of his pace). `need` in time and it is as high as it goes: as he next flies through the middle leaning on, he goes right over the top in `loop` s, and off.
  // The plank strikes each it meets below `low` radians, once a flight, `wide` to each side of it: `hit` of the health (the lowest, the highest swing), `dmg` at least (grows with theirs), elites `tough` of it, guardians `big` (and one of those takes a step off the swing), thrown `kb` the way he flies.
  // Nobody can bite him up there, and shots do `soft` of their harm. A dash (not before the first turn) is a leap off: `air` s in the air, `far` from the middle (the lowest, the highest swing, over the top), up to `aside` by the stick; where he lands the ground shakes: `land` the reach, `crush` of the
  // health, `push` the throw; he is safe `safe` s. Over the top: dizzy `daze` s all there, `mend` health, `gold`, and the crystals within `sweep` come to him. The eye stays with the swing, `eye` of the way, in `look` s (to it, and back). Placed by a hash of the run's seed. Not in the finale
  swing: { first: 140, every: 150, again: 5, dist: [44, 58], rise: 0.8, life: 36, lure: 62, hop: 0.45, sway: 0.75, idle: 0.95, next: 3, near: 11, throw: 58, toss: 0.6, fall: 0.4, body: 15, bowl: 0.2,
           len: 32, amp: 0.38, beat: [0.8, 1.05], lean: 0.35, good: 0.5, up: 0.18, bad: 0.45, need: 6, lose: 3, most: 20, reel: 1.2, slow: 0.6, loop: 0.95, low: 0.8, wide: 11, hit: [0.07, 0.26], dmg: 9, tough: 0.4, big: 0.06, kb: [130, 260],
           soft: 0.5, air: 0.5, far: [30, 52, 62], aside: 16, land: [32, 58, 92], crush: [0.08, 0.2, 0.35], push: [150, 220, 280], safe: 0.8, daze: 1.5, mend: 10, gold: 6, sweep: 190, eye: 0.7, look: [0.5, 0.6], gone: 1 },
  // Закатная нива: Каравай, the children's round dance. Every `every` s (from `first`) a great loaf on an embroidered towel stands `dist` from the hero (ahead of him if he walks) for `life` s. Let him come within `near` of it, with `least` walkers or more within `look`,
  // and the nearest of them, `most` at most, run up in `call` s, take hands and stand round him and the loaf, `R` from it. They bite nobody and hardly feel blows (× `guard`, never their last), shove all others but guardians out of the round (`wall` beyond it, at `push` a
  // second) and keep him in, `keep` within it; a dash breaks through (`out` beyond it, and the game is off), and so does a guardian within `scare`. Four lines are sung, each of its own, in any order: how tall, how low, how wide, how narrow is the loaf. In the last `win` s of
  // `cue` s he does as the line says: runs; stands still; is `edge` or more from the loaf; within `hub` of it. In tune, they do the same for `act` s: leap, squat and kick (turning × `whirl`), step `swell` out, step `draw` in; `at` s on, the foes outside within `reach` of them are
  // struck: `hit` of their health, `dmg` at least (grows with theirs), elites `tough` of it, guardians `big`, thrown back by `kb`; `daze` s dizzy of a kick; the last line draws the crystals within `sweep` to him. Then «choose whom you like»: within `pick` s he touches one
  // of them (`touch`), and it is crumbs; the others fly out `far` in `air` s, bowling over whom they meet (within `body`): `bowl` of the health, and lose `fall` of their own, dizzy `stun` s; the crowd within `gust` of the loaf is blown back (`blow`), dizzy `reel` s, so that he can get out; all of it by half at no line in tune, in full at four. For each of those he gets `mend` health,
  // `gems` crystals of `xp` of the level's need and `gold` coins, twice as many for all four. All of four numbers are in the order tall, low, wide, narrow. Nobody chosen: they go their ways. Not in the finale
  karavay: { first: 80, every: 140, again: 5, dist: [36, 48], rise: 0.8, life: 40, near: 28, look: 140, least: 5, most: 12, call: 1, R: 50, guard: 0.15, wall: 9, push: 170, keep: 9, out: 16, awe: 150, scare: 60, cue: 1.45, win: 0.4, edge: 27, hub: 15, act: 0.8, whirl: 7, turn: 0.35,
             swell: 26, draw: 24, at: [0.5, 0.2, 0.3, 0.4], reach: [34, 26, 20, 26], hit: [0.22, 0.14, 0.26, 0.12], dmg: 11, tough: 0.4, big: 0.08, kb: [170, 70, 260, 0], daze: 1, sweep: 190, pick: 4, touch: 5, far: 62, air: 0.55, body: 9, bowl: 0.3, fall: 0.5,
             stun: 1.2, gust: 100, blow: 260, reel: 2, mend: 3, gems: 2, xp: 0.02, gold: 2, gone: 1 },
  // Снежный перевал: Снеговик. Every `every` s (from `first`) a ball of snow lies `dist` from the hero (ahead of him if he
  // walks). Walking into it he rolls it before him: it follows his way (turning by `steer` rad a second), slowing him by up to
  // `heavy`, and grows by the way it goes: full size (`r` [min, max]) after `full`, `bank` × as fast over a snowbank, `gale` ×
  // in the blizzard; a yeti's ball that runs into it sticks to it (`yeti` of the size). It buries the foes' shots that fly
  // into it and shoves walkers aside: `nudge` damage (× the foes' health growth), chilled for `chill` s, each no oftener than
  // `again` s. At full size, or left alone for `leave` s once it is `least` big, it stands up over `up` s as a snowman; not
  // touched for `life` s it settles into the snow. He stays for `dur` s, throws a snowball every `gap` s at a foe within
  // `reach`: first at a caster with a spell in his hand, then at any foe that shoots, then at the one nearest the hero; it flies `fly` s and
  // bursts `splash` wide for `dmg` (elites `elite` of it, guardians `boss`), chilling. All pairs are [smallest, full]. The hot
  // spring melts the ball by `melt` a second and the snowman `thaw` × as fast. He leaves `gold` in his bucket. Placed by a
  // hash of the run's seed. Not in the finale
  snowman: { first: 75, every: 140, dist: [34, 50], rise: 0.5, life: 40, r: [4.5, 9], full: 420, bank: 2, gale: 1.5, yeti: 0.3, heavy: 0.18, steer: 12,
             nudge: 8, shove: 95, chill: 1.2, again: 0.6, leave: 2.5, least: 0.2, up: 0.9, dur: [12, 30], gap: [1.3, 0.6], reach: [90, 125], dmg: [14, 26],
             splash: [12, 18], fly: 0.42, windup: 0.22, kb: 55, elite: 0.6, boss: 0.3, melt: 0.15, thaw: 4, gold: [4, 12], fade: 0.9 },
  // Снежный перевал: Карусель на льду, a winter sport of old. Every `every` s (from `first`) a post frozen into the ice comes up over `rise` s, `dist` from the hero (ahead of him if he walks), a long pole
  // across the top of it: `arm` units one way, a sledge on a rope at the end of that, `grip` the other. He leans on either half, from either side (nearer than `pad` to it), and as he runs round, it goes round before
  // him; the nearer to the post, the faster (`max` radians a second at most). Let go, it runs on and slows (`drag`). The rope pulls out with the speed (`rope`: at rest, at `full` radians a second;
  // `ease`: how soon). Going faster than `least` of `full`, the sledge (`wide` across, `len` along, to each side) strikes whoever it meets, once in `again` s: `hit` of its health, `dmg` at least (grows with theirs), an elite `own`,
  // a guardian `boss` (it is slowed to `stop` by one); the pole only pushes: `knock` of its health. The first `seats` plain foes no bigger than `big` are scooped up and ride. Each whole turn throws him a bread ring
  // (`toss` s in the air, `snack` from the post, `heal` health). While he pushes, and `hold` s after, wounds are `soft` times as deep. After `laps` turns the rope slips off the pole
  // and winds round the post: the sledge goes round by itself, in and in to `wind` over `coils` turns, faster and faster (from `free` to `spin` a second), then on till it points where most foes stand; there the rope snaps: it flies `run` units in `fly` s, `lane` to either side: `smash` of their health (`smashOwn`, `smashBoss`), then goes to pieces in a drift: those within `burst` lose `blow`, and the riders with them, dazed for
  // `daze` s. If it struck `need` foes in all, a chest stays by the post, else `coin` gold. It waits `life` s for him, and `leave` s once he has let go; then it sinks (`gone` s). Placed by a hash of the run's seed. Not in the finale
  carousel: { first: 155, every: 150, dist: [48, 62], squash: 0.72, rise: 0.9, life: 36, leave: 8, body: 9, pad: 8, arm: 42, grip: 30, rope: [10, 26], drag: 0.7, max: 3.6, ease: 2.2, full: 3, least: 0.35, laps: 6,
              wide: 8, len: 13, hit: 0.35, dmg: 14, own: 0.1, boss: 0.025, stop: 0.4, knock: 0.06, kb: 150, push: 95, again: 0.6, seats: 3, big: 9, heal: 6, snack: 20, toss: 0.5, soft: 0.6, hold: 0.35,
              free: 4.2, spin: 8.5, wind: 26, coils: 1.5, run: 72, fly: 0.6, lane: 15, smash: 0.6, smashOwn: 0.2, smashBoss: 0.06, burst: 36, blow: 0.5, daze: 2, need: 20, coin: 14, gone: 0.9 },
  // Павшая застава: Призрачный турнир. Every `every` s (from `first`) a painted barrier, `half` to each side, comes up over `rise` s, and a ghost horse waits under a blue flag at his end of it, `dist` from the hero (ahead of him if he walks);
  // at the far end, on the other side, a ghost knight on his own horse. Something solid in the way, and it comes `again` s later. He has `wait` s to walk up to the horse (within `mount` of it) and is in the saddle: `pace` × as fast, wounds
  // `soft` times as deep; whoever he rides into is thrown aside (`kb`) and loses `hit` of its health, `dmg` at least (grows with theirs), an elite `own`, a guardian `boss`, once in `again2` s. After `set` s the knight lowers his lance and
  // gallops down his side (`foe` units a second, `faster` more of it every pass, up to it over `spur` s), and as they pass, he who is on his side of the barrier (within `wide` of it) and gallops at the knight, `need` units a second at least, strikes the shield; who
  // stands or turns away is struck himself: `hurt` + `perMin` a minute (eased in the saddle like any wound); who is far off has lost the pass all the same. A blow on the shield throws all within `ring`: `clash` of the health (`clashOwn`, `clashBoss`),
  // dazed `daze` s. Then both turn at the ends (`turn` s at least; the knight waits for him `late` s) and ride again, till one has `score` passes. Won, the knight falls, the barrier sinks and the horse is his for `keep` s more, treading down `tread` of
  // their health; not a pass lost, and it is `clean` s; `coin` gold either way. Lost, the horse is gone from under him. `gone` s to fade. The knight's own horse treads down `trample` of the foes in its way. Placed by a hash of the run's seed. Not in the finale
  joust: { first: 75, every: 210, again: 8, dist: [44, 56], half: 80, lane: 15, rise: 1, wait: 16, mount: 13, pace: 1.75, soft: 0.75, hit: 0.25, dmg: 12, own: 0.06, boss: 0.015, kb: 190, again2: 0.7, body: 8, set: 0.8, foe: 122, faster: 0.15, spur: 0.35, wide: 36, need: 62,
           hurt: 18, perMin: 1.4, ring: 60, clash: 0.4, clashOwn: 0.12, clashBoss: 0.03, clashKb: 260, daze: 1, turn: 0.6, late: 6, score: 2, keep: 4, clean: 8, tread: 0.4, coin: 14, trample: 0.5, gone: 0.9 },
  // Хрустальные копи: Вагонетки. Every `every` s (from `first`) an old mine track comes up through the floor over `rise` s: it runs down or up the screen and parts in two, `up` before the hero, the branches curving away to `wide` on each side over `bend`.
  // `trains` runaway trains go down it, one after another: `calm` s of quiet, `warn` s of rumble (the live branch glows), then `n` carts (one more each time), `gap` apart, at `speed`, from `from` before the points to `to` beyond. After each of them the
  // points spring over to the other branch by themselves. A lever stands `lever` beside them: he throws it by touching it (within `reach`; again when he has been `away` from it), till the first cart is on the points. Whoever is struck (within `body`
  // of a cart) flies off to the side (`kb`), once in `again2` s: `hit` of the health, `dmg` at least (grows with theirs), an elite `own`, a guardian `boss` of it, dizzy `daze` s; the hero `hurt` + `perMin` a minute, once a train. A heap of fallen rock on
  // the rails is smashed. The last cart of the last train comes loose, stops `stop` beyond the points and tips over in `tip` s: `gems` crystals and one more for every `per` foes struck, `most` at most, of `xp` of the level's need each, and `gold` coins a
  // foe, `goldMost` at most. `gone` s to fade. While it stands the map's other events wait. No room for it, `again` s later. Placed by a hash of the run's seed. Not in the finale
  trolley: { first: 60, every: 150, again: 6, rise: 1.3, up: 34, wide: 44, bend: 64, trains: 3, calm: 4.6, warn: 2, n: 3, gap: 17, speed: 215, from: 190, to: 235, lever: 15, reach: 12, away: 19, body: 8, kb: 250, again2: 0.8, hit: 0.6, dmg: 16, own: 0.14,
             boss: 0.035, daze: 0.9, hurt: 18, perMin: 1.4, stop: 104, tip: 0.55, gems: 2, per: 3, most: 14, xp: 0.02, gold: 0.4, goldMost: 14, gone: 1.1 },
  // Поющие пески: Бархан. Every `every` s (from `first`) a crescent dune heaves up over `rise` s, its middle `dist` from
  // the hero (ahead of him if he walks), its hollow open to one of five sides. Its crest is an arc `r` from the middle,
  // `span` radians long, of `n` pieces. Where he runs along it (within `near`) a piece gives way: the sand slides to the
  // middle in `run` s and strikes each walker in its lane (`lane` wide at the least, from `back` behind the crest on) for
  // `dmg` (× the foes' health growth, elites `elite` of it, guardians `boss`), carries it along (`carry` of its own pace)
  // and buries it to the waist: it can't step for `bury` s (elites half). Loose crystals ride down with it. In the hollow
  // walkers wade at `slow`. The whole crest down, the dune sings: every foe within `sing` takes `boom` and stands
  // listening for `awe` s, and if its sand has struck `need` foes or more (each counted once) a chest comes up out of it
  // in `show` s, else a coin of `coin`. Not brought down in `life` s, it is blown away. It never stands together with a
  // funnel. Placed by a hash of the run's seed. Not in the finale
  barkhan: { first: 75, every: 150, dist: [50, 64], rise: 1.1, life: 36, r: 36, span: 3.6, n: 10, near: 8, run: 0.55, back: 14, lane: 6, dmg: 12, kb: 20, carry: 0.6, bury: 1,
             slow: 0.35, need: 6, coin: 4, elite: 0.6, boss: 0.3, sing: 80, boom: 18, awe: 1.8, show: 0.9, fade: 1.6 },
  // Сумеречный лес: Избушка на курьих ножках. Every `every` s (from `first`) a hut on hen's legs strides up at `pace` from
  // `from` further off and stops `dist` from the hero (ahead of him if he walks). Each foot comes down every `step` s, `side`
  // off its way, and strikes the foes within `foot` of it for `stamp` (× their health growth, elites `elite` of it, guardians
  // `boss`), the hero never. It stands for `stand` s, solid (`r`), and turns its door away from the hero at `turn` radians a
  // second; at every `hop` radians turned it rakes with its claws: the foes within `kick` take `claw` and are thrown back
  // (`kb`). Once he is before the door all the same (within `face` radians, no further than `near`) it sits down in `down` s
  // with a thump: `boom` within `boomR`, dazed for `daze` s. The door opens after `open` s and `pies` fly out, one every
  // `gap` s, `fly` s in the air: the first number, and one more for each `per` foes kicked, up to the second. A pie heals
  // `heal` (and feeds `food` in «Голодный край»). After `sit` s it gets up in `up` s and strides off over the thickest of the
  // crowd (a lane `lane` wide, `look` long), till it is `gone` away. Unfaced in time, it leaves so too. Not in the finale
  hut: { first: 85, every: 150, dist: [58, 72], from: 130, pace: 62, step: 0.42, side: 9, foot: 13, stamp: 14, r: 19, stand: 30, turn: 1.2, hop: 0.8, kick: 36, claw: 9, kb: 120,
         face: 0.6, near: 62, down: 0.4, boom: 18, boomR: 74, daze: 1.6, open: 0.5, pies: [3, 8], per: 5, gap: 0.26, fly: 0.55, heal: 8, food: 6, sit: 5.5, up: 0.5, lane: 20, look: 170, gone: 240, elite: 0.6, boss: 0.3 },
  // Пепельная пустошь: Драконье яйцо. Every `every` s (from `first`) a dragon's egg lies in its nest `dist` from the hero
  // (ahead of him if he walks), up over `rise` s, for `life` s. Within `take` of it he picks it up and carries it: it warms by
  // `base` a second, and by `warm` more for each fire (an open pool of lava, `pool` across its glow, burning ground, the open rift, a geyser blowing) within `near` of him,
  // up to `most` of them. While he holds it burning ground, stones from the sky and lava burn him `cool` × as hard, and
  // each such burn gives the egg `gulp`. At `need` it cracks open over `hatch` s: foes within `burst` are thrown back (`kb`)
  // and hurt for `burstDmg`. The little dragon flies with him for `dur` s: every `gap` s it breathes for `blow` s, `len`
  // long, `flare` to each side per unit of length, swaying by `sway` rad, where most foes stand; every `tick` s a foe in the
  // fire takes `dmg` (× the foes' health growth; elites `elite` of it, guardians `boss`) and burns for `burn` s. Every
  // `sipGap` s it drinks up burning ground within `sip` of the hero, and its next breath comes `quick` s sooner. Flying off it
  // drops a scale worth `gold`. Placed by a hash of the run's seed. Not in the finale
  drake: { first: 45, every: 150, dist: [42, 60], squash: 0.75, rise: 0.6, life: 40, take: 13, need: 60, base: 1, warm: 4, near: 24, pool: 6, most: 2, cool: 0.5, gulp: 6,
           hatch: 0.9, burst: 46, burstDmg: 24, kb: 170, dur: 40, side: 15, up: 17, gap: 2.4, blow: 0.9, len: 66, flare: 0.42, sway: 0.28, tick: 0.15, dmg: 7, elite: 0.6,
           boss: 0.25, burn: 2, sip: 26, sipGap: 0.5, quick: 0.4, gold: 12, fade: 1.6 },
  // Пепельная пустошь: Небесная кузня. Every `every` s (from `first`) an anvil comes up out of the ash `dist` from the hero (ahead of
  // him if he walks) over `rise` s, a white-hot blank on it, and out of a cloud a hammer hangs over the field. Its shadow runs
  // after the hero's feet at `follow` a second; `warn` s before each blow it stands still, and every `beat` s (the first `come` s
  // later) the hammer comes down there: the hero is struck for `hurt` and driven into the ash up to his waist like a nail (`nail`: for `t` s
  // he cannot stir and nothing hurts him; then, or at a dash but not before `least`, he pops out and flies `len` the way of the stick (none: straight up) in `air` s,
  // safe for `safe` s more, and the foes within `r` of the hole are thrown back (`push`) and dazed (`daze`)); every foe within `r` (an ellipse `squash` as deep as
  // wide) loses `foe` of its greatest health, an elite `elite`, a guardian `boss`, and lies dazed `daze` s. For `lift` s after a blow it
  // does not move. A blow within `near` of the anvil forges the iron: the clang throws every foe within `ring` back (`push`) and stuns it for
  // `stun` s, keeps the hero there safe for `safe` s and tempers him: for `temper` s his wounds are lighter by `soft`. `need` such blows while the iron is hot (`hot` s) make a key: a chest comes up
  // before the anvil (`show` s, `front` from it), and by way of thanks the hammer strikes `thanks` times more, one each `quick` s, where
  // the crowd is thickest within `scan` (half as wide as the view, half as high), never within `clear` of the hero: those cost a foe
  // `last` of its health. The iron gone cold, hammer and anvil are gone (`fade` s). The anvil is solid, `body` round. Placed by a
  // hash of the run's seed. Not in the finale
  anvil: { first: 100, every: 150, dist: [52, 70], squash: 0.72, body: 9, rise: 0.9, hot: 28, come: 1, beat: 2.3, warn: 0.75, follow: 3.8, lift: 0.4,
           r: 25, near: 24, hurt: 6, nail: { t: 0.8, least: 0.2, len: 62, air: 0.5, safe: 0.35, r: 42, push: 190, daze: 0.8 }, foe: 1, elite: 0.1, boss: 0.02, daze: 0.9, kb: 110, ring: 68, push: 210, stun: 1.5, safe: 1, temper: 6, soft: 0.5, need: 4,
           thanks: 5, quick: 0.6, scan: [76, 120], clear: 36, last: 1, show: 0.9, front: 17, fade: 1.4, coin: 12 },
  // Поющие пески: Каменный сфинкс. Every `every` s (from `first`) a stone sphinx comes up out of the sand over `rise` s, three slabs before it (`slab`: where each lies, from the middle
  // one's place, `r` round, `squash` as deep as wide), that place `dist` from the hero, always up the screen from him, the statue `back` behind it (solid, `body` round). It asks up to `riddles`
  // riddles about the foes he has met in this run (but `skip`), a picture of one on each slab; the best answer beats the next `clear` times
  // over at least (`count` times for how many he has felled), and the crowd holds `about` or more of that kind, if it can. He answers with his feet: `hold` s on a
  // slab (once it has been out for `grace` s; the slab he answered on last he must step off first), `think` s for each, or it sinks back offended. While it is there the foes within `ring` go
  // at a slow walk (`slow` s each `tick` s). Right: after `look` s its eyes light, and within `see` of it all of the kind named crumble to sand (an elite loses `elite` of its health), the rest
  // turn to stone for `stone` s (an elite for half of that, a guardian not), he is safe for `safe` s; `nod` s later the next. All right: a chest on the middle slab (after `show` s of `bow`).
  // Wrong: the right one lights up, a paw comes down where he stood `warn` s ago (`r` round: `dmg` and `perMin` more a minute, a foe loses `foe` of its health), and it sinks (`gone` s).
  // Placed and asked by a hash of the run's seed. Not in the finale
  sphinx: { first: 175, every: 150, dist: [30, 42], squash: 0.72, body: 21, back: 38, rise: 1.3, slab: [[-34, -2], [0, 7], [34, -2]], r: 13, skip: ['face', 'carpet', 'genie'], riddles: 3, clear: 1.25, count: 1.6, about: 3,
            think: 11, grace: 0.5, hold: 0.8, ring: 88, tick: 0.2, slow: 0.35, look: 0.4, see: 150, elite: 0.25, stone: 2.2, safe: 0.8, nod: 1.7, bow: 1.8, show: 0.5, coin: 12,
            paw: { warn: 1, r: 26, dmg: 16, perMin: 1, foe: 0.5, kb: 120, stay: 0.7 }, gone: 1.1 },
  // Туманная топь: Царевна-лягушка, after the folk tale. Every `every` s (from `first`) a frog in a crown comes up on a lily pad
  // `dist` from the hero (ahead of him if he walks), over `rise` s, and waits `life` s; `shot` s later an arrow whistles in (`fly` s) and
  // sticks in the ground `lie` from him, off to one side (`aside` radians round from the frog). He picks it up within `take` and brings
  // it to her within `near` (both in the plane of the ground, `squash` as deep as wide): the frog's skin falls (`turn` s), whoever is within
  // `ring` is thrown back (`push`) and stunned `stun` s, the hero is safe for `safe` s, and she dances. Every `beat` s she waves a sleeve,
  // `waves` times in all; which one the hero settles `tell` s before: running left (more than `lean` of his way) the left one, right
  // the right one, else by turns. Out of the left a lake pours where the crowd is thickest within `scan` of her: `r` round, there after
  // `pour` s, full in `grow` s more, `life` s in all, dry over the last `dry` s, `most` at once; walkers wade in it (slowed `slow` s each `tick` s). Out of the right a
  // flock of `n` swans flies through the most foes: `speed` a second, `len` far, `wide` to each side; a foe loses `dmg` of its greatest
  // health (`min` at least, growing with the foes), one in a lake `wet` times as much, an elite `elite` of that, a guardian `boss`. The dance over she bows (`bow` s) and
  // leaves (after `show` s, `front` before her) a potion, and a chest too if the swans struck `need` foes; then she is a frog again (`gone` s). Their wings
  // beat down the shots in their way. Placed by a hash
  // of the run's seed. Not in the finale
  swans: { first: 112, every: 150, dist: [46, 60], squash: 0.72, rise: 0.9, life: 34, shot: 0.6, fly: 0.7, lie: [44, 56], aside: [1.5, 2.4], take: 12, near: 18,
           turn: 1.1, ring: 66, push: 210, stun: 1.2, safe: 1, beat: 1.3, waves: 11, tell: 0.45, lean: 0.35, scan: [84, 120],
           lake: { r: 30, pour: 0.35, grow: 0.5, life: 7, dry: 0.8, most: 3, tick: 0.15, slow: 0.4 },
           flock: { n: 5, speed: 165, len: 190, wide: 15, dmg: 0.4, min: 14, wet: 2, elite: 0.25, boss: 0.03, kb: 60 },
           bow: 2, show: 0.7, front: 24, need: 30, gone: 0.9, coin: 12 },
  // Туманная топь: Росянка. Every `every` s (from `first`) a giant sundew unfolds `dist` from the hero (ahead of him if he
  // walks) on firm ground, over `rise` s, and stays `life` s. Every `gap` s it snaps at whoever is nearest to it within
  // `reach` (an ellipse `squash` as deep as wide), foe or hero: for the last `wind` s it leans to him, and the hero is only
  // taken once he has been the nearest that long. A common foe, a flier too, goes down whole; an elite loses `bite` of its
  // greatest health; the hero is stung for `hurt`; guardians and spirits are not to its taste. With nobody near it looks
  // again after `look` s. Fed `need` times it blooms (`bloom` s in all, the flower opening after `swell`): all it ate comes
  // back to the hero as crystals worth `spill` × as much, `gems` of them, and he mends `heal`. Not fed in time it withers over `wither` s and lets fall what
  // it ate, no more. Placed by a hash of the run's seed. Not in the finale
  sundew: { first: 140, every: 150, dist: [38, 54], squash: 0.75, rise: 0.8, life: 36, reach: 34, gap: 0.9, wind: 0.45, look: 0.25, need: 12,
            bite: 0.12, hurt: 7, spill: 2, gems: 12, heal: 25, swell: 0.45, bloom: 2.6, wither: 1.6 },
  // Сумеречный лес: Сухостой. Every `every` s (from `first`) a dead tree comes out of the mist `dist` from the hero (ahead of
  // him if he walks) over `rise` s. It lies in the grid beside the lanterns, `r` round at its foot: the `hits`-th blow of the
  // hero's weapons (one counts every `rest` s) fells it: of the sixteen ways round it falls the one with the most foes under
  // the trunk (never onto the hero where he stands; on a tie, the nearest to away from that blow). It creaks
  // `creak` s, a band on the ground showing where it will lie, then falls over `drop` s: every foe (not a spirit under the
  // ground) whose feet are within `wide` of its trunk, `len` long from the foot, is struck for `dmg` (× the foes' health
  // growth; guardians take `boss` of it) and thrown `kb` aside; the hero there (not dashing) is struck for `hero`. Then the
  // trunk lies `log` s as a row of `lr`-round logs walkers must go round (the hero steps over it), and crumbles over `fade` s.
  // Not felled in `life` s, it sinks back into the mist. Placed by a hash of the run's seed. Not in the finale
  deadwood: { first: 100, every: 100, dist: [46, 64], r: 8, rise: 0.8, life: 40, hits: 3, rest: 0.25, creak: 0.5, drop: 0.25, len: 40, wide: 8,
              dmg: 70, boss: 0.35, hero: 12, kb: 60, log: 18, lr: 4.5, fade: 1 },
  // Осечка: a caster (a foe with `ranged` that isn't a bow) struck while the spell glows in his hand loses it: it bursts
  // in his hand, `r` round, and every foe it reaches (he too) takes `share` of the caster's full health, knocked `kb`
  // away. He casts again only after his full `every`. A burst that strikes another glowing caster sets his off too
  misfire: { r: 20, share: 0.7, kb: 50, gap: 0.15 },
  // Странствующий торговец: every `every` s a merchant waits just past the edge of the view for `life` s. Standing by
  // him for `hold` s opens his wares; each costs gold from this run (base + perMin × minutes) and sells once a visit.
  // Падающая звезда: every `every` s (from `first`) a star falls `beyond` past the edge of the view, ahead of the
  // walking hero; it streaks down for `fall` s and strikes the ground, hurting every foe within `r` for `dmg` plus `pct`
  // of its health (guardians and the Lord take only `dmg`), and leaves a star shard that burns `life` s. Picking the
  // shard up fills the experience bar (a level-up) and heals `heal`. Not in the finale
  starfall: { first: 150, every: 210, beyond: 40, fall: 1.1, r: 28, dmg: 30, pct: 0.5, life: 30, heal: 15 },
  // Пленный стрелок: from `first` s, and `every` s after he goes, an archer tied to a stake waits just past the edge of the
  // screen ahead for `life` s. Standing by him (within `r` of his feet) for `need` s cuts his ropes (the cut grows back
  // at `heal` speed while the hero is away); then for `serve` s he walks at the hero's back (`behind` from him, at least
  // `speed`, faster when left behind) and looses an arrow every `rate` s at the nearest foe within `range`: `dmg` and
  // `perMin` more for each minute of the run, through `pierce` foes, flying at `arrow`. Foes don't touch him. At the end
  // he bows and goes, leaving a purse of `gold` (+`goldMin` a minute). One who waits tied into the finale slips away
  captive: { first: 320, every: 220, life: 40, r: 14, need: 2, heal: 0.5, serve: 45, behind: 16, speed: 60, range: 100, rate: 0.7,
    dmg: 14, perMin: 1.5, pierce: 2, arrow: 230, gold: 15, goldMin: 1 },
  trader: { first: 240, every: 200, life: 45, r: 12, hold: 0.6,
    wares: {
      potion: { name: 'Целебный отвар', icon: 'potion', text: 'Лечит половину здоровья', base: 20, perMin: 2 },
      tome:   { name: 'Свиток знаний',  icon: 'iBook',   text: 'Сразу новый уровень', base: 40, perMin: 6 },
      dice:   { name: 'Кость удачи',    icon: 'iDice',   text: '+1 переброс и +1 изгнание карточек', base: 30, perMin: 0 },
      dust:   { name: 'Звёздная пыль',  icon: 'iMagnet', text: 'Все кристаллы и монеты летят к тебе', base: 15, perMin: 1 },
      whet:   { name: 'Точильный камень', icon: 'iWhet', text: 'Урон +6% до конца забега', base: 30, perMin: 5, per: 0.06 },   // stacks visit after visit
      casket: { name: 'Запертый ларец', icon: 'iCasket', text: 'Сундук у твоих ног: улучшение или эволюция', base: 40, perMin: 7 },
    },
    offer: 4 },   // wares a visit: the potion always, and `offer` − 1 of the rest, a different set each visit
  // Знамения (OMENS): at these times the sky gives a sign, and of `offer` omens the hero keeps one to the end of the run
  omen: { at: [300, 600], offer: 3, early: 90,          // Звездочёт: one more at `early`, and one more omen to pick from
          reap: { every: 20, dmg: 30, r: 28 },          // Жатва: every 20th foe down bursts and hurts all round it
          dew: { heal: 0.25 },                         // Роса: health back for each crystal picked up
          storm: { every: 5, dmg: 60, r: 14 },          // Гроза: a bolt at the toughest foe on the screen
          wrath: { per: 100, step: 0.01, cap: 0.3 },    // Ярость: +1% damage for every 100 foes down this run
          gleam: { dmg: 40, r: 60, heal: 5, arcs: 6 },   // Зарница: each new level strikes every foe in `r`, `arcs` bolts to the nearest, heals `heal`
          lull: { still: 0.4, rate: 1.3 },              // Затишье: standing still `still` s, the weapons' clocks run × `rate`
          beast: { below: 0.5, might: 0.3, speed: 0.1, cue: 4 },   // Загнанный зверь: under half health, damage and speed up; the growl at most once in `cue` s
          hunt: { every: 0.7, step: 0.06, cap: 6, fly: 0.7 },
          poise: { every: 5, step: 0.04, cap: 10 },
          thick: { r: 70, step: 0.03, cap: 12, every: 0.25, cue: 8 },
          rime: { first: 2, every: 8, r: 75, slow: 3, boss: 1 },
          // Разбег: each `every` s the hero keeps running is +`step` damage, up to `cap` steps (rooted or hooked he neither gains
          // nor loses); standing still past `grace` s loses them all. A dash and a skid on ice count as running. `cue`: the gust
          // and the sound of the loss only when at least that many steps go. `hold`: after a card, the pause or any panel the stand
          // counts only after that many s, so the thumb has time to find the stick again
          rush: { every: 1, step: 0.02, cap: 15, grace: 0.4, cue: 4, hold: 1.5 },
          // Тень-спутница (named «Тень по пятам» in C200, the C132 trial's name): the hero's shadow walks his own way `lag` s behind him; a foe it touches (within `r` and its own
          // r) takes `dmg` × might × the night's toll on the foes' health (it grows as they do; a guardian or the Lord ×
          // `boss`), each foe once in `every` s. Standing still, it is at his feet. A flat 16 a second behind (r 7) gave the
          // flee bot ~190 damage a run: forest 48 with only this omen 23 wins, only Разбег 26, no omen 22
          umbra: { lag: 0.7, r: 10, dmg: 18, every: 0.5, boss: 0.5 },
          // Свет фонарей: lanterns come `every` of their gap apart (the first `first` s after it is taken), up to `max` at once;
          // none holds plain gold or a crystal (the roll is on the finds alone), a beaten Фонарь-обманка's neither. Arrows show
          // the lanterns off screen within `arrow` screens (sleeping false lanterns among them: they look like any other)
          lamps: { every: 0.5, max: 3, first: 2, arrow: 1.6 },
          // Отсрочка: a foe's or a trap's blow does not take health at once: it is written down as a debt, due in `t` s. Each foe
          // felled meanwhile strikes off `per` of the blow, in all at most `share` of it. A new blow calls the old debt in on the
          // spot (whatever is left of it), then stands as the new one. The debt can fell him. With `per` 0.03 and `share` 0.35 the
          // flee bot won 55 forest runs of 96 against 35 with no omen at all: too much
          debt: { t: 5, per: 0.02, share: 0.2 },
          // Созвездие: every `every` s (the first `first` s after the omen) the next foe felled within `reach` of the hero leaves a
          // star where it fell, unless another one shines within `gap`; a thread of light runs to it from the one before. A star
          // shines `life` s. The `n`-th closes the figure: `close` s later its outline (the hull of the stars) flares, and every
          // foe inside it or within `pad` of its edge takes `dmg` × might × the night's toll on the foes' health (an elite ×
          // `elite`, a guardian or the Lord × `boss`); the crystals inside fly to the hero
          zodiac: { first: 1, every: 1.5, n: 5, reach: 95, gap: 26, life: 16, close: 0.4, pad: 8, dmg: 40, elite: 1, boss: 0.5 },
          // Распутье: every `every` s (the first `first` s after the omen) a rune stone rises `dist` ahead of the hero, and three
          // roads run on from it, `fan` apart, `len` long, in a new order each time. For `ripe` s the signs only show; then the
          // first road whose end (radius `end`, squashed `flat`) his feet reach is his, and the others crumble. The stone
          // stands `life` s (the last `warn` it blinks) and sinks in `sink`. The roads, each with its price:
          //   might: damage +`might` for `t` s, at the cost of `toll` of his greatest health (it never fells him, and is no wound)
          //   gold:  `n` coins of `coin` each, and `foes` plain foes of the hour come from all round
          //   mend:  `heal` health at once, but all his damage × `weak` for `t` s
          fork: { first: 3, every: 45, dist: 50, len: 38, fan: 1.05, end: 10, flat: 0.62, ripe: 1.2, life: 18, warn: 4, sink: 0.8,
            might: { t: 20, might: 0.5, toll: 0.12 }, gold: { n: 6, coin: [3, 5], foes: 12, r: 13 }, mend: { heal: 30, t: 10, weak: 0.8 } },
          // Хвостатая звезда: a comet stands over the hero's head, and its tail lies on the field as a fan of light `half` wide
          // either side and `reach` long, turning once round him in `turn` s. A foe in it takes +`might` from every blow (a
          // guardian or the Lord that × `boss`). `need` foes felled in it, and the star flares up for `flare` s and lashes its
          // tail right round him in `whip` s: everyone the tail passes takes `dmg` × might × the night's toll and is thrown off
          // (`kb`). Then it turns the other way, and for `rest` s no foe counts
          comet: { turn: 40, half: 0.7, reach: 190, might: 0.5, boss: 0.5, need: 50, flare: 0.45, whip: 1.1, dmg: 18, kb: 170, rest: 4 },
          // Просыпанная соль (spilt salt brings a quarrel): `every` s apart (the first `first` s after the omen), the hero throws
          // a pinch of salt over his left shoulder: at the thickest knot of plain foes behind him (within `reach`, no further than
          // `side` rad from the line `turn` rad to the left of straight behind, `edge` in from the rim of the screen), once there
          // are `need` of them within `r`: `wind` s to reach for it, `fly` s in the air. Those it falls on glare at each other for
          // `spat` s and close in a free-for-all that tumbles after the hero (`rush`) till it is `near` him, then rolls (`speed`)
          // at the nearest plain foe within `seek` (none bigger than `big`) and takes in all it meets, `most` at most; plain
          // walkers and shooters within `call` drop the hero and run to join the brawl, biting nobody on their way; as it begins
          // the spells in their hands and their shots in the air go out as far as `call`. An elite or a guardian within `hunt` is
          // what it rolls at first (`rush`; not if the hero is further off than that), and whichever of them it touches gets
          // `fist` of a blow from each one in it. Its size `r0` + `grow` × √(how many). Every `beat` s each one in it gets `dmg` +
          // `each` of it for every other (`count` counted at most) × the foes' health growth. They bite nobody meanwhile. It lasts
          // `life` s, `more` for each newcomer, never over `cap`, and ends early when for `wait` s there were not two in it to
          // fight, or it is `lost` behind: they fly apart (`kb`) and lie dazed `daze` s. The hero running into it (within `boot`)
          // kicks it on: `push` fast for `roll` s, `kick` s more to live, once in `rest` s. `again`: the wait when the salt fell
          // on nobody. One brawl at a time
          salt: { first: 2, every: 10, again: 3, need: 4, reach: 105, edge: 24, turn: 0.35, side: 1.35, r: 28, wind: 0.4, fly: 0.32, spat: 0.5, big: 10, speed: 34, seek: 80, hunt: 110, near: 50, rush: 70, wait: 4, fist: 0.3, call: 160, most: 40, r0: 8, grow: 2.1, squash: 0.75,
                  beat: 0.35, dmg: 3, each: 0.08, count: 12, life: 5, more: 0.3, cap: 9, lost: 260, kb: 90, daze: 1, boot: 6, push: 150, roll: 0.9, kick: 0.6, rest: 1, huge: 12 },
          // Радуга: every `every` s (the first `first` s after the omen) a rainbow stands up over the field in `rise` s. One foot comes down on
          // the thickest knot of foes within `reach` (`need` of them at least within `r`, `edge` in from the rim of the screen; none: look
          // again in `again` s), the other `span` away, past the hero's side (`skew` off the line from the knot to him). For `drink` s the
          // first foot drinks: foes within `r` × `draw` are drawn to it (`pull`), and each `gulp` s the nearest within `r` goes up the
          // rainbow, `most` at most. In `ride` s it is over and falls out at the other end as a frog: `dmg` for the fall × the foes'
          // health growth, and for `frog` s (an elite × `elite`) it hops about (every `hop` s, `leap` far), bites nobody and takes +`frail`
          // from every blow. Guardians are too big for it. The hero running under the rainbow (once each) hits +`might` harder for `glow` s
          iris: { first: 3, every: 15, again: 2, need: 4, reach: 110, edge: 24, r: 24, squash: 0.75, span: 125, lean: 0.7, off: 28, rise: 0.7, drink: 3.5, draw: 2.2, pull: 60, gulp: 0.13, most: 26, ride: 1.1,
                  dmg: 5, frog: 5, elite: 0.5, hop: 0.6, leap: 15, frail: 0.5, might: 0.3, glow: 6, fade: 0.8, daze: 0.4 },
          // Посуда к счастью: every `every` s (the first `first` s after the omen) a set of crockery comes down on the heads of the foes: from the
          // thickest knot within `reach` (a unit away from him counts as `far` of a foe less; `edge` in from the rim of the screen, `top`
          // from its upper one; `need` of them at least, else it looks again in `again` s) it goes on from one to the next no more than `link` away
          // (nor nearer than `gap`), `n` stacks in all. For `hold` s they carry them: at `slow` of their speed, no nearer to him than `near`
          // and `apart` from each other (at `push` a s); they bite nobody, and no weapon strikes them. It is for the hero to run into one
          // (within `touch`): its stack is smashed, the shards strike all within `r` (`dmg` × the foes' health growth), and the ring sets
          // off every stack within `ring` of it, one each `wait` s; so it pays to let them come together first. A foe rid of its stack
          // lies dazed for `daze` s and does not bite for `calm`. Each one smashed within `run` s of the last is one more in the row, and
          // every one in the row gives +`luck` to the chance of a double blow (`cap` at most) for `t` s. One that is not smashed in time
          // slips off by itself: `miss` of the blow, no luck. The whole set in one row: a coin of `gold`, and the next set is `more` bigger,
          // up to `most`
          china: { first: 3, every: 12, again: 2, need: 3, reach: 105, edge: 18, top: 62, far: 0.08, squash: 0.75, link: 40, gap: 7, n: 7, more: 2, most: 15, fall: 0.6, hold: 8, slow: 0.45, near: 19, apart: 11, push: 30, touch: 13, ring: 26, r: 27, dmg: 13, kb: 80, wait: 0.12,
                   miss: 0.4, daze: 0.5, calm: 1, run: 1.6, luck: 0.04, cap: 0.4, t: 8, gold: [4, 7] },
          // Присядем на дорожку: the custom is that before a journey everybody sits down for a moment and says nothing. `first` s after
          // the omen, and `rest` s after each road, he has his bundle ready. As soon as he stands still for `still` s he sits down on it,
          // and every foe within `r` sits down too, casters and elites as well (guardians and the Lord have no manners); they bite nobody, shots within
          // `r` drop out of the air. Up before `sit` s are over: no road, and `again` s till he may sit once more. After `sit` s he has
          // `go` s for his road, `speed` faster; the foes get up `late` s after him and do not bite for `calm`. Each `gap` units
          // farther from the place where he sat a striped milestone shoots up `ahead` of him, `side` off his way: all within `blow` of it
          // are thrown aside, off his road, and take `dmg` × the night's toll (a guardian or the Lord × `boss`), `daze` s dazed, and
          // each milestone behind it strikes again with it. Each of them is +`might` damage till `glow` s after the last one. To come back is a bad omen: `back` units nearer to that place than he has been, and the milestones
          // fall over and take it all away. `posts` of them, and the road is behind him: a coin of `gold`
          depart: { first: 3, rest: 8, again: 3, still: 0.3, sit: 2, r: 100, late: 1.1, calm: 0.6, go: 9, speed: 0.2, posts: 5, gap: 50, ahead: 26, side: 12, blow: 36, squash: 0.75, dmg: 14, kb: 170, daze: 0.8, boss: 0.5,
                    might: 0.08, glow: 7, back: 36, step: 9, gone: 0.7, gold: [3, 5] },
          // Чих к правде: whoever sneezes in the middle of a talk, they say, bears out that it was true. `first` s after the omen, and `every` s after
          // each sneeze, as soon as `need` foes are within `sees`, a feather comes down on his nose: `itch` s, three gasps, and he sneezes the way he
          // last ran. `cone`: all within `len` and `half` rad to each side take `dmg` × the foes' health growth (a guardian or the Lord × `bossHurt`),
          // fly off (`kb`), shots there are blown away; it throws him `back` by `dist` in `t` s, nobody can hurt him for `safe`. Whoever is still alive
          // has caught it (`after` s, at random): it stands gasping, bites nobody, and then sneezes too, the way it was blown (± `sway` rad): a smaller
          // `cone` (`foe`, `elite`, `boss`), which hits its neighbours, and they catch it in their turn, up to `gen` times passed on, each foe once a
          // sneeze, `most` in all. It costs the sneezer `self` of its health; one felled with the itch in its nose sneezes all the same. One foe is
          // struck no more often than every `again` s. Every `bless`-th sneeze in a row somebody says «Будь здоров!»: `heal` health for him (none in
          // «Без зелий»)
          sneeze: { first: 3, every: 15, need: 3, sees: 130, itch: 1.8, bossHurt: 0.5, again: 0.25,
                    cone: { len: 120, half: 0.62, dmg: 16, kb: 280 }, back: { dist: 42, t: 0.3, safe: 0.7 },
                    after: [0.55, 1.15], sway: 0.5, gen: 4, most: 80, daze: 0.35,
                    foe: { len: 42, half: 0.8, dmg: 7, kb: 150, self: 0.06 }, elite: { len: 80, half: 0.8, dmg: 16, kb: 220, self: 0.04 },
                    boss: { len: 130, half: 0.7, dmg: 40, kb: 280, self: 0.01, after: 1.6 }, bless: 10, heal: 3 },
          // Рубаха наизнанку: who puts his shirt on inside out will be beaten. `first` s after the omen, and `every` s after the last time, as soon as `need` foes are within `sees`, his shirt goes over his head (`turn` s, nothing touches him) and comes down
          // inside out for `on` s. All within `call` can't wait to cuff him (`rush` units a second faster). And everything goes the other way round: a cuff does not hurt but mends `heal` health (`cap` in all a time), not more than one in `gap` s from those who
          // stay as they are (elites busy with a spell, guardians, shots). `foe`: whoever touches him (`touch` past the two bodies) is inside out as well: back first, at `v`, it runs at the nearest of its own kind within `seek`, looks anew every `again` s, and
          // `bash`: cuffs it: `dmg` × the growth of the foes' health, `part` of its health, `kb`; one is cuffed no more than once in `every` s. `snap`: his shirt is right again, and so are they, with a crack. `crack`: he shakes the dust out of it, the wider the more he was cuffed:
          // `r` + `per` a cuff, `most` at most; `safe` s nothing hurts him. But what was foretold comes true: who ran away and was cuffed less than `due` times gets the rest from the shirt itself, `own` health each, and no dust flies. `elite`, `boss`: so much of their health
          inside: { first: 3, every: 15, need: 6, sees: 130, turn: 0.6, on: 4, due: 5, own: 2, call: 120, rush: 26, touch: 2, heal: 0.5, cap: 10, gap: 0.25, foe: { v: 95, seek: 80, again: 0.35 },
                    bash: { dmg: 10, part: 0.15, kb: 170, elite: 0.02, boss: 0.004, every: 0.5 }, snap: { dmg: 14, part: 0.5, kb: 150, elite: 0.1, daze: 0.8 }, crack: { r: 46, per: 1.6, most: 110, dmg: 10, part: 0.1, kb: 240, elite: 0.03, boss: 0.01, safe: 0.6 } },
          // Любит, не любит: a daisy answers whatever one asks it. `first` s after the omen, and `every` s after the last word has come true, as soon as `need` foes are within `sees`, a daisy opens in his hand (`grow` s) with `petals` of them
          // (from, to). As he runs they come off, one every `way` units (`run`: he runs if he is faster than that), each with its word, always in this order: loves, loves not, will spit, will kiss, will press to his heart, will send to the devil, and
          // round again. He stands still for `hold` s: that word comes true. The last petal does it by itself after `last` s, but only with `auto` of its strength. Every petal off adds `more` to it. All below times that strength
          // `love`: whoever is within `r` is smitten for `t` s (an elite for `elite` of it): stands, sighs, bites nobody. `hate`: everyone within `r` is offended: `dmg` × the growth of the foes' health, `part` of it, and flies off (`kb`). `spit`: `n` drops
          // `arc` rad apart fly into the thick of them, `len` units at `v`, `r` wide, through everybody. `kiss`: `heal` health, `coins` instead in «Без зелий». `hug`: for `t` s all within `r` are drawn to him at `v` up to `at` from him, and nothing hurts him; then
          // whoever is within `near` is squeezed and let go (`kb`). `devil`: a paw comes up after `wait` s for each of the `n` strongest within `reach` and takes it away. `elite`, `boss`: so much of their health
          daisy: { first: 3, every: 8, need: 6, sees: 130, grow: 0.6, petals: [7, 12], way: 34, run: 14, hold: 0.25, last: 0.6, auto: 0.6, more: 0.08,
                   love: { r: 92, t: 3, elite: 0.4 }, hate: { r: 88, dmg: 12, part: 0.18, kb: 280, elite: 0.05, boss: 0.01 }, spit: { n: 3, arc: 0.4, len: 170, v: 250, r: 13, dmg: 24, part: 0.4, kb: 130, elite: 0.1, boss: 0.02 }, kiss: { heal: 6, coins: 3 },
                   hug: { t: 0.7, r: 84, v: 130, at: 17, near: 40, dmg: 20, part: 0.4, kb: 180, elite: 0.14, boss: 0.02 }, devil: { n: 4, reach: 125, wait: 0.35, elite: 0.2, boss: 0.035 } },
          // Летал во сне: who flies in his dreams is growing. `first` s after the omen, and `every` s after the last dream has come true, as soon as `need` foes are within `sees`, he yawns (`yawn` s) and
          // drops off where he stands. He sleeps `t` s: nothing can wound him, his weapons doze too (`arms` of their pace), the foes come running to look at him and stand spellbound while it comes true, and the stick leads his dream-self, which flies over
          // the crowd at `speed`, not over `far` from the bed to a side and up or down, and leaves a starry way, a point every `step`. The dash wakes him sooner (after `early` s). He wakes, his dream rises
          // from the bed (`rise` s) as tall as the sky, and walks the whole way in its sleep, `pace` units a second, but not longer than `run` s: every foe within `w` of the way is struck once (`dmg` × the
          // growth of the foes' health and `part` of it) and thrown aside (`kb`), and doesn't know where it is for `daze` s; a footfall every `foot`. For `grace` s after it nothing hurts him either. `elite`, `boss`: so much of their health. For every `per` foes his health grows by `hp` for the rest of the run, by `cap` at most
          slumber: { first: 5, every: 12, need: 8, sees: 120, yawn: 1, t: 4, early: 0.6, speed: 118, far: [76, 100], step: 5, arms: 0.25, daze: 0.6, grace: 0.6, rise: 0.4, pace: 420, run: 1.3, w: 15, foot: 30,
                     dmg: 20, part: 0.5, kb: 130, elite: 0.12, boss: 0.025, per: 10, hp: 1, cap: 40 },
          // Орёл или решка: a coin found lying heads up brings luck. `first` s after the omen, and `every` s after the last toss is over, as soon as `need` foes are within `sees`, a big old coin
          // drops from the sky (`air` s) `ahead` of the way he runs, give or take `lean` rad, and spins there for `lie` s: each side is up for `side` s, and it takes `flip` s to turn over (picked up
          // then, it counts as the side that comes). Within `r` of it he picks it up, and the side is what he gets. If nobody does, it falls by itself with `weak` of the strength. The same side
          // `row` times running counts `more` times as much, and the count begins again. Heads: an eagle flies out of it, `rise` s, and stoops `n` times, one in `gap` s, from `high` above, on the
          // strongest elite or guardian within `sees` (not over `twice` times each), or where the crowd is thickest; `r` round it is struck (`dmg` × the growth of the foes' health and `part` of it).
          // Tails: a cage comes down (`fall` s) on the thickest knot within `far`, at least `clear` from him, `r` wide (`wide` times that when it counts double). Plain foes in it stay in for `hold` s,
          // bite nobody outside it, and every blow is worth `frail` more on them; whoever walks in between the bars doesn't get out either. Then it shuts (`shut` s) and strikes all it holds. `elite`, `boss`: so much of their health
          eagle: { first: 5, every: 7, need: 5, sees: 130, ahead: 48, lean: 0.7, air: 0.7, lie: 9.5, side: 1, flip: 0.24, r: 14, row: 3, more: 2, weak: 0.6, elite: 0.12, boss: 0.02,
                   bird: { rise: 0.7, n: 5, gap: 0.62, high: 46, past: 26, sees: 130, twice: 2, r: 26, dmg: 14, part: 0.3, kb: 90, daze: 0.8 },
                   cage: { fall: 0.5, r: 42, wide: 1.3, clear: 10, far: 72, hold: 4.5, frail: 0.35, shut: 0.35, dmg: 12, part: 0.35, kb: 70, daze: 1 } },
          // Упала вилка: a fork, a spoon or a knife has dropped from the table: a guest is on his way. `first` s after the omen, and `every` s after the last one is picked up, as soon as
          // `need` foes are within `sees`, one of them (the fork, then the spoon, then the knife), as big as a house, hangs over the field: its shadow runs `ahead` before the hero, the way
          // he runs, and swings round him as he turns (`turn` rad/s). Once he has stood still for `still` s (not within `ready` s of its coming) it falls where the shadow is; `hang` s after
          // its coming it falls by itself. Plain foes within `call` of its shadow run to see it (`run` a second), stop under it and stare up (`gape` s after it has passed): they bite nobody meanwhile. It is `fall` s on its way, lies for `lie` s, and a huge hand picks it up (`lift` s). `dmg` × the foes' health growth and `part` of their health (elites and
          // guardians only so much). The fork strikes within `r` and holds the `most` nearest plain ones on its tines, unhurt till they go up with it for good. The spoon rings: all within its `r` stand dazed. The
          // knife falls flat along the way he runs, `half` to each side of the middle and `w` wide, and throws them off to both sides. After the third the guest himself: `wait` s later his hand
          // sweeps the table from edge to edge (`v` a second, `w` to each side of the line where most of them are), pushes the plain ones before it (`dmg`, `part` as it meets them; `end` of their health as
          // they drop off the edge) and all crystals on its way fly to the hero. It leaves a honey-cake: within `r` of it he eats (`heal`) and finds `coins`, each `gold`; it lies for `t` s
          guest: { first: 5, every: 7, need: 5, sees: 130, ready: 0.6, still: 0.14, hang: 7, gape: 0.15, call: 85, run: 75, turn: 7, fall: 0.42, lie: 1.9, lift: 0.6, elite: 0.12, boss: 0.02,
                   fork: { ahead: 42, r: 30, dmg: 12, part: 0.3, kb: 40, most: 12, daze: 0.8 },
                   spoon: { ahead: 40, r: 54, dmg: 8, part: 0.18, kb: 50, daze: 2 },
                   knife: { ahead: 66, half: 56, w: 10, dmg: 16, part: 0.45, kb: 130, daze: 0.5 },
                   hand: { wait: 1.1, v: 230, w: 40, dmg: 8, part: 0.15, end: 0.5, kb: 140, daze: 1, most: 30 },
                   cake: { r: 16, air: 0.6, t: 16, heal: 20, coins: 3, gold: [2, 4] } },
          // Третьи петухи: evil may walk till the third cock-crow. `first` s after the omen, and `every` s after the last dawn is out, as soon as `need`
          // foes are within `sees`, a cock flies up at the edge of the screen and the sun with him (`rise` s), `side` rad to one side of the way the hero
          // runs (more or less than that by `lean`). He crows three times, `gap` s apart. The first crow lets the light in: it runs (`run` a second)
          // from that edge to a straight line `near` short of the hero; the second moves the line `step` on. No plain foe sets foot in the light: it
          // stops at the line. Whoever it falls upon (or who is more than `deep` within) stands blinded in it and burns: `sear.dmg` × the foes' health
          // growth every `sear.every` s (a guardian or the Lord × `boss`); an elite walks on in it, × `squint` pace, burning too. Shots burn up in it. If
          // the hero stands in the light at the third crow, it floods the whole field (`v` a second): `dmg` to everybody, × `pack` to those who were
          // within `thick` of the line, and `blind` s without steps, bites or spells (an elite × `elite`); the crystals it passes fly to him. If he
          // does not, the light goes out. `hold`: how long the day stands; `out`: the sun goes down again
          rooster: { first: 4, every: 20, need: 4, sees: 130, rise: 0.9, gap: 2.2, side: 1.2, lean: 0.7, near: 36, step: 30, run: 260, deep: 10, squint: 0.6,
                     boss: 0.5, elite: 0.5, sear: { dmg: 2, every: 0.6 }, flood: { v: 420, dmg: 10, pack: 2, thick: 26, blind: 1.6, kb: 60 }, hold: 0.6, out: 0.8 },
          // Журавлиный клин: `first` s after the omen, and `every` s after the last flock is gone (`again` s, if it was missed), `n` cranes come over in a
          // wedge, `gap` apart along it and `side` across, `high` above the ground. `pass`: at `speed`, more or less (± `spread` rad) the way he runs, from `from`
          // behind; their leader will pass `off` to the side of where he will be by then (`lead` of his run counted). His feet within `reach` of the
          // leader's shadow: «Колесом дорога!», and in `join` s they are round him in a ring (`r`, `squash` as deep as wide), `low` above the ground,
          // and wheel for `t` s, `turn` rad/s. `hit`: whoever a crane meets (`r`) is beaten back with its wings (`dmg` × the foes' health growth, `kb`,
          // `daze`), one foe no more often than every `again` s, a guardian or the Lord × `boss`; shots within `shot` of a crane are swept away.
          // `road`: in `form` s the wedge stands again, its leader `front` before him, turning with him, and rushes off for `t` s at `speed`: all it
          // covers (± `w`) are struck once for `dmg` and flung off to the sides, the crystals there fly to him
          crane: { first: 3, every: 16, again: 7, n: 7, gap: 15, side: 13, high: 46,
                   pass: { speed: 84, from: 200, off: 46, spread: 0.7, lead: 0.6, reach: 22 },
                   wheel: { t: 8, join: 0.8, r: 56, squash: 0.8, low: 12, turn: 2.8 },
                   hit: { r: 11, dmg: 14, kb: 85, daze: 0.3, again: 0.5, boss: 0.5, shot: 12 },
                   road: { form: 0.7, front: 26, t: 1.6, speed: 240, w: 14, dmg: 32, kb: 190, daze: 0.9 } },
          // Чёрная кошка: every `every` s (the first `first` s after the omen) a black cat runs across the screen between the
          // hero and the nearest foe: her path crosses the line to that foe `gap` from him (at 0.6 of the way when the foe is
          // nearer, never under `near`), from `edge` beyond one edge of the screen to as far beyond the other, at `speed`.
          // Her trail lies while she runs and `life` s more; a foe that steps within `w` of the part she has run stumbles
          // (stands `trip` s) and is jinxed for `jinx` s: every blow on it lands double. Each foe once a cat; the guardians and
          // the Lord, a vulture up in the sky and anything hidden or asleep are let be. The stumble sound at most once in `snd` s
          cat: { first: 2, every: 15, gap: 30, near: 18, edge: 10, speed: 110, life: 4, w: 4, trip: 0.5, jinx: 6, snd: 0.12 },
          // Место силы: `first` s after it is taken and then every `every` s a golden circle (radius `r`, squashed `flat`) lights
          // up `dist` from the hero, ahead of him while he runs (± `spread`); it stands `life` s (blinks the last `warn` s). His
          // feet inside: damage +`might`
          // Колесо года: from the moment it is taken the seasons turn every `span` s: spring (health back `regen` a second), summer
          // (damage +`might`), autumn (experience +`growth`), winter (the foes, not the guardians nor the Lord, × `chill` pace)
          year: { span: 40, regen: 1, might: 0.25, growth: 0.3, chill: 0.85 },
          place: { first: 4, every: 24, life: 14, warn: 3, dist: [40, 70], spread: 0.8, r: 22, flat: 0.62, might: 0.4, linger: 5 },
          // Россыпь: a crystal that has lain `ripe` s on the ground (and is not yet flying to the hero) glints; the first foe to
          // step on it (within `trip` + its own r) sets off a flash that strikes every foe within `r` (× area) for `dmg` (× might,
          // as any blow) and throws them back `kb`. The crystal stays where it lies, spent
          strew: { ripe: 5, trip: 3, r: 18, dmg: 20, kb: 40 } },   // Иней: `first` s after it is taken and then every `every` s frost runs out to `r` round the hero; foes in it are slowed `slow` s (a guardian or the Lord `boss` s)   // В гуще: +`step` damage for each foe within `r` of the hero (counted every `every` s), up to `cap`; the roar at most once in `cue` s   // Без царапины: every `every` s unhurt +`step` damage, up to `cap` steps; a wound takes them all   // Охотничий азарт: elites come at `every` of their gap; each one felled is a trophy, +`step` damage, `cap` of them count
  altar: { first: 150, every: 110, life: 50, r: 12, hold: 1.2, time: 25, need: 1.1, minNeed: 20, spawnMul: 1.4, coins: 6, coin: [4, 7] },
  // Вызов дня: one hero, map, challenge and seed per date, the same on every device.
  // The first daily run of the day earns `bonus` × gold; the mode opens after a record of `unlock` seconds.
  daily: { bonus: 1.5, unlock: 60 },
};

// Weapons. `levels[i]` is applied when the weapon reaches level i + 2.
const WEAPONS = {
  bolt: {
    name: 'Чародейская стрела', icon: 'iBolt', max: 7,
    desc: 'Сама летит в ближайшего врага.',
    base: { dmg: 10, cd: 1.0, speed: 170, count: 1, pierce: 1 },
    levels: [
      { text: '+1 стрела', mod: { count: 1 } },
      { text: '+5 урона', mod: { dmg: 5 } },
      { text: 'Перезарядка быстрее на 20%', mod: { cd: -0.2 } },
      { text: '+1 стрела, пробивает ещё одного врага', mod: { count: 1, pierce: 1 } },
      { text: '+8 урона', mod: { dmg: 8 } },
      { text: '+2 стрелы', mod: { count: 2 } },
    ],
  },
  orbit: {
    name: 'Рунные клинки', icon: 'iOrbit', max: 6,
    desc: 'Клинки кружат вокруг героя и режут всех рядом, а раз в пару секунд разлетаются широким кругом и возвращаются.',
    base: { dmg: 14, count: 2, radius: 24, spin: 3.2, hitCd: 0.45 },
    levels: [
      { text: '+1 клинок', mod: { count: 1 } },
      { text: '+6 урона', mod: { dmg: 6 } },
      { text: 'Радиус больше на 25%', mod: { radius: 6 } },
      { text: '+1 клинок', mod: { count: 1 } },
      { text: '+1 клинок и +8 урона', mod: { count: 1, dmg: 8 } },
    ],
  },
  aura: {
    name: 'Святое пламя', icon: 'iAura', max: 6,
    desc: 'Огненный круг жжёт врагов вокруг и поджигает их. Сгоревший враг перекидывает огонь на соседей.',
    base: { dmg: 9, radius: 28, tick: 0.5, burn: 2, flares: 0 },   // `flares`: tongues of flame that lash out past the circle
    levels: [
      { text: 'Круг шире', mod: { radius: 5 } },
      { text: '+4 урона', mod: { dmg: 4 } },
      { text: 'Жжёт чаще', mod: { tick: -0.1 } },
      { text: 'Круг шире', mod: { radius: 6 } },
      { text: '+5 урона, круг шире, и раз в секунду пламя хлещет языком за круг', mod: { dmg: 5, radius: 5, flares: 1 } },
    ],
  },
  lightning: {
    name: 'Гнев небес', icon: 'iZap', max: 6,
    desc: 'Молнии бьют случайных врагов на экране.',
    base: { dmg: 22, cd: 2.4, count: 2, splash: 12 },
    levels: [
      { text: '+1 молния', mod: { count: 1 } },
      { text: '+10 урона', mod: { dmg: 10 } },
      { text: 'Перезарядка быстрее', mod: { cd: -0.4 } },
      { text: '+2 молнии', mod: { count: 2 } },
      { text: '+10 урона, взрыв шире', mod: { dmg: 10, splash: 8 } },
    ],
  },
  axe: {
    name: 'Метательный топор', icon: 'iAxe', max: 6,
    desc: 'Летит дугой вверх и прорубает всех на пути.',
    base: { dmg: 20, cd: 1.7, count: 1 },
    levels: [
      { text: '+1 топор', mod: { count: 1 } },
      { text: '+10 урона', mod: { dmg: 10 } },
      { text: 'Перезарядка быстрее', mod: { cd: -0.3 } },
      { text: '+1 топор', mod: { count: 1 } },
      { text: '+15 урона', mod: { dmg: 15 } },
    ],
  },

  spear: {
    name: 'Ледяное копьё', icon: 'iSpear', max: 6,
    desc: 'Летит туда, куда идёшь, пронзает всех и замедляет.',
    base: { dmg: 12, cd: 1.3, speed: 230, count: 1, slow: 0.8, size: 1 },
    levels: [
      { text: '+1 копьё', mod: { count: 1 } },
      { text: '+7 урона', mod: { dmg: 7 } },
      { text: 'Перезарядка быстрее', mod: { cd: -0.25 } },
      { text: '+1 копьё, замедляет дольше', mod: { count: 1, slow: 0.4 } },
      { text: '+12 урона, копья крупнее', mod: { dmg: 12, size: 0.3 } },
    ],
  },
  thorns: {
    name: 'Терновник', icon: 'iThorns', max: 6,
    desc: 'Под врагами вырастают колючие заросли: ранят и держат.',
    base: { dmg: 4, cd: 2.6, count: 1, radius: 12, life: 2.5 },
    levels: [
      { text: '+1 заросль', mod: { count: 1 } },
      { text: '+3 урона', mod: { dmg: 3 } },
      { text: 'Заросли шире', mod: { radius: 3 } },
      { text: '+1 заросль, растут дольше', mod: { count: 1, life: 1 } },
      { text: '+4 урона', mod: { dmg: 4 } },
    ],
  },
  sickle: {
    name: 'Лунный серп', icon: 'iSickle', max: 6,
    desc: 'Летит к врагу, разворачивается и возвращается: режет всех и туда, и обратно.',
    base: { dmg: 14, cd: 1.6, count: 1, range: 70, speed: 150, size: 1 },
    levels: [
      { text: '+1 серп', mod: { count: 1 } },
      { text: '+8 урона', mod: { dmg: 8 } },
      { text: 'Летит дальше', mod: { range: 20 } },
      { text: 'Перезарядка быстрее', mod: { cd: -0.3 } },
      { text: '+1 серп и +10 урона', mod: { count: 1, dmg: 10 } },
    ],
  },
  // a war hammer: when a foe comes within reach, the hero raises it and brings it down on the ground in front of
  // them, hurting and knocking back everyone in a circle. Few hits but heavy ones, so rusty plate barely blunts it
  hammer: {
    name: 'Боевой молот', icon: 'iHammer', kind: 'hammer', max: 6,
    desc: 'Тяжёлый удар оземь перед героем бьёт и отбрасывает всех в круге, а волна от удара задевает и тех, кто дальше. Броня его почти не держит.',
    base: { dmg: 44, cd: 1.6, radius: 20, reach: 16, count: 1, knock: 110 },
    levels: [
      { text: '+12 урона', mod: { dmg: 12 } },
      { text: 'Круг удара шире', mod: { radius: 5 } },
      { text: 'Перезарядка быстрее', mod: { cd: -0.4 } },
      { text: 'Бьёт ещё и за спину', mod: { count: 1 } },
      { text: '+20 урона, круг шире', mod: { dmg: 20, radius: 4 } },
    ],
  },
  // a spirit wolf runs down enemies within `range` of the hero and bites, one bite per `cd` seconds;
  // with no prey about it trots at the hero's side
  spirit: {
    name: 'Дух-волк', icon: 'iSpirit', kind: 'familiar', max: 6,
    desc: 'Призрачный волк сам бегает за врагами рядом с тобой и кусает их.',
    base: { dmg: 20, cd: 0.7, count: 1, range: 80, speed: 110 },
    levels: [
      { text: '+10 урона', mod: { dmg: 10 } },
      { text: '+1 волк', mod: { count: 1 } },
      { text: 'Кусает чаще', mod: { cd: -0.15 } },
      { text: '+12 урона, бегает дальше', mod: { dmg: 12, range: 20 } },
      { text: '+1 волк', mod: { count: 1 } },
    ],
  },
  // a rune traced on the ground under the hero: it arms after `arm` s and bursts when a foe steps on it, hurting
  // everyone within `radius`. Foes chase the hero, so a hero on the move leaves a trail of them behind. `count`
  // runes lie on the ground at once (a new one wipes out the oldest), never two on the same spot
  rune: {
    name: 'Руна-ловушка', icon: 'iRune', kind: 'rune', max: 6,
    desc: 'Под ногами героя остаётся руна и манит к себе врагов поблизости. Наступит враг, и она взорвётся, раня всех вокруг.',
    base: { dmg: 36, cd: 0.8, count: 5, radius: 22, life: 10, arm: 0.4, charges: 1 },
    levels: [
      { text: '+10 урона', mod: { dmg: 10 } },
      { text: '+1 руна на земле', mod: { count: 1 } },
      { text: 'Взрыв шире', mod: { radius: 4 } },
      { text: 'Чертит быстрее', mod: { cd: -0.25 } },
      { text: '+14 урона, взрыв шире', mod: { dmg: 14, radius: 2 } },
    ],
  },
  // a crystal hovering at the hero's head: every `cd` s it finds the arc `sweep` wide with the most foes within `len`
  // and draws a beam of light `width` wide across it over `dur` s. Everyone the beam passes over is hurt once a sweep.
  // `count` beams take the next best arcs
  prism: {
    name: 'Кристальная призма', icon: 'iPrism', kind: 'prism', max: 6,
    desc: 'Кристалл над головой героя бьёт лучом света туда, где врагов больше всего, и проводит им по толпе. Луч прошивает всех на пути.',
    base: { dmg: 20, cd: 1.9, count: 1, len: 110, width: 6, sweep: 0.5, dur: 0.3 },
    levels: [
      { text: '+7 урона', mod: { dmg: 7 } },
      { text: 'Луч длиннее и шире', mod: { len: 20, width: 2 } },
      { text: 'Перезарядка быстрее', mod: { cd: -0.3 } },
      { text: '+1 луч', mod: { count: 1 } },
      { text: '+11 урона, луч шире', mod: { dmg: 11, width: 2, sweep: 0.15 } },
    ],
  },
  // a stone idol set down beside the hero: it stands `life` s and every `rate` s throws a stone dart at the foe nearest
  // to it within `range`. It stays where it was put, so it guards a spot: the hero who circles back past his idols
  // gets the most out of them. `count` idols go down each time, every `cd` s
  idol: {
    name: 'Сторожевой идол', icon: 'iIdol', kind: 'idol', max: 6,
    desc: 'Герой ставит на землю каменного идола. Пока идол стоит, он сам мечет каменные дротики в ближайших врагов.',
    base: { dmg: 9, cd: 4, count: 1, life: 6, rate: 0.6, range: 90, speed: 200, fan: 1 },
    levels: [
      { text: '+1 идол', mod: { count: 1 } },
      { text: '+5 урона', mod: { dmg: 5 } },
      { text: 'Мечет чаще', mod: { rate: -0.15 } },
      { text: 'Стоит дольше', mod: { life: 3 } },
      { text: '+1 идол и +6 урона', mod: { count: 1, dmg: 6 } },
    ],
  },
  // Звёздная поступь: while the hero walks, a star is left on the ground every `gap` of his way; it shines `life` s and
  // stings a foe standing on it (within `r`) for `dmg`, once every `tick` s per foe however many stars he treads.
  // Standing still lays none: it pays the hero who keeps moving and leads the chase along his own trail.
  // `rows`: stars laid side by side across the way (Зеркало-двойник adds a row)
  stride: {
    name: 'Звёздная поступь', icon: 'iStride', kind: 'trail', max: 6,
    desc: 'За идущим героем остаётся тропа из звёзд. Враг на ней получает урон. Кто стоит на месте, тропы не оставляет.',
    base: { dmg: 9, tick: 0.4, life: 3, r: 10, gap: 6, rows: 1 },
    levels: [
      { text: '+5 урона', mod: { dmg: 5 } },
      { text: 'Звёзды горят дольше', mod: { life: 1.2 } },
      { text: 'Тропа шире', mod: { r: 2.5 } },
      { text: 'Жалит чаще', mod: { tick: -0.1 } },
      { text: '+7 урона, тропа шире', mod: { dmg: 7, r: 1.5 } },
    ],
  },
  // Праща: a stone flies at the nearest foe and, striking it, hops on to the nearest foe within `hop` (× area) it has not
  // struck yet, `bounces` times. Good against a crowd spread thin, where a straight shot finds one foe at a time
  sling: {
    name: 'Праща', icon: 'iSling', kind: 'sling', max: 6,
    desc: 'Камень летит в ближайшего врага и отскакивает от него к следующему.',
    base: { dmg: 14, cd: 1.4, count: 1, bounces: 2, hop: 55, speed: 210 },
    levels: [
      { text: '+1 отскок', mod: { bounces: 1 } },
      { text: '+8 урона', mod: { dmg: 8 } },
      { text: '+1 камень', mod: { count: 1 } },
      { text: 'Бросает чаще', mod: { cd: -0.3 } },
      { text: '+2 отскока и +10 урона', mod: { bounces: 2, dmg: 10 } },
    ],
  },
  // Ветряной оберег: every `cd` s (once a foe or a foe's shot is near) a ring of wind runs out from the hero to `r` in
  // `dur` s: it blows away every foe's shot it meets (one in flight, not a ground patch), strikes each foe once and pushes
  // it back by `kb`. No count, so the mirror gives it nothing; the area stat widens the ring
  gust: {
    name: 'Ветряной оберег', icon: 'iGust', kind: 'gust', max: 7,
    desc: 'Кольцо ветра расходится от героя: сдувает вражеские выстрелы, ранит и отталкивает врагов.',
    base: { dmg: 18, cd: 2.4, r: 40, dur: 0.35, kb: 60 },
    levels: [
      { text: '+8 урона', mod: { dmg: 8 } },
      { text: 'Кольцо шире на 20%', mod: { r: 8 } },
      { text: 'Порывы чаще', mod: { cd: -0.4 } },
      { text: '+10 урона, отталкивает сильнее', mod: { dmg: 10, kb: 30 } },
      { text: 'Кольцо шире на 20%', mod: { r: 8 } },
      { text: '+14 урона, порывы чаще', mod: { dmg: 14, cd: -0.4 } },
    ],
  },
  // Сумеречный омут: every `cd` s `count` pools of dusk open on the ground where the foes stand thickest (on a foe within
  // `range` of the hero and on screen, the one with the most others round it; never two on one spot). For `life` s each
  // drags the foes within `r` toward its middle, `pull` at the middle and less toward the rim (guardians, the Lord and
  // the stone heads stand fast), and stings them for `dmg` every `tick` s; then it closes with a burst of `burst` on
  // everyone in it. It herds a crowd together for the other weapons to mow down
  well: {
    name: 'Сумеречный омут', icon: 'iWell', kind: 'well', max: 6,
    desc: 'Там, где врагов гуще всего, открывается тёмный омут. Он стягивает врагов к середине и жалит, а потом схлопывается со взрывом.',
    base: { dmg: 5, tick: 0.4, cd: 3.4, count: 1, r: 32, life: 2.6, pull: 70, burst: 30, range: 110 },
    levels: [
      { text: '+12 к взрыву', mod: { burst: 12 } },
      { text: 'Омут шире', mod: { r: 6 } },
      { text: 'Открывается чаще', mod: { cd: -0.8 } },
      { text: '+1 омут', mod: { count: 1 } },
      { text: '+18 к взрыву, жалит сильнее', mod: { burst: 18, dmg: 3 } },
    ],
  },
  // Цепной кистень: a spiked iron ball on a chain the hero whirls round him (FLAIL in core.js has the swing). It strikes
  // every foe it sweeps through, once a pass; harder the faster it flies over the ground, so running with the swing
  // makes it hit harder and against it softer. `len` the chain, `spin` the turn (rad/s, quicker with the cooldown
  // stat), `r` the ball. More balls (`count`, the mirror too) share the circle evenly
  flail: {
    name: 'Цепной кистень', icon: 'iFlail', kind: 'flail', max: 6,
    desc: 'Шипастый шар на цепи кружит вокруг героя и сшибает врагов. Чем быстрее летит шар, тем сильнее бьёт: на бегу хлещет по тем, кто впереди.',
    base: { dmg: 26, count: 1, len: 32, spin: 4.2, r: 7, kb: 80 },
    levels: [
      { text: '+8 урона', mod: { dmg: 8 } },
      { text: 'Цепь длиннее', mod: { len: 6 } },
      { text: '+1 шар', mod: { count: 1 } },
      { text: 'Кружит быстрее, +8 урона', mod: { spin: 0.8, dmg: 8 } },
      { text: '+1 шар и +10 урона', mod: { count: 1, dmg: 10 } },
    ],
  },
  // Жадная лоза: thorny shoots spring from the hero's hand to the nearest foes within `range` (Знак ловчего's quarry
  // first; a big foe can take more than one when nobody else is near) and hold on, growing out in `grow` s. Every
  // `tick` s (quicker with the cooldown stat) each one drinks: `dmg` to its foe and `sip` health back to the hero, at
  // most `cap` a second from all of them. A held foe wades (slowed; a boss doesn't). A shoot lets go when its foe falls
  // or pulls farther than `snap`, and grows again after `rest` s. `count` shoots (the mirror too)
  vine: {
    name: 'Жадная лоза', icon: 'iVine', kind: 'vine', max: 6,
    desc: 'Колючие побеги впиваются в ближайших врагов и держат их. Каждый глоток ранит врага и лечит героя.',
    base: { dmg: 7, tick: 0.5, count: 1, range: 70, snap: 95, sip: 0.2, cap: 1.5, grow: 0.25, rest: 0.6 },
    levels: [
      { text: '+1 побег', mod: { count: 1 } },
      { text: '+3 урона, пьёт больше', mod: { dmg: 3, sip: 0.1 } },
      { text: 'Тянется дальше', mod: { range: 20, snap: 20 } },
      { text: '+1 побег', mod: { count: 1 } },
      { text: '+5 урона, пьёт чаще', mod: { dmg: 5, tick: -0.1 } },
    ],
  },
  // Зеркальный диск: a polished disc flung at the nearest foe (fanned out when there are several). It glances off the
  // edges of the view and cuts whatever it passes, each foe at most every 0.4 s; every glance speeds it up (DISC in
  // core.js) and after `life` s it fades. Size × area, life × duration
  disc: {
    name: 'Зеркальный диск', icon: 'iDisc', kind: 'disc', max: 6,
    desc: 'Блестящий диск летит к врагу и отскакивает от краёв экрана, рассекая всех на пути. С каждым отскоком летит быстрее.',
    base: { dmg: 10, cd: 3.5, count: 1, speed: 150, life: 4, size: 1 },
    levels: [
      { text: '+1 диск', mod: { count: 1 } },
      { text: '+5 урона', mod: { dmg: 5 } },
      { text: 'Летает дольше', mod: { life: 1.5 } },
      { text: '+1 диск', mod: { count: 1 } },
      { text: '+7 урона, диски крупнее', mod: { dmg: 7, size: 0.3 } },
    ],
  },
  // Пчелиный рой: `count` bees hover round the hero on a loose ring (`ring` out). When its `cd` is up, each darts at a foe
  // within `range` of the hero (the one nearest to it, two never on one), stings it for `dmg`, leaps on to `hop` more foes
  // within `hopR` of it and flies back to the ring at `speed`; on the way back it stings nothing. Range × area.
  // A first version (one sting a flight, 9 a sting, rest 1.1 s) dealt 55 a second while held, 20th of 21 weapons;
  // two stings a flight at 10 → 20 dealt 90, 14th; 12 → 24 about 100, 15th (forest 96: 54 wins, 61 before)
  bees: {
    name: 'Пчелиный рой', icon: 'iBees', kind: 'bees', max: 6,
    desc: 'Пчёлы кружат вокруг тебя и бросаются на врагов рядом: каждая жалит двоих и возвращается.',
    base: { dmg: 12, cd: 0.6, count: 3, range: 70, speed: 230, ring: 18, hop: 1, hopR: 34 },
    levels: [
      { text: '+1 пчела', mod: { count: 1 } },
      { text: '+5 урона', mod: { dmg: 5 } },
      { text: 'Бросаются чаще', mod: { cd: -0.2 } },
      { text: '+1 пчела', mod: { count: 1 } },
      { text: '+7 урона, летают дальше', mod: { dmg: 7, range: 25 } },
    ],
  },
  // Гриб-пылевик (C175), the first poison: every `cd` s the hero squeezes the puffball at the nearest foe within `range`
  // (× area) and spores burst out in a cone of half-angle `arc` that far. Each foe in it takes `dmg` and a layer of poison,
  // up to `stacks` layers; every layer eats `tox` a second (ticks every POISON.every s) until `dur` s after the last cloud
  // that reached it. `count` clouds (Зеркало-двойник adds one), each at the nearest foe outside the clouds already aimed.
  // A first version (dmg 4, cd 1.8, range 64, arc 0.5, tox 5 a layer, dur 4) dealt 33 a second while held, last of 22, and
  // the bot won 2 of the 10 forest runs it took it in (forest 96: 47 wins, 60 without it in the deck). Range was the
  // trouble: the bot keeps the foes off. Forest 48 with it from the start: range 70 and dmg 10, tox 10 dealt 122 a second
  // (28 wins), range 90 203 (35), range 90 with dmg 14, tox 16 261 (39)
  spores: {
    name: 'Гриб-пылевик', icon: 'iSpores', kind: 'spores', max: 6,
    desc: 'Гриб пыхает облаком спор в сторону ближайшего врага. Каждое облако добавляет яда, и отравленные враги тают на глазах.',
    base: { dmg: 10, cd: 1.4, count: 1, range: 90, arc: 0.6, stacks: 3, tox: 10, dur: 3.5 },
    levels: [
      { text: '+1 слой яда', mod: { stacks: 1 } },
      { text: 'Яд сильнее', mod: { tox: 4 } },
      { text: 'Облако шире и дальше', mod: { arc: 0.15, range: 12 } },
      { text: '+1 облако', mod: { count: 1 } },
      { text: '+1 слой яда, яд сильнее', mod: { stacks: 1, tox: 4 } },
    ],
  },
  // Фонарь душ (C187), the first weapon fed by kills: a lantern hangs over the hero's back shoulder, and every foe that falls
  // within `reach` (× area) of the hero, to any blow, gives it a soul, up to `cap`. Every `cd` s, once a foe is within
  // `range`, it lets out `count` flames and every soul it holds as pale fires that home on the foes (`speed`, `pierce`).
  // Its own flames feed it too, so in a thick crowd the volleys swell. Зеркало-двойник adds a flame to each volley
  souls: {
    name: 'Фонарь душ', icon: 'iSouls', kind: 'souls', max: 6,
    desc: 'Враг, павший рядом с тобой, отдаёт душу фонарю за плечом. Фонарь выпускает души огоньками, и те сами находят врагов.',
    base: { dmg: 12, cd: 1.5, count: 1, cap: 4, reach: 100, range: 130, speed: 115, pierce: 1 },
    levels: [
      { text: '+2 души в залпе', mod: { cap: 2 } },
      { text: '+5 урона', mod: { dmg: 5 } },
      { text: 'Залп чаще', mod: { cd: -0.3 } },
      { text: '+1 огонёк', mod: { count: 1 } },
      { text: '+7 урона, +2 души', mod: { dmg: 7, cap: 2 } },
    ],
  },
  // Серебряная нить (C193), the first weapon of lines: every `cd` s, once a foe is within `range`, the hero throws a silver
  // peg out `THREAD.ring` from him, to one side or the other of the nearest foe, by turns; he keeps `count` pegs (the oldest
  // goes), each for `life` s (× Янтарная слеза's dur). Each peg is tied to the next, and the last to the first once three
  // stand, by a thread no longer than `span` (× area). A foe that touches a thread makes it ring: every foe touching it
  // takes `dmg`, is slowed for `slow` s and thrown `kb` off it, and that thread rests `twang` s. Зеркало-двойник: a peg more.
  // First tried at dmg 14, rest 0.6, threads 3 thick: 74 dps, and --give thread:1 won 24 of 48 against 36 plain; now 98 dps, 32
  thread: {
    name: 'Серебряная нить', icon: 'iThread', kind: 'thread', max: 6,
    desc: 'Герой втыкает в землю серебряные колышки, и между ними натягивается нить. Враг заденет нить, и она звенит: ранит и замедляет всех, кто её касается.',
    base: { dmg: 22, cd: 1.3, count: 3, life: 7, span: 110, range: 140, twang: 0.45, slow: 0.8, kb: 20 },
    levels: [
      { text: '+1 колышек', mod: { count: 1 } },
      { text: '+7 урона', mod: { dmg: 7 } },
      { text: 'Нить звенит чаще', mod: { twang: -0.1 } },
      { text: '+1 колышек, нить длиннее', mod: { count: 1, span: 30 } },
      { text: '+9 урона', mod: { dmg: 9 } },
    ],
  },
  // Чёрный ворон: `count` ravens circle over the hero; each, every `cd` s, dives at `speed` on the most wounded foe
  // within `range` of the hero (the least health for its size; among the untouched, the nearest), pecks it for `dmg` and
  // finishes a plain foe (not an elite or a guardian) left with no more than `execute`% of its health, then goes on to the
  // next prey. The crystal it knocks out of a foe flies to the hero. A first draft that flew back to the hero after every
  // peck and carried the crystal (dmg 26, cd 1.5, speed 200) dealt 11 a second: forest 48 with it from the start 16 wins, 24 without;
  // hunting on with dmg 30, cd 0.9, speed 240: 50 a second, 21 wins vs 23
  raven: {
    name: 'Чёрный ворон', icon: 'iRaven', kind: 'raven', max: 6,
    desc: 'Ворон кружит над тобой и бросается на самого израненного врага рядом. Слабого добивает сразу, а кристалл с него отправляет тебе.',
    base: { dmg: 32, cd: 0.8, count: 1, execute: 15, speed: 300, range: 150 },
    levels: [
      { text: '+1 ворон', mod: { count: 1 } },
      { text: '+8 урона', mod: { dmg: 8 } },
      { text: 'Бросается чаще', mod: { cd: -0.2 } },
      { text: 'Добивает крепче', mod: { execute: 7 } },
      { text: '+1 ворон, +8 урона', mod: { count: 1, dmg: 8 } },
    ],
  },
  // Воздушный змей (C211): a paper kite on a string `len` long (× area) flies out over the nearest foe within `len` × 1.35
  // and sways across the crowd there; with nobody near it trails behind the running hero, and over a standing one the wind
  // takes it round (KITE in core.js has the flight). Every foe the string or the kite touches takes `dmg` and is pushed
  // `kb` away from the hero, each foe no sooner than `rehit` s (× the cooldown stat) after its last cut. More kites
  // (`count`, the mirror too) fly fanned out
  kite: {
    name: 'Воздушный змей', icon: 'iKite', kind: 'kite', max: 6,
    desc: 'Бумажный змей на длинной нитке летит туда, где ближе всего враги, и кружит над ними. Нитка и змей режут всех, кого заденут.',
    base: { dmg: 20, count: 1, len: 80, rehit: 0.5, kb: 30 },
    levels: [
      { text: '+6 урона', mod: { dmg: 6 } },
      { text: 'Нитка длиннее', mod: { len: 14 } },
      { text: '+1 змей', mod: { count: 1 } },
      { text: 'Режет чаще, +6 урона', mod: { rehit: -0.12, dmg: 6 } },
      { text: '+1 змей и +8 урона', mod: { count: 1, dmg: 8 } },
    ],
  },
  // Частокол (C222): every `cd` s (× the cooldown stat) a row of `count` sharpened stakes, `gap` apart (× area), bursts up
  // out of the ground across the way of the nearest walker within `reach` (× area), right under its feet, square to the
  // line from the hero; with no walker near, `back` behind a running hero, across the way he came (a standing hero waits).
  // A walker the stakes come up under is run through (`rise` × `dmg`) and thrown out on the far side. The row stands
  // `life` s (× duration). Walkers can't pass between stakes standing side by side: they slide along the row and go
  // round its ends (bats, gnats, spirits and divers pass over; a guardian or the Lord tramples a stake flat). A walker
  // pressing on the row takes `dmg` from the nearest stake and is pushed back `kb`, no sooner than `rehit` s (× the
  // cooldown stat) after its last wound; each wound costs that stake one of its `wear`, and a worn stake breaks and
  // leaves a gap. The hero walks through his own stakes. STAKE in core.js has the rest
  stakes: {
    name: 'Частокол', icon: 'iStakes', kind: 'stakes', max: 6,
    desc: 'Ряд острых кольев пробивается из земли под ближайшими врагами и встаёт стеной. Кого проткнул, того отбрасывает; кто давит на частокол, ранится о колья и обходит его.',
    base: { dmg: 14, cd: 2.5, count: 5, life: 5, wear: 6, rehit: 0.5, back: 30, gap: 8, kb: 20, reach: 110, rise: 2 },
    levels: [
      { text: '+5 урона', mod: { dmg: 5 } },
      { text: '+2 кола', mod: { count: 2 } },
      { text: 'Встаёт чаще, колья крепче', mod: { cd: -0.5, wear: 3 } },
      { text: '+5 урона, протыкает сильнее', mod: { dmg: 5, rise: 0.5 } },
      { text: '+2 кола и +5 урона', mod: { count: 2, dmg: 5 } },
    ],
  },
  // Зачарованные пузыри (C228): every `cd` s (× the cooldown stat) `count` bubbles float out from the hero, each after one of
  // the nearest foes within `range` (× area), at `speed`, weaving, steering after it; a bubble lasts `life` s and is `r`
  // across (× area). The first foe it touches is caught if it is a plain walker no bigger than `big`: it hangs in the
  // bubble `hold` s (× duration), out of the fight (it neither steps nor bites), and every `tick` s the bubble squeezes it
  // for `sq` × `dmg`. Then the bubble bursts: `dmg` to the foe, who drops dazed `daze` s, and `spl` × `dmg` splashes every
  // plain foe within `splash` (× area). Any other blow on the caught foe (a weapon, a splash) bursts it at once, and so
  // does its death: a foe held out of reach cost the hero more than it gave (C228: 11 wins of 48 vs 23). A guardian, an
  // elite, a big foe or a prop bursts it on touch (the same blow and splash). A bubble whose foe is gone turns after the
  // nearest free one. BUBBLE in core.js has the rest
  bubble: {
    name: 'Зачарованные пузыри', icon: 'iBubble', kind: 'bubble', max: 6,
    desc: 'Пузыри плывут к ближайшим врагам. Пойманный враг повисает в пузыре: не ходит и не кусает. Пузырь лопается со временем или от удара, враг падает раненым, а брызги задевают соседей.',
    base: { dmg: 24, cd: 2, count: 2, speed: 52, range: 150, life: 3.2, r: 5, big: 9, hold: 1.6, tick: 0.4, sq: 0.25, daze: 0.5, splash: 20, spl: 0.6 },
    levels: [
      { text: '+1 пузырь', mod: { count: 1 } },
      { text: '+6 урона', mod: { dmg: 6 } },
      { text: 'Держит дольше, брызги шире', mod: { hold: 0.4, splash: 4 } },
      { text: '+1 пузырь и +4 урона', mod: { count: 1, dmg: 4 } },
      { text: 'Пузыри чаще, +6 урона', mod: { cd: -0.5, dmg: 6 } },
    ],
  },
  // Аркан: every `cd` s the hero ropes the `count` nearest plain walking foes within `reach` (no bigger than `big`, no elite
  // or guardian): the rope flies out in `pull` s, then the foe is swung up and thrown `toss` further out along the line from
  // the hero, `air` s in the air (out of reach all the while). It lands for `dmg`; every foe in the ring `r` (flattened by
  // `flat`) round where it lands takes `spl` of that and is knocked out of the ring; all of them are dazed `daze` s. It
  // always lands in sight, `edge` inside the screen's edge; the crystals of foes the fall kills fly to the hero. Forest 48
  // --give lasso:1: 26 and 19 (--seed0 48) wins vs plain 21 / 18, 156 / 133 dps. Without the crystals coming back 17 / 20:
  // they fell 50 steps back in the crowd and the flee bot lost them
  lasso: {
    name: 'Аркан', icon: 'iLasso', kind: 'lasso', max: 6,
    desc: 'Петля ловит ближнего врага, и герой швыряет его назад, в толпу. Брошенный ранен, а там, где он упал, ранены и оглушены все вокруг.',
    base: { dmg: 40, cd: 1.6, count: 1, reach: 110, big: 9, pull: 0.18, toss: 50, air: 0.5, r: 24, flat: 0.62, spl: 0.8, daze: 0.6, edge: 14 },
    levels: [
      { text: '+10 урона', mod: { dmg: 10 } },
      { text: 'Бросает дальше, круг шире', mod: { toss: 12, r: 4 } },
      { text: '+1 аркан', mod: { count: 1 } },
      { text: '+12 урона, арканы чаще', mod: { dmg: 12, cd: -0.3 } },
      { text: '+1 аркан и +10 урона', mod: { count: 1, dmg: 10 } },
    ],
  },
  // Гранёный венец: a crown of cut crystal over the hero's head, fed by his own collecting (no cooldown of its own). Every
  // crystal of experience he picks up comes out of it again as `count` cut shards (a green one as count + 1, a red one as
  // count + 2), `spread` rad apart, flying out the way the crystal came in (turned to the nearest foe within 0.6 rad of it,
  // CROWN.cone in core.js) at `speed` for `range` and striking `pierce` foes for `dmg` each. They leave the crown one every
  // `gap` s; at most `queue` wait their turn, the rest are lost. Forest 48 --give crown:1: 21 and 30 (--seed0 48) wins vs
  // plain 22 / 18, 198–321 dps; ~4 500 crystals a run, 0.85 foes a shard; over half the shards are lost to a full queue
  // when a magnet brings hundreds of crystals at once
  crown: {
    name: 'Гранёный венец', icon: 'iCrown', kind: 'crown', max: 6,
    desc: 'Каждый подобранный кристалл опыта вылетает из венца гранёным осколком обратно, к врагам в той стороне, откуда прилетел, и прошивает их. Зелёный кристалл даёт два осколка, красный три.',
    base: { dmg: 12, count: 1, pierce: 2, speed: 240, range: 140, gap: 0.05, queue: 24, spread: 0.22 },
    levels: [
      { text: '+5 урона', mod: { dmg: 5 } },
      { text: 'Пробивает ещё одного и летит дальше', mod: { pierce: 1, range: 20 } },
      { text: '+6 урона', mod: { dmg: 6 } },
      { text: '+1 осколок с каждого кристалла', mod: { count: 1 } },
      { text: '+8 урона, пробивает ещё одного', mod: { dmg: 8, pierce: 1 } },
    ],
  },
  // Колдовская свирель: every `cd` s the hero plays, and the `count` nearest plain foes within `range` (no bigger than `big`,
  // no elite or guardian, none busy at a deed of its own) fall under the spell for `spell` s: such a foe turns on its own
  // kind. It goes for the nearest foe not under the spell within `seek` (at `rush` × its pace, at least PIPE.min) and bites
  // it every `rate` s for `dmg` (the pipe's blow, with might and crits); it bites the hero nobody. Its spell over, it stands
  // dazed a moment. Every weapon still strikes it: it is a foe all the same
  pipe: {
    name: 'Колдовская свирель', icon: 'iPipe', kind: 'pipe', max: 6,
    desc: 'Свирель зачаровывает ближнего врага, и он бросается на своих: кусает соседей, а тебя не трогает. Чары проходят через несколько секунд.',
    base: { dmg: 24, cd: 3, count: 1, range: 100, spell: 4, rate: 0.4, big: 9, seek: 90, rush: 1.3 },
    levels: [
      { text: '+1 зачарованный', mod: { count: 1 } },
      { text: '+5 урона', mod: { dmg: 5 } },
      { text: 'Чары держатся на секунду дольше', mod: { spell: 1 } },
      { text: '+1 зачарованный, играет чаще', mod: { count: 1, cd: -0.5 } },
      { text: '+6 урона, +1 зачарованный', mod: { dmg: 6, count: 1 } },
    ],
  },
  // Перекати-поле: every `cd` s `count` dry bushes roll out from the hero, one at each of the nearest foes (the rest a little
  // aside); each rolls on at `speed` for `life` s, bending toward the nearest foe ahead within `seek` (`turn` rad a second
  // at most). Every foe it rolls over takes its blow once and keeps a burr: the bush grows `grow` wider and `gain` harder
  // for each, up to `cap`, and rolls `drag` of its pace slower for each. Its time out, it falls apart into thorns:
  // `burst` + `burstPer` for each foe it took, on everyone within its size × `spray`. So it does at the edge of the screen,
  // and on a shieldman's slab
  tumble: {
    name: 'Перекати-поле', icon: 'iTumble', kind: 'tumble', max: 6,
    desc: 'Сухой куст катится к врагам и с каждым сбитым растёт: становится шире и бьёт сильнее. Под конец рассыпается колючками.',
    base: { dmg: 14, cd: 2.2, count: 1, speed: 64, life: 2.6, r: 5, grow: 0.45, gain: 2, cap: 14, drag: 0.025, seek: 70, turn: 2, burst: 10, burstPer: 2, spray: 2.2, kb: 30 },
    levels: [
      { text: '+1 перекати-поле', mod: { count: 1 } },
      { text: '+6 урона', mod: { dmg: 6 } },
      { text: 'Катится дольше', mod: { life: 0.8 } },
      { text: 'Растёт быстрее: +1 урона за каждого сбитого', mod: { gain: 1, grow: 0.1 } },
      { text: '+1 перекати-поле, +8 урона', mod: { count: 1, dmg: 8 } },
    ],
  },
  // Гномий бурав: an iron auger that hunts the toughest foe. When the weapon is ready and fewer than `count` of its augers
  // are out, the rest fly (at `speed`) each at its own foe: the ones in sight within `range` of the hero with the most life
  // left. One that gets there bores in: a blow every `tick` s of `dmg` × its spin, the spin 1 + `ramp` for each second it
  // has bored, at most `top`. After `hold` s in one foe it pulls out and flies home. When the foe falls, the auger bursts
  // out through him and on `through` along its way, `burst` × as fast, striking each foe on that line once (dmg × spin ×
  // `thru`); it keeps `carry` of its spin and bores into the toughest foe within `seek` of it. With none, or after `life`
  // s out, it flies home. Вечный бур (`stay`): never pulls out, and keeps all its spin
  auger: {
    name: 'Гномий бурав', icon: 'iAuger', kind: 'auger', max: 6,
    desc: 'Бурав летит в самого крепкого врага рядом и вгрызается в него: чем дольше сверлит, тем сильнее бьёт. Свалив врага, прошивает его насквозь и ищет следующего.',
    base: { dmg: 5, cd: 2.6, count: 1, speed: 170, range: 140, seek: 70, tick: 0.2, ramp: 1, top: 4, hold: 3, life: 6, through: 60, burst: 1.5, thru: 1, carry: 0.6, r: 3 },
    levels: [
      { text: '+3 урона', mod: { dmg: 3 } },
      { text: 'Раскручивается быстрее и сильнее', mod: { ramp: 0.5, top: 1 } },
      { text: '+1 бурав', mod: { count: 1 } },
      { text: 'Летает дольше, прошивает дальше', mod: { life: 2, through: 30 } },
      { text: '+1 бурав, +3 урона', mod: { count: 1, dmg: 3 } },
    ],
  },
  // Восковая кукла: a wax doll hangs at the hero's shoulder. When the weapon is ready it takes the likeness of the kind of
  // foe there are most of in sight within `range` of the hero (a tie goes to the kind with one nearer him), and a pin
  // goes into it: every foe of that kind there takes `dmg` at once and goes waxen a moment. `count`: how many kinds it
  // takes at once (the next most numerous); `twice`: more pins after the first, `gap` s apart, each choosing afresh.
  // Кукловод (`hold`): the pricked hang on its strings, slowed for `hold` s
  doll: {
    name: 'Восковая кукла', icon: 'iDoll', kind: 'doll', max: 6,
    desc: 'Кукла принимает облик тех врагов, которых рядом больше всего, и в неё входит булавка: ранены все такие враги разом.',
    base: { dmg: 9, cd: 2.4, count: 1, range: 150, twice: 0, gap: 0.45 },
    levels: [
      { text: '+4 урона', mod: { dmg: 4 } },
      { text: 'Колет чаще', mod: { cd: -0.4 } },
      { text: '+1 вид врагов за раз', mod: { count: 1 } },
      { text: '+4 урона, видит дальше', mod: { dmg: 4, range: 30 } },
      { text: 'Вторая булавка вслед за первой', mod: { twice: 1 } },
    ],
  },
  // Солнечный зайчик: a spot of light in the shape of a hare hops over the ground, once in `cd` s, mirroring the hero: he runs
  // left, it goes to his right, among those who chase him, to the foe with the most others round it (`range` off, if nobody is
  // there). While he stands it hops about the thickest places round him. Where it lands every foe within `r` takes `dmg`. `count`: hares, fanned
  // out behind him. Солнцеворот (`cross`): they mirror him on every side at once, and the ground where one lands goes on
  // burning `glow` s, `after` of the blow each `tick` s
  hare: {
    name: 'Солнечный зайчик', icon: 'iHare', kind: 'hare', max: 6,
    desc: 'Зайчик света скачет зеркально тебе: ты влево, он вправо, прямо в погоню. Где приземлится, там обжигает всех.',
    base: { dmg: 15, cd: 0.7, count: 1, range: 52, r: 14, kb: 30 },
    levels: [
      { text: '+6 урона', mod: { dmg: 6 } },
      { text: 'Пятно света шире', mod: { r: 4 } },
      { text: 'Скачет чаще', mod: { cd: -0.12 } },
      { text: '+1 зайчик', mod: { count: 1 } },
      { text: '+9 урона, пятно шире', mod: { dmg: 9, r: 3 } },
    ],
  },
  // Портновская игла: a needle flies at the nearest foe within `range`, runs it through (`dmg`) and goes straight on to the
  // nearest one within `reach` it has not sewn yet, a red thread behind it, `stitch` foes at most; the sewn wade as if in
  // glue. Then the thread is pulled tight: all of them still standing are dragged into one heap (an elite half the way, a
  // guardian not at all: the others go to him) and each takes `pull` for every stitch on the thread. `count`: needles, each with a
  // thread of its own. Шито-крыто (`hide`): whoever was in the heap loses sight of the hero for `hide` s
  needle: {
    name: 'Портновская игла', icon: 'iNeedle', kind: 'needle', max: 6,
    desc: 'Игла прошивает врагов одного за другим, и красная нитка стягивает их в кучу. Чем больше сшито, тем больнее каждому.',
    base: { dmg: 8, cd: 1.8, count: 1, stitch: 5, reach: 50, range: 120, speed: 320, pull: 4 },
    levels: [
      { text: '+4 урона', mod: { dmg: 4 } },
      { text: '+2 врага на нитку', mod: { stitch: 2 } },
      { text: 'Шьёт чаще', mod: { cd: -0.3 } },
      { text: 'Нитка стягивает сильнее', mod: { pull: 1 } },
      { text: '+2 врага на нитку, +5 урона', mod: { stitch: 2, dmg: 5 } },
    ],
  },
  // Гусли-самогуды: a psaltery floats at the hero's shoulder and plays by itself. A tune is `beats` beats, `beat` s apart. The
  // `count` nearest foes within `range` fall to dancing: they bite no one and hop round the hero in a ring, `hop` a beat. On each
  // beat they stamp: every dancer takes `dmg`, `rise` of it more with each beat gone by, and any other foe within `r` of one
  // takes `spl` of that and is drawn into the ring from the next beat on (`most` at a time). A guardian within `range` never
  // dances, but each beat strikes him. The last beat is `fin` times as strong and leaves the dancers lying for `daze` s. Дым
  // коромыслом (`smoke`): where the tune ends smoke stands for so long, `reek` wide: whoever is in it takes `choke` every `tick` s
  // and hardly walks
  gusli: {
    name: 'Гусли-самогуды', icon: 'iGusli', kind: 'gusli', max: 6,
    desc: 'Гусли играют сами, и ближние враги пускаются в пляс вокруг тебя. Кусать им некогда, а с каждым тактом они топают всё больнее и тянут в хоровод соседей.',
    base: { dmg: 5, cd: 2.5, count: 3, most: 10, beats: 6, beat: 0.42, rise: 0.25, range: 80, r: 18, spl: 0.5, hop: 11, fin: 2, daze: 0.6 },
    levels: [
      { text: '+3 урона', mod: { dmg: 3 } },
      { text: 'Играют на 2 такта дольше', mod: { beats: 2 } },
      { text: 'Хоровод до 14 врагов', mod: { most: 4 } },
      { text: 'Играют чаще', mod: { cd: -0.7 } },
      { text: '+4 урона, сразу пляшут ещё двое', mod: { dmg: 4, count: 2 } },
    ],
  },
  // Лучина: the hero holds a burning splinter aloft for `bites` beats, `beat` s apart, and up to `count` foes within `reach` that
  // stand in its light throw their shadows away from him, `len` long (the bigger the foe the longer, the nearer the wider). The
  // shadow comes alive: on each beat it bites everyone who stands in it for `dmg` and holds them by the feet for `grip` s. Whoever
  // throws it is dazzled: it stands still, bites nobody and takes `own` of a bite. The light goes with the hero, so the shadows swing round as he runs.
  // A shadow outlives its owner till the light is out. Those are picked whose shadows fall on the most others. Театр теней
  // (`walk`): as the light goes out the shadows tear loose and for so long go round the hero by themselves, like the figures of a
  // magic lantern, `turn` rad in all, now one way, now the other, and close in on him `pull` a second; each foe is bitten once in a round
  luchina: {
    name: 'Лучина', icon: 'iLuchina', kind: 'luchina', max: 6,
    desc: 'Лучина вспыхивает, и ближние враги отбрасывают длинные тени. Тени оживают и кусают всех, на кого легли. Беги вокруг, и тени пойдут за светом.',
    base: { dmg: 10, cd: 2.2, count: 2, reach: 70, len: 60, bites: 4, beat: 0.32, own: 0.5, grip: 0.4 },
    levels: [
      { text: '+4 урона', mod: { dmg: 4 } },
      { text: 'Тени длиннее', mod: { len: 16 } },
      { text: 'Ещё одна тень', mod: { count: 1 } },
      { text: 'Вспыхивает чаще', mod: { cd: -0.6 } },
      { text: '+5 урона, тени ещё длиннее', mod: { dmg: 5, len: 14 } },
    ],
  },
  // Золотой полоз: a golden snake comes out of the ground at the hero's feet and glides, `speed` fast, to the thickest knot of foes
  // within `reach`: it lays its body round them in a ring `r` wide (the side towards the hero first), and as far as it lies none
  // gets in or out, and those inside wade; whom it touches it grazes for `graze` of a blow. The ring closed, it bites its own tail and tightens: `squeeze`
  // times, `beat` s apart, everyone inside takes `dmg`, +`each` for every other one there (`crowd` counted at most), and neither
  // walks nor bites. Each one strangled feeds it: the next ring is `grow` wider, up to `cap` (a hungry turn costs it `thin` meals).
  // Guardians can't be moved, but feel every squeeze. `count`: snakes at once. Змеиный царь (`charm`): whoever is in the ring stands
  // and stares from the start; when it lets go, golden scales fly out of it `burst` far for `scale` of a blow
  poloz: {
    name: 'Золотой полоз', icon: 'iPoloz', kind: 'poloz', max: 6,
    desc: 'Из земли выползает золотой змей, обвивает толпу кольцом и душит: никто не вырвется. С каждым задушенным он длиннее.',
    base: { dmg: 16, cd: 1.7, count: 1, reach: 85, r: 27, speed: 210, squeeze: 3, beat: 0.28, each: 0.08, crowd: 14, graze: 0.3, grow: 0.6, cap: 12, thin: 4 },
    levels: [
      { text: '+5 урона', mod: { dmg: 5 } },
      { text: 'Кольцо шире', mod: { r: 5 } },
      { text: 'Выползает чаще', mod: { cd: -0.6 } },
      { text: 'Сжимает на раз больше', mod: { squeeze: 1 } },
      { text: '+7 урона, кольцо ещё шире', mod: { dmg: 7, r: 5 } },
    ],
  },
  // Кубарь: a whipped top. The hero winds one up and it shoots off, `speed` fast, down the lane where the foes stand thickest: each one in its way
  // (`r` wide) takes `dmg`, is thrown aside (`kb`) and stands dizzy. It loses its speed on a widening curl, then spins on the spot (rolling after
  // the hero, `drift` a s), grinding whoever is at it for `grind` of a blow every `beat` s. It spins for `spin` s; when he comes within `reach` of it after
  // that first dash, his whip lashes it (`crack` of a blow to the foes between them) and off it goes again: every lash in a row without letting it fall adds `grow` to its
  // blows, `most` counted at most. Fallen, it lies there, and a new one is wound up in `cd` s. `count`: tops at once. Спящий кубарь (`lull`): between the
  // lashes it stands still, as if asleep: foes within `lull` drift to it (`pull` a s) and stand dazed at its side; the lash wakes it with a blow to all within `wake`
  kubar: {
    name: 'Кубарь', icon: 'iKubar', kind: 'kubar', max: 6,
    desc: 'Волчок летит сквозь толпу и кружит врагам головы. Пока не упал, подбеги: кнут подстегнёт его снова, и он ударит сильнее.',
    base: { dmg: 14, cd: 2.5, count: 1, spin: 4.5, r: 10, reach: 28, speed: 170, grow: 0.08, most: 8, kb: 70, beat: 0.25, grind: 0.4, crack: 0.6, drift: 20 },
    levels: [
      { text: '+5 урона', mod: { dmg: 5 } },
      { text: 'Кубарь крупнее', mod: { r: 3 } },
      { text: 'Вертится дольше', mod: { spin: 2 } },
      { text: 'Второй кубарь', mod: { count: 1 } },
      { text: '+6 урона, кнут длиннее', mod: { dmg: 6, reach: 10 } },
    ],
  },
  // Каменное домино: as the hero runs, a row of tall stone slabs rises behind him, one every `gap` units of his way. When all `count` of them stand (or
  // he stops, and the row stays short) the one nearest him topples back the way he came, on to the next, and so down the whole row, one each `beat` s: each
  // crushes whoever is before it (`len` far, `wide` to either side) for `dmg`, throws him aside (`kb`) and leaves him dizzy. If he comes round to
  // the first slab, the ring is closed: they all turn to its middle and fall inward, `ring` times as far (a row that is being
  // brought round gets more slabs than `count`: DOMINO.more) and `crush` times as hard, and
  // when the last is down the ground heaves: all within `boom` of the ring, in it or round it, get as much and are flung out. `cd` s after, the next row. Those within `puff` of a slab's sides get
  // the dust, `dust` of the blow; an elite or a guardian under it gets it twice and is slowed. While they stand the slabs are a wall: plain foes on foot go
  // round them, shots break on them. The crystals under a fallen slab fly to the hero. Хрустальное домино (`both`): the slabs get up again and fall back
  // the other way too, splinters fly far to their sides (`puff`), and whoever is struck is laid flat (`slip` s) and knocks over those behind him, for `share` of the blow
  domino: {
    name: 'Каменное домино', icon: 'iDomino', kind: 'domino', max: 6,
    desc: 'За бегущим героем встают каменные плиты и рядом валятся на погоню. Обеги толпу кругом до первой плиты: все рухнут внутрь, а удар раскидает врагов.',
    base: { dmg: 30, cd: 1.2, count: 7, gap: 15, len: 26, wide: 9, puff: 22, dust: 0.6, beat: 0.08, ring: 1.4, crush: 2, boom: 40, kb: 80 },
    levels: [
      { text: '+14 урона', mod: { dmg: 14 } },
      { text: '+2 плиты в ряду', mod: { count: 2 } },
      { text: 'Плиты выше и шире', mod: { len: 5, wide: 3 } },
      { text: 'Новый ряд быстрее', mod: { cd: -0.6 } },
      { text: '+24 урона, +2 плиты', mod: { dmg: 24, count: 2 } },
    ],
  },
  // Тугой лук: as long as he runs straight the string is drawn, to the full in `cd` s; when he turns (more than BOW.turn from his line), or stops, he shoots over his shoulder at
  // those who are after him: `count` arrows along the line where most of them are. The farther drawn, the farther (`len`), the wider (`wide`) and the harder (`dmg`) it flies;
  // a full one goes through them all, a weaker one stops after a few. Drawn to the full it glows gold for BOW.hold s: turn now, and it strikes BOW.gold times as hard and stuns, and flings him on; run on, and it
  // goes off by itself, a plain one. Turned before it is half drawn, it stays drawn as it is. Верная стрела (`home`): its arrows stick in the ground past the crowd and wait; at the next shot they rise and fly back to him, through whoever is between
  bow: {
    name: 'Тугой лук', icon: 'iBow', kind: 'bow', max: 6,
    desc: 'Пока бежишь прямо, тетива натягивается. Свернёшь, и стрела летит назад, в погоню. Натянул до золотого блеска, и она прошивает всех насквозь.',
    base: { dmg: 24, cd: 1.5, count: 1, len: 150, wide: 7, kb: 60 },
    levels: [
      { text: '+10 урона стрелы', mod: { dmg: 10 } },
      { text: 'Тетива натягивается быстрее', mod: { cd: -0.3 } },
      { text: '+1 стрела', mod: { count: 1 } },
      { text: 'Стрела летит дальше и бьёт шире', mod: { len: 40, wide: 3 } },
      { text: '+20 урона стрелы', mod: { dmg: 20 } },
    ],
  },
  // Городки: a figure of `count` wooden pins drops down among the thickest of the foes (GRD.near … GRD.far from the hero), and a chalk line is drawn before it.
  // GRD.set s later he swings his bat, driving off whoever is at his side, and throws it: `bat` to each one in its way. The bat strikes the figure and the
  // pins fly apart, `fly` far, `dmg` to each foe they meet, thrown along with them (`kb`). Every figure flies its own way: a star, a fork,
  // an arrow, a well (round and round), a letter (out to the corners and back). Thrown from behind the line (GRD.line away or farther), the pins strike GRD.sure
  // times as hard and fly GRD.wide times as far. `cd` s from figure to figure. Чистая игра (`figs`: figures at once, `home`): gilded pins; one bat knocks out
  // all the figures, one after another, and flies back to his hand; every throw is as good as from behind the line
  gorodki: {
    name: 'Городки', icon: 'iGorodki', kind: 'gorodki', max: 6,
    desc: 'Среди врагов встаёт фигура из деревянных рюх, и герой бьёт по ней битой. Рюхи разлетаются в толпу. Отбежишь за белую черту, удар будет сильнее.',
    base: { dmg: 14, cd: 4.2, count: 5, figs: 1, bat: 8, fly: 44, kb: 35 },
    levels: [
      { text: '+7 урона рюх', mod: { dmg: 7 } },
      { text: 'Рюхи летят дальше', mod: { fly: 13 } },
      { text: '+2 рюхи в фигуре', mod: { count: 2 } },
      { text: 'Новая фигура чаще', mod: { cd: -1 } },
      { text: '+12 урона рюх, бита бьёт сильнее', mod: { dmg: 12, bat: 17 } },
    ],
  },
  // Ухват: an oven fork on a long handle. Every `cd` s he jabs it at the nearest foe: whoever stands in the way is struck, and `grab` of them, plain ones, are caught
  // between its horns. For `hold` s he carries them before him, the way he runs: a ram and a shield. Foes in their way are struck (`dmg`, + `heavy` of it for each one carried after
  // the first, the harder the faster he runs or turns) and thrust aside, and while there is room (`count` at most) they are caught too; shots stop at them. A full fork, or the end of `hold`, and
  // he flings them ahead, `fling` far, at the thickest of the crowd: where one comes down, he and all within `r` take `cast` (the same `heavy`; from a full fork × UHV.full).
  // Садись на лопату (`oven`): a baker's peel; a stove rises where he flings them, they fly into its mouth, and it breathes fire
  uhvat: {
    name: 'Ухват', icon: 'iUhvat', kind: 'uhvat', max: 6,
    desc: 'Цепляет врага и держит его перед тобой: он и щит, и таран. Беги на толпу, набери полный ухват, и все полетят вперёд, в самую гущу.',
    base: { dmg: 12, cd: 1.5, count: 2, grab: 1, hold: 1.6, cast: 22, heavy: 0.2, fling: 74, r: 24, kb: 110 },
    levels: [
      { text: '+5 урона тарана, +10 урона броска', mod: { dmg: 5, cast: 10 } },
      { text: '+1 враг на ухвате', mod: { count: 1 } },
      { text: 'Бросок бьёт шире', mod: { r: 10, fling: 10 } },
      { text: 'Цепляет чаще', mod: { cd: -0.5 } },
      { text: '+14 урона тарана, +34 урона броска', mod: { dmg: 14, cast: 34 } },
    ],
  },
  // Скалка: a rolling pin. Every `cd` s he sends it rolling `len` far over the row where most foes stand: whoever is under it takes `dmg`, and a plain foe on foot is flattened for `flat` s (it lies there and
  // does not bite). At the end it turns and rolls back to him, wherever he has run to, and winds plain foes in its way round itself, `cap` at most: those lying flat as they are, the others with a blow.
  // He hops over it, and the roll goes on past him at those on the other side: it unrolls, and those wound on it are laid out flat, `cast` each (+ `heavy` of it for each one after the first; a full
  // roll, of `fill` foes or more, × SKL.full), the same, × SKL.share, to whoever it rolls over. `half`: half the length of the pin, `speed` it rolls at, `kb`: whoever cannot be flattened is pushed so hard
  // Яблочный рулет (`slice`): as it comes home, it is cut: slices roll off to all sides, `slice` far
  skalka: {
    name: 'Скалка', icon: 'iSkalka', kind: 'skalka', max: 6,
    desc: 'Катится по толпе и плющит врагов в лепёшку. Назад наматывает их рулетом, проскочит у тебя под ногами и раскатает по тем, кто с другой стороны.',
    base: { dmg: 14, cd: 3.2, count: 1, half: 16, len: 100, speed: 125, cap: 8, fill: 8, flat: 2.2, cast: 24, heavy: 0.05, kb: 90 },
    levels: [
      { text: '+6 урона скалки, +12 урона рулета', mod: { dmg: 6, cast: 12 } },
      { text: 'Скалка длиннее', mod: { half: 5 } },
      { text: 'Катится чаще', mod: { cd: -0.6 } },
      { text: '+6 врагов в рулете, катится дальше', mod: { cap: 6, len: 20 } },
      { text: '+16 урона скалки, +34 урона рулета', mod: { dmg: 16, cast: 34 } },
    ],
  },
  // Чистый лист: paper that folds itself. Every `cd` s, with a foe near, `count` blank sheets unfurl over his head, one after another, and each folds itself as HE goes: straight on, and it is a plane, which pierces the thickest of the crowd and comes back to his hand; standing, and it is a pinwheel stuck in the ground, that hews all about it and blows;
  // turning, and it is a crane that flies round him, wider and wider. Whom they meet (`wide` the wing, `dmg`) they fold up as well: for `hold` s the foe is a paper doll, flat, light, blown about by the wind, and bites nobody. Who falls to paper folds itself into a dove and flies at the next, `doves` of them one by one. All three figures made, in any order:
  // the next sheet is a big one. Бумажный флот (`boats`): with every sheet so many boats sail into the crowd, take the paper dolls aboard and go down with them
  paper: {
    name: 'Чистый лист', icon: 'iPaper', kind: 'paper', max: 6,
    desc: 'Лист складывается сам, и фигура зависит от тебя: бежишь прямо, выйдет самолётик, стоишь, вертушка, повернул, журавлик. Кого они заденут, того самого сложит в бумажную фигурку. Собери все три, и следующий лист будет огромным.',
    base: { dmg: 11, cd: 3, count: 1, wide: 11, hold: 0.9, doves: 1 },
    levels: [
      { text: '+4 урона', mod: { dmg: 4 } },
      { text: 'Фигуры крупнее, враги дольше остаются бумажными', mod: { wide: 2, hold: 0.3 } },
      { text: 'Голубок из павшего врага бьёт ещё одного', mod: { doves: 1 } },
      { text: 'Ещё один лист', mod: { count: 1 } },
      { text: 'Листы чаще, +8 урона', mod: { cd: -0.4, dmg: 8 } },
    ],
  },
  // Сковорода: pancakes. Every `cd` s, with a foe near, he heats the pan. «Первый блин комом»: the first of each stack is a lump, it goes hopping through the crowd, `hops` times, `dmg` to everybody it comes down on, and knocks them off their feet. Then he tosses up `count` pancakes, one after another; each comes down
  // in a ring ahead of him. He who runs under it catches it, and it flies, brown on both sides, into the thickest of the crowd and slaps down, `wide` across: `dmg` to all it covers, and for `hold` s they wander about with a hot pancake over their eyes, biting nobody and burning. Each one caught in a row is bigger and hotter; the last of a stack
  // caught whole is bigger still, and heals him by `eat`. One he has missed is a lump too, a smaller one. Масленица (`sun`): after each stack a pancake as large as the sun comes down on the crowd (× `sun` the blow), the larger the more were caught, and all under it slide away on butter
  pan: {
    name: 'Сковорода', icon: 'iPan', kind: 'pan', max: 6,
    desc: 'Первый блин комом: он скачет по толпе и сбивает с ног. Остальные летят вверх: подставь сковороду под золотой кружок, и румяный блин шлёпнется в самую гущу. Кого накрыл, те бредут вслепую и не кусаются.',
    base: { dmg: 27, cd: 1.8, count: 2, wide: 25, hold: 1.8, hops: 4, eat: 0 },
    levels: [
      { text: '+13 урона', mod: { dmg: 13 } },
      { text: 'Ещё один блин в стопке', mod: { count: 1 } },
      { text: 'Поймал всю стопку: подкрепился, +3 здоровья', mod: { eat: 3 } },
      { text: 'Блины шире, враги дольше идут вслепую', mod: { wide: 6, hold: 0.7 } },
      { text: 'Ещё один блин, ком скачет дальше, +18 урона', mod: { count: 1, hops: 2, dmg: 18 } },
    ],
  },
  // Крестики-нолики: a game on the run. Every `cd` s, with a foe near, a board of three by three is chalked round his feet, a cell `cell` wide. The cell he steps into gets his cross: `dmg` to everybody in it, thrown off him; hot for a while, it burns whoever treads on it. The
  // rival answers in `think` s with a nought where it is in his way, and for `grip` s it holds the foes that are in its cell or step in. Three crosses in a row: a stroke runs through them, `reach` to either side of the middle, `line` to all it meets,
  // `count` times over; the slate is wiped, and chalk flies in the eyes of all on it. Each game won in a row makes the next stroke stronger. With no win in `life` s, with no cell left or with him gone away it is a draw: every cross strikes once more, weaker. `fell`: so many foes fallen in one empty cell put a cross there too.
  // Поставить крест (`blind`): the rival is blindfolded, his noughts fall anywhere; after a won game a huge cross is laid over the whole screen (`huge` × the stroke)
  oxo: {
    name: 'Крестики-нолики', icon: 'iOxo', kind: 'oxo', max: 6,
    desc: 'Под ногами поле три на три. Шагни в клетку, и раскалённый крестик рубит и жжёт в ней врагов, а соперник ставит нолики. Три крестика в ряд, и черта перечеркнёт толпу до края экрана.',
    base: { dmg: 26, line: 80, cd: 1.7, count: 1, cell: 34, life: 7, think: 0.5, grip: 2, reach: 145, fell: 0 },
    levels: [
      { text: '+12 урона крестика, +40 урона черты', mod: { dmg: 12, line: 40 } },
      { text: 'Клетки шире', mod: { cell: 5 } },
      { text: 'Двое павших в одной клетке тоже ставят крестик', mod: { fell: 2 } },
      { text: 'Соперник думает дольше, новая партия раньше', mod: { think: 0.3, cd: -0.6 } },
      { text: '+28 урона крестика, +100 урона черты', mod: { dmg: 28, line: 100 } },
    ],
  },
  // Решето: a huge sieve. Every `cd` s it flies off to the thickest knot near him (`r` wide), scoops up plain foes, `cap` at a time at most, and hangs over the ground with them for `hold` s: they do not bite. It shakes by itself
  // every `beat` s, and at each of his own sharp turns, `wag` of them at most: `dmg` to everybody in it, whoever has no more than `mesh` of his health left falls through, and it scoops up some more. In the end those left in it are
  // tossed into the crowd: `cast` to each, a share of it to those he lands among. An elite or a guardian under it is not taken up, but struck at each shake.
  // Чудеса в решете (`wonder`): every so many fallen through, something flies out: a star falls on the strongest, a pie (`snack` health) for him, a golden fish brings all the crystals
  resheto: {
    name: 'Решето', icon: 'iResheto', kind: 'resheto', max: 6,
    desc: 'Зачерпывает толпу и просеивает: ослабевшие враги проваливаются сквозь сетку, остальных подбросит. Потряси сам: пока решето висит, дёргайся из стороны в сторону.',
    base: { dmg: 15, cd: 3.8, count: 1, r: 31, cap: 9, hold: 2.2, beat: 0.6, wag: 4, mesh: 0.3, cast: 36 },
    levels: [
      { text: '+10 урона взмаха, +22 урона броска', mod: { dmg: 10, cast: 22 } },
      { text: 'Решето шире, +4 врага в нём', mod: { r: 5, cap: 4 } },
      { text: 'Зачерпывает чаще', mod: { cd: -0.9 } },
      { text: 'Сетка крупнее: проваливаются с половины здоровья', mod: { mesh: 0.2 } },
      { text: '+26 урона взмаха, +58 урона броска', mod: { dmg: 26, cast: 58 } },
    ],
  },
  // Помело: a big besom sweeps `arc` rad round the hero in `dur` s, `range` long, its middle at the nearest foe, one way and
  // then the other. A plain foe no bigger than `big` that it meets is not struck but swept along: the swept pile up before
  // the twigs. At the end of the sweep the pile is flung on out (`kb`), and each foe in it, and any other within `r` of
  // it, takes `dmg` + `heap` for every other foe in the pile (`cap` counted at most). Elites, guardians and a foe at a deed
  // of its own (a leap, a spell) stand fast: the broom strikes them `dmg` in passing. Crystals and coins it passes over fly to the hero. `count`:
  // brooms at once, on even parts of the circle. Новая метла (`clean`): foes' shots in its way are swept off too; a pile of
  // `mendAt` or more gives the hero `mend` health
  broom: {
    name: 'Помело', icon: 'iBroom', kind: 'broom', max: 6,
    desc: 'Метёт широкой дугой: врагов сгребает в кучу, кристаллы летят к герою. Чем больше куча, тем больнее ей в конце взмаха.',
    base: { dmg: 12, cd: 2.8, count: 1, range: 72, arc: 2.4, dur: 0.45, heap: 3, cap: 12, big: 10, r: 20, kb: 120 },
    levels: [
      { text: '+5 урона', mod: { dmg: 5 } },
      { text: 'Метёт шире и дальше', mod: { arc: 0.6, range: 12 } },
      { text: '+2 урона за каждого в куче', mod: { heap: 2 } },
      { text: 'Метёт чаще', mod: { cd: -0.6 } },
      { text: '+1 помело с другой стороны', mod: { count: 1 } },
    ],
  },
};

// Evolved weapons: a weapon at max level + the listed passive turns into this in a chest.
// `kind` reuses a base behaviour in core.js; extra flags switch on the evolved twist.
const WEAPONS_EVOLVED = {
  starfall: {
    name: 'Звёздный ливень', icon: 'iStarfall', kind: 'bolt', from: 'bolt', needs: 'tome', evolved: true, max: 1,
    desc: 'Золотые звёзды сами доворачивают к врагам и прошивают их насквозь.',
    base: { dmg: 26, cd: 0.45, speed: 210, count: 4, pierce: 4, homing: 1 },
  },
  maelstrom: {
    name: 'Ледяной вихрь', icon: 'iMaelstrom', kind: 'orbit', from: 'orbit', needs: 'area', evolved: true, max: 1,
    desc: 'Шесть ледяных клинков на широкой орбите, задетые враги замедляются. Взмах уносит их ещё дальше.',
    base: { dmg: 34, count: 6, radius: 40, spin: 4.2, hitCd: 0.35, slow: 1.2, reach: 0.6 },
  },
  phoenix: {
    name: 'Пламя феникса', icon: 'iPhoenix', kind: 'aura', from: 'aura', needs: 'heart', evolved: true, max: 1,
    desc: 'Широкий круг огня жжёт чаще, поджигает надолго, хлещет двумя языками за круг и лечит героя, пока кого-то жжёт.',
    base: { dmg: 20, radius: 46, tick: 0.3, heal: 0.6, burn: 3, flares: 2 },
  },
  wrath: {
    name: 'Буря гнева', icon: 'iWrath', kind: 'lightning', from: 'lightning', needs: 'might', evolved: true, max: 1,
    desc: 'Град молний, каждая перескакивает ещё на двух врагов рядом.',
    base: { dmg: 46, cd: 1.2, count: 6, splash: 18, chain: 2 },
  },
  axewhirl: {
    name: 'Вихрь секир', icon: 'iAxeWhirl', kind: 'axewhirl', from: 'axe', needs: 'armor', evolved: true, max: 1,
    desc: 'Секиры раскручиваются спиралью вокруг героя и возвращаются.',
    base: { dmg: 42, cd: 2.6, count: 4, range: 70, life: 2.4 },
  },
};
Object.assign(WEAPONS_EVOLVED, {
  glacier: {
    name: 'Копьё зимы', icon: 'iGlacier', kind: 'spear', from: 'spear', needs: 'haste', evolved: true, max: 1,
    desc: 'Веер из пяти ледяных копий, задетые враги почти замирают.',
    base: { dmg: 34, cd: 0.75, speed: 270, count: 5, slow: 1.8, size: 1.5 },
  },
  bramble: {
    name: 'Сад терний', icon: 'iBramble', kind: 'thorns', from: 'thorns', needs: 'regen', evolved: true, max: 1,
    desc: 'Сразу четыре широкие заросли, каждая лечит героя, пока ранит врагов.',
    base: { dmg: 10, cd: 1.6, count: 4, radius: 20, life: 3, leech: 0.35 },
  },
});
Object.assign(WEAPONS_EVOLVED, {
  moonpack: {
    name: 'Лунная стая', icon: 'iMoonpack', kind: 'familiar', from: 'spirit', needs: 'crit', evolved: true, max: 1,
    desc: 'Четыре лунных волка, каждый укус рвёт и тех, кто рядом.',
    base: { dmg: 52, cd: 0.45, count: 4, range: 105, speed: 130, cleave: 11 },
  },
  quake: {
    name: 'Раскол земли', icon: 'iQuake', kind: 'hammer', from: 'hammer', needs: 'might', evolved: true, max: 1,
    desc: 'Молот бьёт с обеих сторон, и от каждого удара по земле бегут три огненные трещины.',
    base: { dmg: 64, cd: 1.4, radius: 26, reach: 18, count: 2, knock: 130, cracks: 3 },
  },
  eclipse: {
    name: 'Затмение', icon: 'iEclipse', kind: 'sickle', from: 'sickle', needs: 'magnet', evolved: true, max: 1,
    desc: 'Три тёмных серпа веером, по пути притягивают к герою кристаллы и монеты.',
    base: { dmg: 40, cd: 1.1, count: 3, range: 95, speed: 175, size: 1.5, vacuum: 26 },
  },
  sigil: {
    name: 'Рунная печать', icon: 'iSigil', kind: 'rune', from: 'rune', needs: 'haste', evolved: true, max: 1,
    desc: 'Золотые печати взрываются трижды, а задетые враги еле плетутся.',
    base: { dmg: 58, cd: 0.5, count: 7, radius: 30, life: 14, arm: 0.3, charges: 3, rearm: 0.5, slow: 1.6 },
  },
  // `ring`: the beams start evenly round the hero and together sweep the whole circle
  rainbow: {
    name: 'Радужная призма', icon: 'iRainbow', kind: 'prism', from: 'prism', needs: 'twin', evolved: true, max: 1,
    desc: 'Три радужных луча за один взмах обходят весь круг вокруг героя. Задетые враги ослеплены и бредут медленнее.',
    base: { dmg: 26, cd: 2.0, count: 3, len: 120, width: 8, sweep: 2.1, dur: 0.6, ring: 1, slow: 0.6 },
  },
  // `fan`: each throw is a spread of that many darts; `pierce`: a dart goes through that many foes
  circle: {
    name: 'Каменный круг', icon: 'iCircle', kind: 'idol', from: 'idol', needs: 'armor', evolved: true, max: 1,
    desc: 'Три идола встают кругом около героя и стоят дольше. Каждый мечет веер из трёх дротиков, и те пробивают врагов насквозь.',
    base: { dmg: 20, cd: 6, count: 3, life: 11, rate: 0.55, range: 110, speed: 230, fan: 3, pierce: 2 },
  },
  // `slow`: a foe on the river of stars wades through it for that many seconds
  milky: {
    name: 'Млечный путь', icon: 'iMilky', kind: 'trail', from: 'stride', needs: 'amber', evolved: true, max: 1,
    desc: 'Тропа становится рекой звёзд: шире, горит дольше и жалит сильнее, а враги в ней вязнут.',
    base: { dmg: 22, tick: 0.35, life: 5, r: 16, gap: 6, slow: 0.5, rows: 1 },
  },
  // `ramp`: each hop strikes that much harder than the one before
  lucky: {
    name: 'Счастливый камень', icon: 'iLucky', kind: 'sling', from: 'sling', needs: 'clover', evolved: true, max: 1,
    desc: 'Два зелёных камня скачут от врага к врагу по восемь раз, и каждый отскок бьёт сильнее прежнего.',
    base: { dmg: 30, cd: 0.9, count: 2, bounces: 8, hop: 70, speed: 250, ramp: 0.15 },
  },
  // `reflect`: each shot the storm blows away flies back as a dart of this damage at the nearest foe
  stormeye: {
    name: 'Око бури', icon: 'iStormEye', kind: 'gust', from: 'gust', needs: 'feather', evolved: true, max: 1,
    desc: 'Вихрь рвётся от героя куда дальше и чаще, а каждый сдутый выстрел летит обратно во врагов.',
    base: { dmg: 60, cd: 1.3, r: 66, dur: 0.4, kb: 110, reflect: 40 },
  },
  // `wrath`: every wound the hero takes sets the balls raging for FLAIL.wrath.t s: they whirl faster, on a longer chain,
  // and strike harder
  chainwrath: {
    name: 'Цепь возмездия', icon: 'iChainWrath', kind: 'flail', from: 'flail', needs: 'revenge', evolved: true, max: 1,
    desc: 'Три тяжёлых шара на длинной цепи. Каждая рана приводит их в ярость: три секунды они кружат быстрее, дальше и бьют сильнее.',
    base: { dmg: 70, count: 3, len: 46, spin: 5, r: 8, kb: 130, wrath: 1 },
  },
  // `gems`: as it closes, the crystals lying in it fly to the hero
  abyss: {
    name: 'Бездна', icon: 'iAbyss', kind: 'well', from: 'well', needs: 'magnet', evolved: true, max: 1,
    desc: 'Два широких омута тянут сильнее, жалят чаще и взрываются втрое мощнее. Кристаллы из схлопнутого омута сами летят к герою.',
    base: { dmg: 9, tick: 0.4, cd: 2.8, count: 2, r: 46, life: 3, pull: 70, burst: 90, range: 130, gems: 1 },
  },
  // `ramp`: the longer a shoot holds, the harder it drinks: each sip deals `ramp` more of `dmg`, up to ×`rampMax` (red
  // flowers open along it); `jump`: when its foe falls, the shoot leaps straight on to the nearest one (no rest)
  gorge: {
    name: 'Ненасытный вьюн', icon: 'iGorge', kind: 'vine', from: 'vine', needs: 'mark', evolved: true, max: 1,
    desc: 'Пять побегов. Чем дольше держат врага, тем сильнее пьют, а с павшего сразу перекидываются на соседа.',
    base: { dmg: 16, tick: 0.35, count: 5, range: 105, snap: 135, sip: 0.4, cap: 3, grow: 0.15, rest: 0.4, ramp: 0.12, rampMax: 2.5, jump: 1 },
  },
  // `mirror`: a foe's shot the disc flies through is turned back as a pearl at the nearest foe, with the disc's own damage
  pearlmirror: {
    name: 'Перламутровое зерцало', icon: 'iPearlDisc', kind: 'disc', from: 'disc', needs: 'shell', evolved: true, max: 1,
    desc: 'Четыре перламутровых диска летают дольше, а выстрелы врагов, сквозь которые пролетают, отбивают назад жемчужинами.',
    base: { dmg: 30, cd: 3, count: 4, speed: 165, life: 6.5, size: 1.4, mirror: 1 },
  },
  // `alarm`: when the hero is wounded, every bee on the ring darts out at once
  hiverage: {
    name: 'Гнев улья', icon: 'iHive', kind: 'bees', from: 'bees', needs: 'bell', evolved: true, max: 1,
    desc: 'Семь злых пчёл, каждая жалит троих за вылет. А стоит тебя ранить, весь рой разом бросается в бой.',
    base: { dmg: 22, cd: 0.4, count: 7, range: 95, speed: 250, ring: 22, hop: 2, hopR: 40, alarm: 1 },
  },
  // an `arc` past half a turn puffs all round the hero; `frail`: a poisoned foe takes that much more from every blow, a layer
  mycel: {
    name: 'Грибница', icon: 'iMycel', kind: 'spores', from: 'spores', needs: 'regen', evolved: true, max: 1,
    desc: 'Споры клубятся кольцом вокруг тебя. Яд копится до восьми слоёв, и отравленный враг получает больше урона от всего.',
    base: { dmg: 18, cd: 1.2, count: 1, range: 95, arc: 3.2, stacks: 8, tox: 16, dur: 3.5, frail: 0.02 },
  },
  // `burn`: each flame sets the foe it strikes alight that long (BURN.k of its damage, and fire leaps on from one that dies)
  soulfire: {
    name: 'Негасимый фонарь', icon: 'iSoulfire', kind: 'souls', from: 'souls', needs: 'flint', evolved: true, max: 1,
    desc: 'Фонарь горит синим огнём и держит десять душ. Огоньки прошивают двоих и поджигают их, а сгоревший враг отдаёт фонарю душу.',
    base: { dmg: 24, cd: 1.1, count: 3, cap: 10, reach: 120, range: 140, speed: 130, pierce: 2, burn: 2.5 },
  },
  // `web`: every peg is tied to every other one (not only to the next), so six pegs hold fifteen threads
  web: {
    name: 'Поющая сеть', icon: 'iWeb', kind: 'thread', from: 'thread', needs: 'paw', evolved: true, max: 1,
    desc: 'Каждый колышек связан нитью с каждым другим. Сеть звенит чаще и громче: задетых врагов отбрасывает прочь.',
    base: { dmg: 38, cd: 0.9, count: 6, life: 6, span: 150, range: 150, twang: 0.35, slow: 1.0, kb: 80, web: 1 },
  },
  seers: {
    name: 'Вещие вороны', icon: 'iSeers', kind: 'raven', from: 'raven', needs: 'chalice', evolved: true, max: 1,
    desc: 'Четыре вещих ворона бросаются чаще и добивают крепче, а каждый кристалл, выбитый ими, засчитывается дважды.',
    base: { dmg: 46, cd: 0.5, count: 4, execute: 28, speed: 340, range: 180, sage: 1 },
  },
  // Драконий змей: three dragon kites with fierce painted faces; a foe they cut takes fright for `fear` s and runs from the
  // hero (by Страшная личина's rules: not a guardian or an elite, and not again for its rest)
  dragonkite: {
    name: 'Драконий змей', icon: 'iDragonKite', kind: 'kite', from: 'kite', needs: 'dread', evolved: true, max: 1,
    desc: 'Три змея с драконьими мордами на длинных нитках режут сильнее, а задетый враг пугается и бежит прочь.',
    base: { dmg: 32, count: 3, len: 100, rehit: 0.35, kb: 45, fear: 1.4 },
  },
  // Калёный острог: the stakes come up in an arc on a circle round the hero through the walker's feet (`arc`; no wider
  // than STAKE.arc), their points glowing from the fire. A stake that breaks bursts into hot splinters: `splinter` ×
  // `dmg` to every walker within `burst` (× area) of it
  stockade: {
    name: 'Калёный острог', icon: 'iStockade', kind: 'stakes', from: 'stakes', needs: 'temper', evolved: true, max: 1,
    desc: 'Калёные колья встают дугой вокруг героя, протыкают и ранят сильнее, а сломанный кол разлетается раскалёнными щепками.',
    base: { dmg: 34, cd: 1.8, count: 11, life: 5.5, wear: 12, rehit: 0.4, back: 30, gap: 8, kb: 26, reach: 120, rise: 2.5, arc: 1, splinter: 1.2, burst: 20 },
  },
  // Пенная гроздь: a bursting bubble throws out `kids` small bubbles (`kidR` across, `kidLife` s, at `kidSpeed`, each after
  // the nearest foe it can see); a small one catches and squeezes like a big one, for `kidK` × `dmg` and `kidK` × `hold`,
  // and bursts without kids of its own
  froth: {
    name: 'Пенная гроздь', icon: 'iFroth', kind: 'bubble', from: 'bubble', needs: 'spill', evolved: true, max: 1,
    desc: 'Пузыри крупнее и злее, а лопнувший пузырь разлетается тремя маленькими, и каждый ловит своего врага.',
    base: { dmg: 40, cd: 1.6, count: 3, speed: 58, range: 160, life: 3.4, r: 6.5, big: 10, hold: 2, tick: 0.35, sq: 0.25, daze: 0.6, splash: 24, spl: 0.6, kids: 3, kidR: 3.5, kidLife: 1.4, kidSpeed: 70, kidK: 0.5 },
  },
  // the noose pulls tight: the thrown foe lies bound `bind` s where it falls (it doesn't step, and blows on it strike as in
  // the wolf trap's jaws)
  noose: {
    name: 'Ловчий аркан', icon: 'iNoose', kind: 'lasso', from: 'lasso', needs: 'trap', evolved: true, max: 1,
    desc: 'Три петли разом и бросок дальше. Упавший враг лежит связанный: не ходит, а удары по нему сильнее, как в капкане.',
    base: { dmg: 80, cd: 1.2, count: 3, reach: 125, big: 10, pull: 0.16, toss: 68, air: 0.5, r: 30, flat: 0.62, spl: 0.85, daze: 0.7, bind: 1.6, edge: 14 },
  },
  // `home`: a foe a shard fells sends its crystal straight to the hero, and it comes out of the crown as new shards
  diadem: {
    name: 'Самоцветная диадема', icon: 'iDiadem', kind: 'crown', from: 'crown', needs: 'weasel', evolved: true, max: 1,
    desc: 'Два осколка с каждого кристалла, бьют сильнее и пробивают больше. Враг, сражённый осколком, отдаёт кристалл прямо в диадему, и тот вылетает новыми осколками.',
    base: { dmg: 40, count: 2, pierce: 4, speed: 260, range: 170, gap: 0.035, queue: 36, spread: 0.2, home: 1 },
  },
  // `spread`: a foe the spell-bound bite to death passes the spell on: the nearest plain foe within `seek` of it falls under
  // it for the time the biter had left (at least 1 s); at most `cap` under the spell at once
  foxpipe: {
    name: 'Лисья свирель', icon: 'iFoxpipe', kind: 'pipe', from: 'pipe', needs: 'foxtail', evolved: true, max: 1,
    desc: 'Свирель зачаровывает пятерых, чары держатся дольше, а кого зачарованные загрызут, его чары переходят на соседа.',
    base: { dmg: 44, cd: 2.5, count: 5, range: 120, spell: 5, rate: 0.35, big: 10, seek: 100, rush: 1.4, spread: 1, cap: 12 },
  },
  // `split`: falling apart after it took at least `splitMin` foes, it lets go of that many young bushes, `splitA` rad to
  // either side of its way: `splitR` its first size, they roll `splitLife` s and split no more. `drag` 0: it never slows
  dryrush: {
    name: 'Суховей', icon: 'iDryrush', kind: 'tumble', from: 'tumble', needs: 'haste', evolved: true, max: 1,
    desc: 'Сухой ветер гонит три больших куста: они катятся быстрее и не вязнут, набрав врагов, а рассыпаясь, отпускают по два молодых кустика.',
    base: { dmg: 26, cd: 1.9, count: 3, speed: 90, life: 3.2, r: 6, grow: 0.55, gain: 3, cap: 18, drag: 0, seek: 80, turn: 2.4, burst: 18, burstPer: 3, spray: 2.4, kb: 36,
      split: 2, splitMin: 3, splitA: 0.9, splitR: 0.7, splitLife: 1.6 },
  },
  everauger: {
    name: 'Вечный бур', icon: 'iEverauger', kind: 'auger', from: 'auger', needs: 'stasis', evolved: true, max: 1,
    desc: 'Бур не остывает: не выходит из врага, пока тот не падёт, и несёт всю раскрутку от врага к врагу.',
    base: { dmg: 10, cd: 2, count: 3, speed: 190, range: 160, seek: 90, tick: 0.2, ramp: 1.5, top: 6, hold: 3, life: 10, through: 100, burst: 1.5, thru: 1, carry: 1, r: 3, stay: 1 },
  },
  puppeteer: {
    name: 'Кукловод', icon: 'iPuppeteer', kind: 'doll', from: 'doll', needs: 'veil', evolved: true, max: 1,
    desc: 'Кукла пляшет на нитях: колет три вида врагов разом, трижды подряд, и уколотые на миг повисают на нитях, еле двигаясь.',
    base: { dmg: 20, cd: 1.8, count: 3, range: 190, twice: 2, gap: 0.4, hold: 1.2 },
  },
  solstice: {
    name: 'Солнцеворот', icon: 'iSolstice', kind: 'hare', from: 'hare', needs: 'cuckoo', evolved: true, max: 1,
    desc: 'Четыре зайчика скачут вокруг тебя крестом, а земля, где они приземлились, ещё пылает светом.',
    base: { dmg: 34, cd: 0.5, count: 4, range: 54, r: 21, kb: 40, cross: 1, glow: 1.2, tick: 0.3, after: 0.3 },
  },
  tightsewn: {
    name: 'Шито-крыто', icon: 'iTightsewn', kind: 'needle', from: 'needle', needs: 'hat', evolved: true, max: 1,
    desc: 'Две иглы шьют по девять врагов. Кого стянула нитка, те на две секунды теряют тебя из виду.',
    base: { dmg: 24, cd: 1.4, count: 2, stitch: 9, reach: 60, range: 140, speed: 420, pull: 6, hide: 2 },
  },
  revel: {
    name: 'Дым коромыслом', icon: 'iRevel', kind: 'gusli', from: 'gusli', needs: 'yoke', evolved: true, max: 1,
    desc: 'Пляшут до двадцати шести врагов разом, а где пляска кончилась, дым стоит коромыслом: в нём задыхаются и еле бредут.',
    base: { dmg: 15, cd: 1, count: 6, most: 26, beats: 8, beat: 0.36, rise: 0.25, range: 100, r: 20, spl: 0.5, hop: 12, fin: 2, daze: 0.6, smoke: 3, reek: 66, choke: 12, tick: 0.5 },
  },
  shadowplay: {
    name: 'Театр теней', icon: 'iShadowplay', kind: 'luchina', from: 'luchina', needs: 'vanka', evolved: true, max: 1,
    desc: 'Пять длинных теней разом. А когда свет гаснет, они срываются с места и каруселью несутся вокруг героя, кусая всех на пути.',
    base: { dmg: 24, cd: 1.2, count: 5, reach: 80, len: 84, bites: 4, beat: 0.3, own: 0.5, grip: 0.4, walk: 1, turn: 2.2, pull: 40 },
  },
  snaketsar: {
    name: 'Змеиный царь', icon: 'iSnaketsar', kind: 'poloz', from: 'poloz', needs: 'horn', evolved: true, max: 1,
    desc: 'Два змея в золотых рогах. Кто попал в кольцо, стоит заворожённый, а под конец во все стороны летит золотая чешуя.',
    base: { dmg: 40, cd: 0.7, count: 2, reach: 95, r: 38, speed: 280, squeeze: 4, beat: 0.24, each: 0.08, crowd: 14, graze: 0.3, grow: 0.6, cap: 12, thin: 4, charm: 1, burst: 70, scale: 0.8 },
  },
  sleeptop: {
    name: 'Спящий кубарь', icon: 'iSleeptop', kind: 'kubar', from: 'kubar', needs: 'yawn', evolved: true, max: 1,
    desc: 'Два кубаря вертятся так ровно, будто спят. Гул манит врагов, и они замирают рядом. Удар кнута будит кубарь, и он раскидывает всех.',
    base: { dmg: 38, cd: 1.5, count: 2, spin: 7, r: 15, reach: 42, speed: 200, grow: 0.08, most: 10, kb: 70, beat: 0.22, grind: 0.4, crack: 0.8, lull: 52, pull: 34, wake: 56 },
  },
  cleangame: {
    name: 'Чистая игра', icon: 'iCleangame', kind: 'gorodki', from: 'gorodki', needs: 'clew', evolved: true, max: 1,
    desc: 'Встают сразу три золочёные фигуры. Бита на нитке одним броском выбивает все три и возвращается в руку. Каждый удар силён, как из-за черты.',
    base: { dmg: 46, cd: 2, count: 7, figs: 3, bat: 42, fly: 60, kb: 60, home: 1 },
  },
  truearrow: {
    name: 'Верная стрела', icon: 'iTruearrow', kind: 'bow', from: 'bow', needs: 'mitten', evolved: true, max: 1,
    desc: 'Три стрелы разом, и каждая втыкается в землю позади толпы. Свернёшь снова, и они поднимутся и полетят к тебе, прямо сквозь погоню.',
    base: { dmg: 62, cd: 1, count: 3, len: 200, wide: 10, kb: 70, home: 1 },
  },
  crystaldom: {
    name: 'Хрустальное домино', icon: 'iCrystaldom', kind: 'domino', from: 'domino', needs: 'beads', evolved: true, max: 1,
    desc: 'Хрустальные плиты падают туда и обратно, осколки летят далеко по бокам. Задетый враг валится на спину и роняет тех, кто за ним.',
    base: { dmg: 110, cd: 0.4, count: 12, gap: 15, len: 34, wide: 14, puff: 46, dust: 0.6, beat: 0.055, ring: 1.4, crush: 2, boom: 44, kb: 80, both: 1, slip: 1.2, share: 0.5 },
  },
  peel: {
    name: 'Садись на лопату', icon: 'iPeel', kind: 'uhvat', from: 'uhvat', needs: 'comb', evolved: true, max: 1,
    desc: 'Пекарская лопата поднимает пятерых. Полетели они, и впереди встаёт печь Яги: проглотит всех, хлопнет заслонкой и дохнёт жаром.',
    base: { dmg: 40, cd: 0.8, count: 5, grab: 3, hold: 2, cast: 110, heavy: 0.15, fling: 80, r: 48, kb: 130, oven: 1 },
  },
  strudel: {
    name: 'Яблочный рулет', icon: 'iStrudel', kind: 'skalka', from: 'skalka', needs: 'apple', evolved: true, max: 1,
    desc: 'Враги и яблоки в одном рулете. Докатится до тебя, и ножи нарежут его: куски покатятся колёсами во все стороны. Из толстого рулета кусок достанется и тебе.',
    base: { dmg: 44, cd: 2, count: 1, half: 22, len: 120, speed: 140, cap: 16, fill: 6, flat: 2, cast: 90, heavy: 0.04, kb: 110, slice: 110 },
  },
  fleet: {
    name: 'Бумажный флот', icon: 'iFleet', kind: 'paper', from: 'paper', needs: 'sea', evolved: true, max: 1,
    desc: 'С каждым листом по ручью в толпу уходят бумажные кораблики. Они таранят врагов, сажают сложенных на борт и тонут вместе с ними. Голубки летят дальше.',
    base: { dmg: 24, cd: 2.2, count: 2, wide: 14, hold: 1.4, doves: 3, boats: 3 },
  },
  maslenitsa: {
    name: 'Масленица', icon: 'iMaslenitsa', kind: 'pan', from: 'pan', needs: 'uzda', evolved: true, max: 1,
    desc: 'За каждой стопкой с неба падает блин величиной с солнце, и чем больше поймал, тем он шире. Накрытые им враги разъезжаются по маслу кто куда и долго ничего не видят.',
    base: { dmg: 70, cd: 1.2, count: 4, wide: 33, hold: 2.6, hops: 7, eat: 4, sun: 1.8 },
  },
  bigcross: {
    name: 'Поставить крест', icon: 'iBigcross', kind: 'oxo', from: 'oxo', needs: 'zhmur', evolved: true, max: 1,
    desc: 'Соперник играет вслепую и ставит нолики наугад. Выиграй, и вслед за чертой через весь экран ляжет огромный крест: перечеркнёт всех, кого ещё не перечеркнули.',
    base: { dmg: 90, line: 290, cd: 1.1, count: 1, cell: 38, life: 7, think: 0.7, grip: 2.4, reach: 165, fell: 2, blind: 1, huge: 1 },
  },
  wonders: {
    name: 'Чудеса в решете', icon: 'iWonders', kind: 'resheto', from: 'resheto', needs: 'pyatak', evolved: true, max: 1,
    desc: 'Золотое решето полно чудес. За каждых шестерых просеянных вылетает чудо: звезда падает на сильного врага, пирожок лечит, золотая рыбка собирает кристаллы.',
    base: { dmg: 74, cd: 2.4, count: 1, r: 42, cap: 20, hold: 2.2, beat: 0.5, wag: 5, mesh: 0.6, cast: 170, wonder: 6, snack: 3 },
  },
  newbroom: {
    name: 'Новая метла', icon: 'iNewbroom', kind: 'broom', from: 'broom', needs: 'plantain', evolved: true, max: 1,
    desc: 'Чисто метёт: два помела проходят весь круг и сметают даже вражеские снаряды. Куча от восьми врагов лечит героя.',
    base: { dmg: 26, cd: 1.6, count: 2, range: 96, arc: 3.2, dur: 0.45, heap: 7, cap: 14, big: 10, r: 24, kb: 140, clean: 1, mendAt: 8, mend: 1 },
  },
});
Object.assign(WEAPONS, WEAPONS_EVOLVED);

// Passives: each level adds `per` to hero stat `stat`.
// `with`: a companion item, offered only while that weapon (or its evolution) is held
const PASSIVES = {
  might:  { name: 'Кулак великана',    icon: 'iMight',  max: 5, stat: 'might',  per: 0.10, text: '+10% урона' },
  haste:  { name: 'Сапоги странника',  icon: 'iHaste',  max: 5, stat: 'speed',  per: 0.10, text: '+10% скорости бега' },
  tome:   { name: 'Песочные часы',     icon: 'iTome',   max: 5, stat: 'cd',     per: -0.08, text: 'Оружие перезаряжается на 8% быстрее' },
  heart:  { name: 'Сердце дракона',    icon: 'iHeart',  max: 5, stat: 'maxHp',  per: 20,   text: '+20 к здоровью и лечит 20' },
  magnet: { name: 'Звёздный амулет',   icon: 'iMagnet', max: 5, stat: 'magnet', per: 0.40, text: 'Кристаллы опыта летят к тебе издалека' },
  regen:  { name: 'Росток жизни',      icon: 'iRegen',  max: 5, stat: 'regen',  per: 0.30, text: '+0.3 здоровья в секунду' },
  armor:  { name: 'Зачарованный щит',  icon: 'iArmor',  max: 5, stat: 'armor',  per: 1,    text: 'Каждый удар по тебе слабее на 1' },
  // Медный колокольчик: after a wound the hero can't be hurt for `per` s longer a level (CONFIG.hero.iframes 0.4 → 1.0):
  // in a crowd that spaces the bites out, and a second shot close behind the first goes by. With three from the start
  // (48 forest runs): +0.15 s 39 wins, +0.2 s 41, three Зачарованный щит 43
  bell:   { name: 'Медный колокольчик', icon: 'iBell',  max: 3, stat: 'grace',  per: 0.2,  text: 'После раны ты неуязвим дольше: +0,2 секунды' },
  area:   { name: 'Кристалл простора', icon: 'iArea',   max: 5, stat: 'area',   per: 0.10, text: '+10% к размеру атак' },
  // every weapon that throws, swings or summons several of something gets one more: an arrow, a blade, a wolf, a rune
  // (the stat `amount` is added to the weapon's `count`; Святое пламя has no count and gains nothing)
  twin:   { name: 'Зеркало-двойник',   icon: 'iMirror', max: 2, stat: 'amount', per: 1,    text: '+1 снаряд к каждому оружию: лишняя стрела, клинок, волк, руна, луч или ряд звёзд' },
  crit:   { name: 'Совиный глаз',      icon: 'iOwl',    max: 5, stat: 'crit',   per: 0.08, text: '+8% к шансу двойного удара', with: 'spirit' },
  // the dash (CONFIG.dash.feather): back 15% sooner per level, and it cuts through the foes on its way. `dashes`: offered
  // only once the hero has dashed that many times this run, so one who never dashes is not offered a card he cannot use.
  // `free`: takes none of the four item slots (in one it cost a dashing bot 22 wins of 96: a slot is worth more than it)
  // Четырёхлистник: a level-up or a chest without an evolution deals a fourth card with this chance (sure at the third level).
  // `tweaks`: offered only once the cards were rerolled or banished this run, so it goes to one who weighs his cards
  // (in every deck it cost the bot that takes the first card 12 wins of 96). `free` as the feather: in a slot it cost 13 more.
  // Янтарная слеза: whatever a weapon leaves behind lasts `per` longer a level (the `life` of thorns, runes, idols, the
  // Starry Stride's stars, Серебряная нить's pegs, and of their evolutions). `with` (a list): offered only beside one of those weapons
  amber:  { name: 'Янтарная слеза',    icon: 'iAmber',  max: 5, stat: 'dur',    per: 0.15, with: ['thorns', 'rune', 'idol', 'stride', 'thread', 'kubar', 'uhvat', 'skalka', 'resheto', 'oxo', 'pan', 'paper'],
            text: '+15% к длительности: тернии, руны, идолы, колышки и звёзды на тропе держатся дольше, кубарь дольше вертится' },
  clover: { name: 'Четырёхлистник', icon: 'iClover', max: 3, stat: 'luck', per: 0.35, tweaks: 1, free: true, text: 'Шанс +35%, что на выборе выпадет четвёртая карточка. Не занимает место под предмет' },
  // Медальон возмездия: each wound strikes back with a ring round the hero (CONFIG.hero.revenge, hurtHero → revengeBurst)
  revenge: { name: 'Медальон возмездия', icon: 'iRevenge', max: 5, stat: 'revenge', per: 1, text: 'Каждая рана бьёт в ответ: волна вокруг тебя ранит и отбрасывает врагов' },
  // Знак ловчего: the toughest foe in sight wears the hunter's mark (CONFIG.hero.mark, markSystem in core.js)
  mark:    { name: 'Знак ловчего', icon: 'iMark', max: 5, stat: 'mark', per: 1, text: 'Метит самого крепкого врага на экране: по нему урон +30%. Сражённый, он лечит тебя и даёт вдвое больше опыта' },
  // Перламутровая раковина: a foe's shot (arrows, hexes, quills, fire; not a thrown clump, a ring or a snowball) that would
  // wound the hero glances off it now and then and flies back at the foes (CONFIG.hero.shell, hazardSystem → shellTurn)
  shell:   { name: 'Перламутровая раковина', icon: 'iShell', max: 5, stat: 'shell', per: 1, text: 'Выстрел врага, который ранил бы тебя, иногда отскакивает и летит обратно в стрелка. +10% к шансу за уровень' },
  // Туманная вуаль: foes' shots slow down in a ring of mist round the hero (CONFIG.hero.veil, hazardSystem → veilK in core.js)
  // Подорожник: part of each wound mends back once the hero gets clear for a moment (CONFIG.hero.plantain, hurtHero and
  // leafMend in core.js)
  plantain: { name: 'Подорожник', icon: 'iPlantain', max: 5, stat: 'plantain', per: 1, text: 'Четверть каждой раны затягивается, если секунду тебя не ранят. С уровнем затягивается больше' },
  veil:    { name: 'Туманная вуаль', icon: 'iVeil', max: 5, stat: 'veil', per: 1, text: 'Выстрел врага, влетев в туман вокруг тебя, вязнет и летит на треть медленнее. С уровнем туман гуще и шире' },
  paw:     { name: 'Медвежья лапа', icon: 'iPaw', max: 3, stat: 'shove', per: 1, free: true, text: 'Удары отбрасывают врагов на треть сильнее, а отброшенный враг сшибает тех, в кого врежется. Не занимает место под предмет' },
  // Чаша мудреца: the only item that speeds up levelling (CONFIG.hero.sage, pickupSystem in core.js)
  chalice: { name: 'Чаша мудреца', icon: 'iChalice', max: 5, stat: 'sage', per: 0.08, text: 'Кристалл опыта иногда засчитывается дважды: +8% к шансу за уровень' },
  // Свисток ласки: a weasel fetches the gems left lying far behind (CONFIG.hero.weasel, weaselSystem in core.js)
  weasel:  { name: 'Свисток ласки', icon: 'iWhistle', max: 5, stat: 'weasel', per: 1, text: 'Свисток зовёт ласку: она бегает за дальними кристаллами, которые ты оставил позади, и подбрасывает их тебе' },
  // Застывший миг: the foes' time all but stops when the hero is badly hurt (CONFIG.hero.stasis, stasisSystem in core.js)
  stasis:  { name: 'Застывший миг', icon: 'iStasis', max: 5, stat: 'stasis', per: 1, text: 'Когда здоровья остаётся мало, время для врагов почти замирает: они и их выстрелы на миг еле движутся. Раз в минуту, с уровнем дольше и чаще' },
  // Волчий капкан: traps left behind the running hero hold the first foe that steps in (CONFIG.hero.trap, trapSystem in core.js)
  trap:    { name: 'Волчий капкан', icon: 'iTrap', max: 5, stat: 'trap', per: 1, text: 'Пока бежишь, за тобой остаются капканы: первый наступивший враг ранен и стоит на месте' },
  // Огниво: any weapon's blow may set the foe alight (CONFIG.hero.flint, flintCatch in core.js)
  dread:   { name: 'Страшная личина', icon: 'iDread', max: 5, stat: 'dread', per: 0.06, text: 'Враг, подступивший вплотную, иногда пугается и убегает, никого не кусая: +6% к шансу за уровень' },
  foxtail: { name: 'Лисий хвост', icon: 'iFoxtail', max: 5, stat: 'evade', per: 0.05, text: 'Удар врага иногда проходит мимо, и ты на миг бежишь быстрее: +5% к шансу за уровень' },
  // Калёный наконечник: a shot that would stop in a foe goes on through it now and then (CONFIG.hero.temper, temperShot in core.js)
  temper:  { name: 'Калёный наконечник', icon: 'iTemper', max: 5, stat: 'temper', per: 0.1, text: 'Стрелы, огоньки душ и дротики иногда пробивают врага насквозь и летят дальше, раскаляясь: +25% урона. Шанс +10% за уровень' },
  // Искра в склянке: what a felling blow has left over jumps to a neighbour (CONFIG.hero.spill, spillSpark in core.js)
  spill:   { name: 'Искра в склянке', icon: 'iSpill', max: 5, stat: 'spill', per: 0.25, text: 'Удар, сразивший врага с избытком, перебрасывает остаток урона искрой на соседа: 25% остатка за уровень' },
  flint:   { name: 'Огниво', icon: 'iFlint', max: 5, stat: 'ignite', per: 0.04, text: 'Удар поджигает врага с шансом 4% за уровень: он горит 3 секунды, а сгорев, поджигает соседей' },
  // Охотничий рог: a long enough streak of felled foes sounds the horn, and the crowd round the hero scatters
  // (CONFIG.hero.horn, streakKill → hornBlow in core.js)
  horn:    { name: 'Охотничий рог', icon: 'iHorn', max: 5, stat: 'horn', per: 1, text: 'Каждые 30 врагов, сражённых одной серией (без раны и без передышки), ты трубишь в рог, но не чаще раза в 6 секунд: враги вокруг отлетают и в страхе разбегаются. С уровнем трубишь чаще' },
  // Коромысло: crystals fill two pails, one of dead water that goes over the crowd in a wave, one of living water that heals
  // (CONFIG.hero.yoke, pickupSystem → yokeFill and yokeSystem in core.js)
  yoke:    { name: 'Коромысло', icon: 'iYoke', max: 5, stat: 'yoke', per: 1, text: 'Кристаллы по очереди наполняют два ведра: мёртвая вода волной бьёт по толпе, живая лечит тебя. С уровнем вёдра наполняются быстрее' },
  // Стеклянные бусы: a wound snaps the string, and the beads roll under the foes' feet (CONFIG.hero.beads, beadSystem in core.js)
  beads:   { name: 'Стеклянные бусы', icon: 'iBeads', max: 5, stat: 'beads', per: 1, text: 'Смягчают рану вдвое, но нитка рвётся, и бусины катятся врагам под ноги: те падают и валят соседей. Подобранная бусина лечит и торопит нитку' },
  // Сон-трава: the nearest foe yawns, the yawn runs through the crowd, and all of it falls asleep (CONFIG.hero.yawn, yawnSystem in core.js)
  yawn:    { name: 'Сон-трава', icon: 'iYawn', max: 5, stat: 'yawn', per: 1, text: 'По толпе бежит зевота, и враги засыпают. Первый удар по спящему вдвое сильнее. Уснут восьмеро, и следующая рана окажется сном' },
  // Гребень Яги: a comb thrown at the foes who press him grows into a wood that holds them, then falls on them (CONFIG.hero.comb,
  // combSystem in core.js)
  comb:    { name: 'Гребень Яги', icon: 'iComb', max: 5, stat: 'comb', per: 1, text: 'Когда враги наседают, брошенный гребень встаёт лесом. Они вязнут, выстрелы застревают, а тебя лечит земляника. Потом деревья валятся на толпу' },
  // Рукавичка: the foes crawl into his mitten to get warm, till it bursts, or he puts it on and shakes them out (CONFIG.hero.mitten, mittenSystem in core.js)
  mitten:  { name: 'Рукавичка', icon: 'iMitten', max: 5, stat: 'mitten', per: 1, text: 'Враги лезут в обронённую рукавичку погреться. Подбеги и надень её: вытряхнешь их на толпу, согреешься, а тёплая рукавица отведёт несколько ударов' },
  // Удочка: a float in the thick of them; as soon as one bites he runs the other way, and out it flies over his head (CONFIG.hero.rod, rodSystem in core.js)
  rod:     { name: 'Удочка', icon: 'iRod', max: 5, stat: 'rod', per: 1, text: 'Ловись, рыбка! Поплавок сам летит в гущу врагов. Клюнуло — беги прочь: пока тянешь, тебя не ранить. Они вылетят, как рыбы, и шлёпнутся впереди. Каждые четыре рыбы — уха' },
  // Море в бутылке: three waves roll the way he runs, and whoever got wet stands still as a figure of the sea (CONFIG.hero.sea, seaSystem in core.js)
  sea:     { name: 'Море в бутылке', icon: 'iSea', max: 5, stat: 'sea', per: 1, text: 'Море волнуется раз, два, три! Волны бегут туда же, куда и ты, и сгребают врагов. Потом «замри»: промокшие встанут морскими фигурами. Толкай их, и они разлетятся, а ты подлечишься' },
  // Уздечка: a foe carries the hero (CONFIG.hero.uzda, uzdSystem in core.js)
  uzda:    { name: 'Уздечка', icon: 'iUzda', max: 5, stat: 'uzda', per: 1, text: 'Сама взнуздает врага, и ты вскочишь ему на спину: он топчет своих и принимает раны на себя. Разверни его круто, и он лягнёт копытами. Рывок: спрыгнуть и пустить его в толпу' },
  // Платок для жмурок: a foe with his eyes bound catches the others, the hero claps and leads him (CONFIG.hero.zhmur, zhmSystem in core.js)
  zhmur:   { name: 'Платок для жмурок', icon: 'iZhmur', max: 5, stat: 'zhmur', per: 1, text: 'Сильный враг водит с завязанными глазами и идёт на твои хлопки. Другие сбегаются его дразнить и не кусаются. Проведи его сквозь толпу: пойманные летят кувырком, а ты лечишься' },
  // Молодильное яблоко: the foes are children again, and he plays tag with them (CONFIG.hero.apple, molSystem in core.js)
  apple:   { name: 'Молодильное яблоко', icon: 'iApple', max: 5, stat: 'apple', per: 1, text: 'Яблоко летит в толпу, и враги молодеют: малыши не кусаются и бегут от тебя, а ты водишь. Осалил — убежал домой, оставив кристалл и здоровье. Осалишь всех — помолодеешь сам' },
  // Неразменный пятак: it buys off a wound, the foes scramble for it, and home it comes from head to head (CONFIG.hero.pyatak, pytSystem in core.js)
  pyatak:  { name: 'Неразменный пятак', icon: 'iPyatak', max: 5, stat: 'pyatak', per: 1, text: 'Откупится от раны: враг схватит монету, а другие сбегутся отнимать. Срази его, и пятак прискачет домой по головам, со сдачей: здоровьем и золотом' },
  // Клубок-путеводник: a ball of wool finds the way out of the crowd, and on its thread nothing can touch him (CONFIG.hero.clew,
  // clewSystem in core.js)
  clew:    { name: 'Клубок-путеводник', icon: 'iClew', max: 5, stat: 'clew', per: 1, text: 'Клубок сам находит дорогу из толпы. Беги по красной нити: на ней тебя не задеть, а здоровье прибывает. Смотаешь всю, и клубок покатится назад по погоне' },
  // Ванька-встанька: a roly-poly doll hops out among the foes; the harder they shove him, the harder he strikes back
  // (CONFIG.hero.vanka, vankaSystem in core.js)
  vanka:   { name: 'Ванька-встанька', icon: 'iVanka', max: 5, stat: 'vanka', per: 1, text: 'Кукла прыгает в толпу и дразнит врагов: чем сильнее её толкают, тем шире она качается и больнее бьёт. Толкни и сам! С уровнем бьёт сильнее и чаще' },
  // Часы с кукушкой: every so often a cuckoo calls, and at each call every weapon strikes several times over (CONFIG.hero.cuckoo,
  // cuckooSystem in core.js)
  cuckoo:  { name: 'Часы с кукушкой', icon: 'iCuckoo', max: 5, stat: 'cuckoo', per: 1, text: 'Раз в 15 секунд кукует кукушка, и на каждое «ку-ку» всё твоё оружие бьёт наперебой. С уровнем кукует дольше' },
  // Шапка-невидимка: a blow finds nobody there, the hero has vanished for a while, and the crowd rushes to where it last saw him
  // (CONFIG.hero.hat, hurtHero → hatOn and hatSystem in core.js)
  hat:     { name: 'Шапка-невидимка', icon: 'iHat', max: 5, stat: 'hat', per: 1, text: 'Раз в 24 секунды удар по тебе приходится по пустому месту: шапка прячет тебя на 2 секунды, и враги бросаются туда, где видели тебя. С уровнем прячет дольше и чаще' },
  feather: { name: 'Перо буревестника', icon: 'iFeather', max: 3, stat: 'feather', per: 1, dashes: 3, free: true, text: 'Рывок перезаряжается на 15% быстрее и рассекает врагов на пути. Не занимает место под предмет' },
};

const BASE_STATS = { rod: 0, divo: 0, sea: 0, scamp: 0, uzda: 0, leshy: 0, zhmur: 0, crock: 0, apple: 0, kolob: 0, pyatak: 0, pave: 0, mitten: 0, bayun: 0, clew: 0, goat: 0, comb: 0, clack: 0, yawn: 0, gild: 0, beads: 0, tale: 0, vanka: 0, solo: 0, yoke: 0, hat: 0, quilt: 0, glass: 0, cuckoo: 0, leafHeap: 0, dollMelt: 0, horn: 0, augerMore: 0, augerSpin: 0, plantain: 0, tumbleMore: 0, tumbleHead: 0, pipeMore: 0, pipeFeed: 0, veil: 0, crownSelf: 0, crownSplit: 0, stasis: 0, lassoMore: 0, lassoSpin: 0, weasel: 0, bubbleMore: 0, bubbleDrift: 0, trap: 0, stakeMore: 0, stakeTwin: 0, spill: 0, kiteLen: 0, kiteSlow: 0, temper: 0, ravenCut: 0, ravenChain: 0, dread: 0, pegMore: 0, threadW: 0, evade: 0, soulCap: 0, soulPierce: 0, ignite: 0, sporeStacks: 0, sporeReach: 0, kit: 0, sage: 0, beeCount: 0, beeHop: 0, might: 1, speed: 1, cd: 1, dur: 1, maxHp: 100, magnet: 1, regen: 0, armor: 0, area: 1, growth: 1, greed: 1, crit: 0, amount: 0, feather: 0, petMight: 0, revives: 0, duskMight: 0, bigMight: 0, runeLure: 0, runeMight: 0, slingHops: 0, gustGather: 0, gustBack: 0, wellHeal: 0, wellSlow: 0, bladeCount: 0, bladeSwing: 0, zapChain: 0, zapArc: 0, beamLen: 0, beamFork: 0, rerolls: 1, banishes: 1, idolLure: 0, idolLife: 0, luck: 0, grace: 0, revenge: 0, shell: 0, omenEarly: 0, omenPick: 0, trailLife: 0, flailRun: 0, flailLen: 0, mark: 0, vineSip: 0, vineJump: 0, dashMore: 0, discEdge: 0, discLife: 0, forge: 0, shove: 0 };

// Shrine: permanent upgrades bought with gold between runs. Each level adds `per` to `stat`.
// cost(level) is the price of reaching that level (1-based).
const SHRINE = {
  might:   { name: 'Сила предков',     icon: 'iMight',  max: 5, stat: 'might',   per: 0.05, text: '+5% урона',             base: 30 },
  vigor:   { name: 'Крепость',          icon: 'iHeart',  max: 5, stat: 'maxHp',   per: 10,   text: '+10 к здоровью',        base: 25 },
  swift:   { name: 'Лёгкий шаг',        icon: 'iHaste',  max: 3, stat: 'speed',   per: 0.04, text: '+4% скорости',          base: 35 },
  pull:    { name: 'Притяжение',        icon: 'iMagnet', max: 3, stat: 'magnet',  per: 0.15, text: '+15% радиуса сбора',    base: 25 },
  mend:    { name: 'Живая вода',        icon: 'iRegen',  max: 3, stat: 'regen',   per: 0.1,  text: '+0.1 здоровья в секунду', base: 40 },
  guard:   { name: 'Закалка',           icon: 'iArmor',  max: 2, stat: 'armor',   per: 1,    text: 'Удары по тебе слабее на 1', base: 60 },
  wisdom:  { name: 'Мудрость',          icon: 'iBook',   max: 5, stat: 'growth',  per: 0.08, text: '+8% опыта',             base: 30 },
  greed:   { name: 'Жадность',          icon: 'iCoin',   max: 5, stat: 'greed',   per: 0.10, text: '+10% золота',           base: 20 },
  luck:    { name: 'Удача',             icon: 'iStarfall', max: 3, stat: 'crit',  per: 0.02, text: '+2% шанса крита',       base: 45 },
  reach:   { name: 'Простор',           icon: 'iArea',   max: 3, stat: 'area',    per: 0.04, text: '+4% к размеру атак',    base: 40 },
  tempo:   { name: 'Быстрая рука',      icon: 'iTome',   max: 3, stat: 'cd',      per: -0.03, text: 'Оружие перезаряжается на 3% быстрее', base: 50 },
  resin:   { name: 'Вековой янтарь',    icon: 'iAmber',  max: 3, stat: 'dur',     per: 0.05, text: '+5% к длительности: тернии, руны, идолы, звёзды', base: 30 },
  dice:    { name: 'Кости судьбы',      icon: 'iDice',   max: 3, stat: 'rerolls', per: 1,    text: '+1 переброс карточек за забег', base: 40 },
  oblivion: { name: 'Печать забвения',  icon: 'iSeal',   max: 3, stat: 'banishes', per: 1,   text: '+1 изгнание за забег',  base: 50 },
  horseshoe: { name: 'Подкова',        icon: 'iHorseshoe', max: 3, stat: 'luck', per: 0.1, text: 'Шанс +10%, что на выборе выпадет четвёртая карточка', base: 60 },
  revive:  { name: 'Второе дыхание',    icon: 'iAnkh',   max: 1, stat: 'revives', per: 1,    text: 'Один раз за забег встаёшь с половиной здоровья', base: 150 },
  // `dashMore`: dashes held in store beside the first; each one used comes back on its own, as long as the first does
  boots:   { name: 'Ветер в сапогах',   icon: 'iDash2',  max: 1, stat: 'dashMore', per: 1, text: 'Два рывка подряд: второй копится отдельно', base: 120 },
  // `forge`: levels the hero's own weapon starts the run with above the first (never past its last level)
  forge:   { name: 'Кузня',             icon: 'iForge',  max: 2, stat: 'forge',    per: 1, text: 'Оружие героя начинает забег на уровень выше', base: 100 },
  // `kit`: item choices at the start of a run, before the first crystal (CONFIG.kit)
  kit:     { name: 'Походный мешок',    icon: 'iPack',   max: 2, stat: 'kit',      per: 1, text: 'В начале забега выбери предмет в дорогу из трёх', base: 120 },
};
const shrineCost = (id, level) => Math.round(SHRINE[id].base * Math.pow(level, 1.6));

// Enemies. `from` = second when the type starts spawning.
const ENEMIES = {
  slime:    { name: 'Болотный слизень', sprite: 'slime',    hp: 8,   speed: 20, dmg: 5,  r: 5,  xp: 1, from: 0,   weight: 10 },
  bat:      { name: 'Пещерная мышь',    sprite: 'bat',      hp: 5,   speed: 38, dmg: 4,  r: 4,  xp: 1, from: 25,  weight: 8, wobble: true },
  skeleton: { name: 'Костяной воин',    sprite: 'skeleton', hp: 20,  speed: 26, dmg: 8,  r: 5,  xp: 2, from: 70,  weight: 7 },
  wraith:   { name: 'Блуждающий дух',   sprite: 'wraith',   hp: 16,  speed: 44, dmg: 9,  r: 5,  xp: 3, from: 140, weight: 5, ghost: true },
  troll:    { name: 'Топяной тролль',   sprite: 'troll',    hp: 80,  speed: 18, dmg: 14, r: 7,  xp: 8, from: 200, weight: 3 },
  ooze:     { name: 'Лиловый студень',  sprite: 'ooze',     hp: 30,  speed: 16, dmg: 9,  r: 7,  xp: 2, from: 170, weight: 3, split: { into: 'slime', n: 3 } },
  shaman:   { name: 'Гоблин-шаман',     sprite: 'shaman',   hp: 22,  speed: 26, dmg: 6,  r: 5,  xp: 4, from: 270, weight: 3,
              ranged: { keep: 62, every: 3.2, windup: 0.55, speed: 58, dmg: 7, r: 3, life: 4 } },
  boar:     { name: 'Клыкастый вепрь',  sprite: 'boar',     hp: 42,  speed: 30, dmg: 12, r: 6,  xp: 5, from: 360, weight: 3,
              charge: { range: 70, windup: 0.7, dash: 0.55, speed: 165, rest: 0.5, cd: 2.6 } },
  // Корнехват (forest): walks up slowly; near and on screen it stops and drives its roots into the ground for `windup` s,
  // and a ring of root tips breaks the soil where the hero stands (`r`). After `warn` s the roots shoot up: a hero
  // still in the ring takes `hit` × its bite and is held fast for `hold` s. A dash tears free (and slips the ring).
  // `gap`: seconds between any two root rings, so two of them cannot keep the hero tied down
  // Лесной клещ (forest): a clutch of `nest` lies in wait in the grass `ahead` of where the hero walks (within `cone`
  // radians of his way), out of reach of every blow, for `hide` s. A tuft twitching now and then gives them away. Once
  // he comes within `wake` they spring out and latch on: no bite, but each one clinging drinks `drain` health a second
  // (growing with the night like a bite) and slows him by `slow`; no more than `max` find a hold at once. Blows that land
  // round the hero hit them there. A dash shakes them all off: flung `fling` away and dazed for `stun` s. Within `leap`
  // of him a loose one leaps again (a push of `jump` × the distance lands it about on him, `air` s up, every `every` s).
  // No more than `nests` clutches lie in wait at once
  tick:     { name: 'Лесной клещ',      sprite: 'tick',     hp: 16,  speed: 34, dmg: 0,  r: 4,  xp: 1, from: 210, weight: 1,
              latch: { nest: 3, nests: 2, ahead: 110, cone: 1.2, hide: 25, wake: 46, drain: 2.5, slow: 0.1, max: 4, fling: 170, stun: 0.8,
                       leap: 50, jump: 9, air: 0.3, every: 1.8 } },
  // Колючий ёж (forest): ambles up like any biter. Struck (and not reloading, `every` s), it curls into a ball for `tell` s
  // with its quills up, then fires `n` quills evenly all round: each flies `speed` for `life` s (its reach) and pricks
  // for `dmg` (grows with the night like a bite). A hero who keeps off it while it is curled is never touched
  hedgehog: { name: 'Колючий ёж',       sprite: 'hedgehog', hp: 36,  speed: 22, dmg: 7,  r: 6,  xp: 4, from: 180, weight: 2,
              quills: { n: 8, every: 2.6, tell: 0.45, speed: 75, life: 0.75, r: 2, dmg: 6 } },
  rootling: { name: 'Корнехват',        sprite: 'rootling', hp: 34,  speed: 15, dmg: 7,  r: 6,  xp: 5, from: 240, weight: 1.2,
              snare: { near: 70, windup: 0.4, warn: 0.95, r: 13, hold: 1.2, hit: 0.5, first: 2, every: 6.5, gap: 2.5 } },
  // Белка-шишкомёт (forest): a red squirrel that keeps `keep` off the hero like a caster and strafes in hops. Ready, on
  // screen, `near`..`range` from him and no other one just threw (`gap`), she sits up for `windup` s with a pine cone
  // over her head, then lobs it at his feet, `lead` of the way he will go while it flies (`fly` s, no further than
  // `reach`). A ring closes in where it will land: a hero inside takes `dmg` (grows with the night like a bite). Unless it
  // struck him, the cone bounces on `hop` further along its flight and lands again `bounce` s later in a smaller ring
  // (`r2`): stepping back along the throw does not save him, stepping aside does. `rest` s to drop back on all fours.
  // No more than `max` about at once: kept off the hero, they outlive the crowd, and at first (no cap, gap 0.5, keep 85,
  // weight 2) a dodge-blind bot won 14 of 96 forest runs (48 before), the cones half of its wounds
  squirrel: { name: 'Белка-шишкомёт',   sprite: 'squirrel', hp: 18,  speed: 36, dmg: 5,  r: 5,  xp: 3, from: 150, weight: 1.5,
              lob: { keep: 70, first: 1.5, every: 3.8, windup: 0.55, near: 30, range: 140, reach: 150, fly: 0.9, lead: 0.55, r: 10, dmg: 7,
                     hop: 50, bounce: 0.4, r2: 8, rest: 0.35, gap: 0.9, max: 3 } },
  // Сохатый (forest, C258): a big elk that walks across the wood minding nobody: it passes the hero `pass` to one side,
  // bites no one, aimed weapons let it be (e.calm), and `leave` from the hero it is gone back into the trees. A blow from
  // anything else (a ring, an aura, a blast) angers it: it lowers its antlers for `tell` s (the lane is shown, turning
  // after the hero until the last `lock` s), charges along it at `speed` for `run` s, goring every foe and lantern it meets once a charge (`gore` + `part` of its health,
  // `elite` / `boss` shares of theirs for the big ones; thrown aside `kb`) and the hero for its `dmg`, snorts `snort` s
  // and charges again, `charges` times in all; then it calms down and walks off. No more than `max` about at once, and
  // the next one comes into the wood no sooner than `gap` s after the last
  elk:      { name: 'Сохатый',          sprite: 'elk',      hp: 400, speed: 14, dmg: 14, r: 9,  xp: 20, from: 300, weight: 0.5,
              elk: { max: 1, gap: 60, pass: [30, 70], leave: 260, tell: 0.8, lock: 0.3, speed: 150, run: 1.1, snort: 1.2, charges: 3, gore: 30, part: 0.6, elite: 0.3, boss: 0.08, kb: 110 } },
  // Джинн (dunes, C352): one at a time, `gap` s between them. A brass lamp hops over the sand by itself (a hop every `hop` s); within
  // `near` of the hero it stops, rattles (`shake` s), and a genie pours out of it (`out` s). He stays between the hero and the lamp,
  // `keep` from him, no farther from it than his tail of smoke reaches (`tail`), and every `every` s brings two giant palms together
  // where the hero will be: they follow him, stand still `clap.lock` s before the end of `clap.warn`, then whoever is within `clap.r`
  // sideways and `clap.w` up or down of the spot is squashed: the hero for `clap.hurt` × his bite, foes for `cut` + `part` of
  // their health (elites `elite`, guardians `boss`). Felled, he leaves the lamp lying for `lie` s. The hero who stands by the lamp
  // (`grab`) for `rub` s, the genie out or not, is its master: a puff of smoke throws the crowd back (`puff`), no one can hurt him
  // for `safe` s, and he has `wish.n` wishes, one each `every` s, whatever he needs most: `heal` of
  // his health when he is under `low` of it, a clap over the thickest of a crowd of `crowd` or more within `reach`, or crystals and
  // gold. Left `far` behind, the lamp comes hopping after him again
  genie:     { name: 'Джинн',           sprite: 'genie', hp: 80, speed: 24, dmg: 8, r: 6.5, xp: 8, from: 230, weight: 1, float: true,
              jinn: { max: 1, gap: 45, near: 116, first: 0.6, hop: 0.62, shake: 0.55, out: 0.8, keep: 50, tail: 98, fly: 52, begin: 1, every: 3.4, reach: 120,
                      clap: { warn: 1, lock: 0.45, lead: 0.5, follow: 7, r: 27, w: 12, hurt: 1.6, cut: 12, part: 0.5, elite: 0.06, boss: 0.015, kb: 70, stun: 0.8 },
                      rest: 0.6, grab: 12, rub: 0.3, safe: 1, puff: { r: 46, push: 130, stun: 0.8 }, lie: 14, far: 230, bye: 0.9,
                      wish: { n: 3, first: 0.9, every: 1.2, warn: 0.6, low: 0.65, heal: 0.16, crowd: 4, reach: 86, r: 34, w: 20, cut: 30, part: 0.7, elite: 0.1, boss: 0.025,
                              kb: 150, stun: 1.2, ring: 58, push: 130, gems: 5, gem: 3, coins: 3, gold: [2, 4] } } },
  // Полудница (field, C361): one at a time, `gap` s between them. A tall maid in white comes over the rye in a round of noon light (`r`), no
  // foe yet: nothing touches her. She floats beside the hero, clear of his way (`side`, `up`) and wants the tale of the flax told: `n` signs, one after
  // another, come up before him, `off` units away, now to the left of his way, now to the right of it (`turn` rad); he steps on one (`grab`)
  // and it is told: blue flax shoots up there and holds every foe within `bind.r` for `bind.t` s. In her noon nobody hurries: foes go at `lazy` of
  // their speed. A sign left `lost` behind comes up before him again. All told within `ask` s: she lifts her sickle (`reap.up`) and it goes once
  // round the hero (`reap.t` s), mowing all within `reap.r`: `cut` + `part` of their health (elites `elite`, guardians `boss`); then she leaves him a
  // linen shirt that takes the next `shirt` health of wounds on itself, `gems` crystals, and is gone. Not told in time, she is a foe like
  // any other, and in a rage: flies `ahead` before him, stops within `near`, lifts the sickle for `warn` s over a slice (`r`, `arc` rad either way), strikes the hero for
  // `hurt` × her bite and foes for `cut` + `part`, rests `rest` s; after `n` strokes she has done and leaves
  noon:      { name: 'Полудница',       sprite: 'noon', hp: 150, speed: 130, dmg: 8, r: 6, xp: 8, from: 200, weight: 1, float: true,
              flax: { max: 1, gap: 60, ahead: 150, side: 30, up: 10, glide: 130, follow: 5, r: 62, lazy: 0.55, ask: 12, n: 7, grab: 14, off: [46, 60], turn: [0.45, 1.05], lost: 110,
                      bind: { r: 44, t: 1.3 }, reap: { up: 0.4, t: 0.7, r: 84, cut: 18, part: 0.6, elite: 0.1, boss: 0.025, kb: 70 }, shirt: 20, gems: 4, gem: 3, bye: 0.9,
                      wrath: { first: 0.15, ahead: 48, near: 44, warn: 0.6, r: 40, arc: 1.1, hurt: 1.6, cut: 10, part: 0.4, elite: 0.05, boss: 0.01, kb: 80, rest: 1.1, n: 4 } } },
  // Волкодлак (forest, C343): one at a time, `gap` s between them. A man till he is within `near` of the hero: there an old stump comes
  // up `off` units before him, he drives a knife into it (`stick` s, the knife is in at `at` of that) and turns a somersault
  // over it (`flip` s, out of reach). He lands a wolf: `fur` × the health and whole again, `bite` × the bite, `run` fast. Within
  // `spring.near` it crouches, its lane locked, and springs (`spring.bite` × its bite), then rests. Felled while the knife is
  // in the stump it lies `lie` s and gets up with `up` of its health, `most` times. The hero's foot at the stump (`grab`) pulls
  // the knife out: it flies at the wolf wherever it is (`fly` fast) and strikes all within `wide` of its way, and `boom` round the wolf: `cut` + `part` of
  // their health (elites `elite`, guardians `boss`), thrown `kb` aside. The wolf falls for good and leaves `gems` more crystals.
  // The spell lasts `dur` s, or till the hero is `far` from the stump: then he is a man again, and tries anew after `again` s
  volkodlak: { name: 'Волкодлак',       sprite: 'volkodlak', hp: 40, speed: 27, dmg: 7, r: 5.5, xp: 7, from: 200, weight: 1,
              knife: { max: 1, gap: 30, near: 112, first: 0.5, off: 14, stick: 0.8, at: 0.5, flip: 0.55, fur: 1.5, run: 48, bite: 1.3, r: 6.5,
                       spring: { near: 74, first: 0.8, every: 3.2, crouch: 0.55, lead: 0.25, speed: 190, over: 22, far: 92, rest: 0.6, bite: 1.6 },
                       lie: 2.6, up: 0.5, rise: 0.6, most: 3, dur: 26, far: 210, back: 0.6, again: 7, fade: 0.9,
                       grab: 11, fly: 260, wide: 12, boom: 36, cut: 22, part: 0.5, elite: 0.08, boss: 0.02, kb: 110, gems: 4, gem: 2 } },
  // Snow pass
  frostling:{ name: 'Ледяной комок',    sprite: 'frostling', hp: 9,  speed: 20, dmg: 5,  r: 5,  xp: 1, from: 0,   weight: 10 },
  wolf:     { name: 'Снежный волк',     sprite: 'wolf',     hp: 9,   speed: 40, dmg: 5,  r: 5,  xp: 1, from: 35,  weight: 2.5, pack: 3 },
  wisp:     { name: 'Ледяной огонёк',   sprite: 'wisp',     hp: 22,  speed: 30, dmg: 8,  r: 5,  xp: 3, from: 150, weight: 4, float: true,
              frost: { r: 13, life: 4, slow: 0.55 } },   // leaves a slick of ice that slows the hero
  yeti:     { name: 'Снежный йети',     sprite: 'yeti',     hp: 70,  speed: 19, dmg: 11, r: 7,  xp: 6, from: 330, weight: 0.8,
              roll: { range: 125, near: 20, first: 1.2, every: 9, gap: 3, windup: 1.05, rest: 0.45, speed: 76, r: [4, 9], grow: 1.6, life: 3.6,
                      hit: 0.9, crush: 26, lane: 125 } },   // heaves a snowball down the lane he shows; it grows as it rolls and flattens foes in its way too.
                                                          // `gap`: seconds between any two yetis starting a heave, so one lane shows at a time
  // Ледяной щитоносец (pass): walks at the hero behind a slab of ice. A shot flying at his face (within `arc` of straight on:
  // the cosine of the angle between its flight and his way to the hero, below −arc) shatters on the slab and does nothing:
  // arrows, spears, axes, darts, sling stones. Blows round the hero, from the side or from the sky land as on anyone.
  // After `hits` shots the slab bursts (drawn `cracked` from `crack` left on, `bare` after), and bare he walks `fast` × as fast
  shieldman: { name: 'Ледяной щитоносец', sprite: 'shieldman', hp: 44, speed: 18, dmg: 10, r: 6, xp: 5, from: 240, weight: 1.6,
              shield: { hits: 6, crack: 3, arc: 0.35, fast: 1.5, cracked: 'shieldmanCracked', bare: 'shieldmanBare' } },
  // Ледяная ворожея (pass): keeps her distance like a shaman, and every `every` s spins a hex of frost on her staff for
  // `windup` s and lets it fly where the hero stands: slow (`speed`), for `life` s. It bites lightly, and a hero it touches
  // is numbed for `numb.t` s: every one of his weapons runs on a clock `numb.rate` as fast (blades turn slower, bolts and
  // axes come seldom). Another hex while numbed starts the time again. A dash goes through it; a rowan ward takes it whole
  frostwitch: { name: 'Ледяная ворожея', sprite: 'frostwitch', hp: 30, speed: 22, dmg: 6, r: 5, xp: 5, from: 300, weight: 1.3,
              ranged: { keep: 82, every: 6.5, windup: 0.9, speed: 50, dmg: 4, r: 4, life: 4.5, hand: [6, -12], hex: true },
              numb: { t: 4, rate: 0.55 } },
  // Снежные ловчие (pass): come in twos with a rope of ice stretched between them (the second steps out of the snow beside
  // the first), and each makes for a point `span`/2 to one side of the hero, across the way they come, so the rope sweeps
  // over him. A hero the rope touches (within `w` of it, not dashing) is caught, if they stand at least `taut` × span apart:
  // a blow of `mul` × their bite, and his feet tangle (`slow` × speed for `t` s), at most once in `gap` s a pair; then they
  // run on past him (`pass` s at `run` × speed) and wheel round. Past `max` apart the rope goes slack and holds no one.
  // One fallen, the rope drops and the other walks on alone (`weight` is half a lone foe's: each comes with its mate).
  // `near`: the rope this close first, a tip; `pull`: the rope
  // draws them together when they stray past span
  trapper:  { name: 'Снежный ловчий',   sprite: 'trapper',  hp: 46,  speed: 23, dmg: 7,  r: 5,  xp: 3, from: 200, weight: 0.6,
              rope: { span: 58, max: 92, taut: 0.45, w: 3.5, mul: 0.85, slow: 0.5, t: 1.4, gap: 2.4, pass: 1.3, run: 1.15, near: 60, pull: 0.6 } },
  // Седая волчица (C279, pass): comes with a `brood` of snow wolves (`kin`), at most `max` at once and `gap` s apart. She
  // keeps `keep` (± `band`) off the hero at up to `trot`, above or below him where the screen is tall. Up to `pack` plain
  // wolves within `call` of the hero run with her: they stop biting at his heels, are `tough` × as hard to kill and circle
  // him `ring` off (at up to `run`, always the same way round, `spin`; `even` spreads them out). `first` s after she arrives,
  // then every `every` s, once `need` of them are in place and she is on screen, she sits and howls for `tell` s. For its
  // last `lock` s the wolves crouch, their eyes on the spot where he will be `lead` s on; `fix` s before the end the spot
  // stops moving. At the end they all leap at once and come down there together `fly` s later. In the air they pass over
  // him; one that touches him in the last `land` of the leap bites `bite` × as hard. If he is more than `clear` off the spot by then, those that got there (two or more) run into each other: `crash` of
  // its max HP off each, and it lies stunned `daze` s; else they run on `on` s and circle again. A dead wolf leaves a gap
  // in the ring. When she falls (or is driven off, charmed or lost) the pack breaks up; if she falls, it flees for `scare` s
  shewolf:  { name: 'Седая волчица',    sprite: 'shewolf',  hp: 140, speed: 42, dmg: 9,  r: 6,  xp: 9, from: 270, weight: 0.6,
              howl: { kin: 'wolf', max: 1, gap: 40, brood: 5, tough: 4, call: 130, pack: 6, ring: 46, run: 92, spin: 0.45, even: 0.5, keep: 80, band: 12, trot: 64,
                      first: 2.5, every: 6, need: 3, tell: 1.25, lock: 0.6, fix: 0.25, lead: 0.55, fly: 0.42, land: 0.4, on: 0.24, bite: 1.8, clear: 15, crash: 0.5, daze: 2, scare: 4 } },
  // Снежный барс (C237, pass): walks in like any foe; within `ring` + 2 × `band` of the hero it prowls: keeps `ring` off him
  // (± `band`) and slinks round him at up to `run` (faster than he walks) toward the spot behind his back (opposite the way
  // he last went). Once there (within `behind` rad of it), or after `wait` s of prowling, if on screen and in its band, it
  // crouches `crouch` s with a growl: the lane is locked then, aimed at where the hero will be `lead` s on, and it springs
  // along it at `speed` for as far as he is (+ `over`, at most `far`): a bite of `bite` × its own, and the leap ends there.
  // Then it stands `rest` s and prowls on, at least `cd` s before the next crouch. Prowling (past `near` of the hero) it is
  // pale against the snow (drawn at `hide`) and leaves pawprints. So many on the map at once (`max`)
  leopard:  { name: 'Снежный барс',     sprite: 'leopard',  hp: 38,  speed: 36, dmg: 8,  r: 5,  xp: 5, from: 300, weight: 1,
              prowl: { ring: 70, band: 16, run: 66, behind: 0.6, wait: 5, crouch: 0.65, lead: 0.5, speed: 240, over: 18, far: 170, bite: 1.5, rest: 0.8, cd: 3, max: 2, hide: 0.5, near: 36, step: 0.22 } },
  // Горностай-фигурист (pass, C397): skates about on fish-bone blades, weaving, and keeps `keep` away. With the hero nearer than `near` (and no nearer than `least`) he leaps (`jump` s, a turn in the air) to where a ring
  // will be and cuts it round the hero, `r` across half (elites `big` ×), `flat` as deep, its middle `lead` s ahead of a hero on the move: once round in `turn` s, he takes `guard` of each shot. The ring closed, the
  // floe shudders `crack` s and turns turtle: every foe on it goes into the water, held `swim` s: `share` of its health, elites `own`, a guardian `boss`; the hero `wound` × the skater's own blow, and he is slowed to `chill` for `cold` s.
  // It rolls `tip` s, the water stays open `open` s (a foe that walks in loses `late`; the hero wades), then freezes over. The skater bows (`bow` s) and the judges show their marks: `six` foes in one floe are a 6,0,
  // and `roses` crystals fly onto the ice. The hero runs into him as he cuts (within `touch`): he trips and spins off across the ice `slip` s from `sv` a second down to nothing, bowling foes over: `bowl` (grows with theirs) or
  // `bowlShare`, elites `own`, a guardian `boss`; then lies `down` s, blows do `frail`. The ring stays open and freezes over. Again after `every` s; at most `max` of them about
  ermine:   { name: 'Горностай-фигурист', sprite: 'ermine', hp: 76, speed: 40, dmg: 9, r: 6, xp: 8, from: 230, weight: 0.35,
              rink: { keep: [56, 80], near: 118, least: 26, first: 1.4, every: 6.5, weave: 3.1, jump: 0.55, r: 44, big: 1.15, flat: 0.74, lead: 0.75, turn: 3.2, guard: 0.4, crack: 0.3, tip: 0.8, open: 4.5, freeze: 1, bow: 1.4, swim: 2, share: 0.7, late: 0.3, own: 0.14, boss: 0.025,
                      wound: 2.2, chill: 0.55, cold: 1.6, six: 9, roses: 5, touch: 3, slip: 1.05, sv: 200, bowl: 14, bowlShare: 0.3, down: 2.1, frail: 1.7, max: 2 } },
  // Мумия-размотайка (dunes, C406): plods at the hero, arms out. From `reach` away she takes aim (`aim` s) and throws the loose end of her bandage (`fly` s, `lead` of his way ahead): within `catch` of where it falls it sticks to his
  // leg, else she reels it in (`reel` s) and may try `again` s later. Tied, it is as long as the way between them and `slack`. He runs from her: it goes taut, he is slowed to `slow`, and she spins like a top, drawn after him as a
  // reel on its thread (`haul` a second at most), up to `tow` from him (by `close` a second); every `step` of the way a turn is off her, `coils` in all; spinning, she takes `guard` of each shot, and every turn strikes the foes within `top`: `share` of their health, `dmg` at least
  // (grows with theirs), elites `own`, a guardian `boss`, thrown back by `kb`. Whoever is under the taut bandage trips and lies `trip` s (once in `rest` s). He stays or runs to her: she dances round him, `orbit` off, at `dance`, and winds
  // him up: whole in `swath` s, slower by `weigh` of it; running shakes it off in `shake` s, a dash in a quarter of it. Wound up, he stands `hold` s (a dash tears it) and it costs `wound` × her blow. All of it paid out, a bare shy skeleton in striped drawers is left:
  // it stands `shy` s, hands over them, and runs from him at `flee`, `bare` s in all, blows do `frail`, the crowd within `laugh` laughs `giggle` s; the bandage heals him `heal`, and `gems` crystals worth `xp` of the level's need fall, the first time. Then she takes the spare one out
  // of the drawers (`dress` s). Again after `every` s; farther than `far` it tears. At most `max` of them about
  mummy:    { name: 'Мумия-размотайка', sprite: 'mummy', hp: 90, speed: 26, dmg: 9, r: 6.5, xp: 8, from: 200, weight: 0.45,
              wrap: { reach: [34, 84], first: 1, every: 6, aim: 0.55, fly: 0.38, lead: 0.7, catch: 13, reel: 0.7, again: 2, slack: 12, coils: 7, step: 17, tow: 60, close: 24, haul: 300, slow: 0.82, guard: 0.4, top: 28, share: 0.22, dmg: 10, own: 0.07, boss: 0.012, kb: 150,
                      trip: 0.9, rest: 2.2, orbit: 25, dance: 92, swath: 2.8, shake: 1.4, weigh: 0.3, hold: 1.1, wound: 1.6, shy: 0.8, flee: 36, bare: 5, frail: 2, laugh: 72, giggle: 1.3, heal: 5, gems: 3, xp: 0.02, dress: 1.1, far: 170, max: 2 } },
  // Ash wastes
  cinder:   { name: 'Тлеющий уголёк',   sprite: 'cinder',   hp: 9,   speed: 21, dmg: 5,  r: 5,  xp: 1, from: 0,   weight: 10 },
  beetle:   { name: 'Огнежук',          sprite: 'beetle',   hp: 16,  speed: 28, dmg: 7,  r: 5,  xp: 2, from: 60,  weight: 5,
              burn: { r: 10, life: 3, dmg: 4 } },        // dies into a smouldering patch that burns the hero
  imp:      { name: 'Бес-поджигатель',  sprite: 'imp',      hp: 20,  speed: 30, dmg: 6,  r: 5,  xp: 4, from: 240, weight: 2.5, float: true,
              ranged: { keep: 70, every: 3.6, windup: 0.5, speed: 60, dmg: 6, r: 3, life: 4, hand: [6, -2] } },
  // burrows under the ash where nothing can reach it (`under`: no hits, no bites), creeping toward the hero; close in,
  // it marks the spot the hero stands on with a ring of cracks (`warn` s) and bursts out there, hurting whoever is
  // within `r` (× `hit` of its bite); then it stays up `up` s to be beaten, sinks for `dive` s and burrows again
  worm:     { name: 'Пепельный червь',  sprite: 'worm',     hp: 46,  speed: 34, dmg: 8,  r: 6,  xp: 5, from: 300, weight: 1.6,
              burrow: { near: 48, warn: 0.95, r: 15, hit: 1.4, up: 2.4, dive: 0.45, under: [1.6, 3], dig: 1.5 } },   // `dig`: speed × under the ash
  // runs at the hero; within `near` it swings round him in an arc, `orbit` away (one way or the other), at speed ×
  // `fast` for `lap` s, dropping a small flame every `every` s behind it: each catches after 0.3 s and burns `dmg` while
  // the hero stands in it, for `life` s. Then it runs in to bite, and after `rest` s may swing round again
  salamander: { name: 'Огненная саламандра', sprite: 'salamander', hp: 26, speed: 34, dmg: 6, r: 5, xp: 4, from: 200, weight: 2,
              trail: { near: 70, orbit: 46, fast: 1.6, lap: 2.6, every: 0.12, life: 2.4, r: 5, dmg: 4, rest: 2.4 } },
  // Пепельная наседка (ash): comes on slowly. From `first` s, every `every` s while the hero is within `near`, she squats
  // for `squat` s and lays a Жаркое яйцо `back` behind her (on the side away from him); no more than `max` of hers lie about
  brooder:  { name: 'Пепельная наседка', sprite: 'brooder', hp: 70, speed: 17, dmg: 8, r: 7, xp: 8, from: 270, weight: 1.1,
              lay: { first: 4, every: 7, near: 150, squat: 0.8, max: 3, back: 8, egg: 'emberEgg' } },
  // Жаркое яйцо: laid, never spawned. Lies still and harmless for `hatch` s, glowing hotter and cracking over the last
  // `crack`; then it bursts and `n` cinders worth `xp` each climb out round it, `ring` apart, over `rise` s. Broken first,
  // nothing hatches. `by`: who lays it (the bestiary's «Где»)
  emberEgg: { name: 'Жаркое яйцо', sprite: 'emberEgg', hp: 14, speed: 0, dmg: 0, r: 4, xp: 1, from: 0, weight: 0,
              egg: { hatch: 6, crack: 2, n: 3, into: 'cinder', ring: 8, xp: 1, rise: 0.35, by: 'brooder' } },
  // Жаробрюх (ash): a bloated ash beast, embers smouldering in its belly. Walks at the hero, at `rush` times its pace once
  // within `far`; within `near` it stops and swells for `fuse` s, a ring of radius `r` burning round it, then bursts: the
  // hero within it takes `hurt`, every foe within it `foe` (guardians and the lord `boss` of that) and is flung `kb`.
  // Felled before that, it bursts all the same `late` s later, but only on the foes: the fuse had not caught. Elites never swell
  bloater:  { name: 'Жаробрюх', sprite: 'bloater', hp: 100, speed: 22, dmg: 6, r: 6, xp: 4, from: 230, weight: 1.2,
              blast: { far: 70, rush: 1.7, near: 24, fuse: 1.1, r: 30, hurt: 18, foe: 40, boss: 0.25, kb: 120, late: 0.12 } },
  // Горнодув (C220): a stocky smith of the waste, forge bellows on his back, an iron nozzle in his hands. He walks at the
  // hero; within `near` of him (on screen, his `every` s past, `gap` s after anyone's last) he plants his feet and pumps
  // (`set` s: the fan of ground he will sweep shows on the ash), then sweeps a jet of flame from `start` to `len` long
  // through `arc` radians, centred where the hero stood, from one edge to the other in `sweep` s, and lowers the nozzle
  // (`cool`). The jet burns the hero it passes over once a sweep (`dmg`, `w` its width; dashing or flying, not), and every
  // foe in its way once (`foe`). No more than `max` of them alive
  // Печь-погорелица: a stove that outlived its village and got up on its brick feet. Within `near` she opens her door (`tell`), and
  // for `draw` s draws in whatever is before her: a cone `len` long, `half` to each side, turning after the hero at `turn` rad/s.
  // It pulls him at pull[0]–pull[1] units/s (the more the nearer), the crowd at foe[0]–foe[1]. A plain foe that gets to her mouth
  // is eaten: a mouthful, two if its radius is `big` or more. The door shut, she bakes (`bake`) and tosses out a loaf for each
  // `per` mouthfuls, `loaves` at most, `heal` health each, with the crystals of those eaten × `back`. Nothing eaten: she spits
  // `coal.n` coals at the hero instead. He himself, drawn in, is burnt (`bite` × hers) and spat out, `far` units in `spit` s.
  // Fed `need` mouthfuls in her life she chokes (`choke` s, a ring on the ground) and bursts: `boom` to all within `boomR`, the
  // hero `hurt` × her bite, `feast` loaves. An elite loses `whole` of her health instead and is hungry again. Behind the shut
  // door blows do `closed`, into the open one `opened`
  stove:    { name: 'Печь-погорелица', sprite: 'stove', hp: 130, speed: 15, dmg: 11, r: 10, xp: 14, from: 210, weight: 0.35,
              stove: { near: 104, least: 34, first: 1.4, every: 4.5, gap: 1.5, look: 2.4, tell: 0.9, draw: 3.2, ramp: 0.4, len: 122, half: 0.46, turn: 0.55, pull: [14, 40], foe: [44, 110],
                       mouth: 11, grab: 7, big: 7, need: 14, per: 3, loaves: 4, heal: 5, back: 1.2, bake: 1.3, toss: 0.18, fly: 0.6, land: [24, 46], bite: 1.6, spit: 0.32, far: 66,
                       coal: { n: 4, gap: 0.16, fly: 0.95, r: 9, dmg: 8, foe: 16, wide: 26 }, choke: 1.3, boom: 48, boomR: 62, boomKb: 170, hurt: 1.5, feast: 5, whole: 0.4, closed: 0.7, opened: 1.5, max: 2 } },
  // Костяной пожарный (ash, C415): plods at the hero. From `near` away he sets down a barrel with a hand pump (`set` s) and runs off sideways from it, paying out his hose (`run` a second, `len` long, by `lean` nearer the hero): from its end
  // water beats at the hero for `water` s: up to its full strength in `build` s, `reach` far, `w` to each side, turning after him at `turn` rad/s. It shoves him (`push`: near, far), stings `sting` × his blow every `beat` s, carries the
  // crowd off (`crowd` a second, `soak` a beat, grows with theirs) and puts out what burns. The hero within `foot` of the hose stands on it: the water fails in `fail` s and the hose swells in `swell` s, leaking: every `leak.every` s those
  // within `leak.r` are shoved off. He steps off (or it is swollen whole): swollen less than `least`, a squirt in the fireman's face and no more; else the hose tears itself out of his hands and he flies on it, `fly` s (the more, the more swollen),
  // at `v`, no farther than `leash` from the barrel, now here, now there, where the crowd is thickest; those within `hit` lose `share` of their health, `dmg` at least (grows with theirs), elites `own`, a guardian `boss`, thrown by `kb`, again
  // `again` s later. Then he sits in a puddle `sit` s, blows do `frail`; while he is at it he takes `guard` of each. The first time it heals `heal`, and `gems` crystals worth `xp` of the level's need fall. Not stepped on, he winds the hose up
  // (`pack` s). Again after `every` s. Farther than `far` he gives up. One hose at work at a time, at most `max` of them about
  fireman:  { name: 'Костяной пожарный', sprite: 'fireman', hp: 120, speed: 24, dmg: 9, r: 6.5, xp: 8, from: 260, weight: 0.28,
              hose: { near: [40, 88], first: 1.2, every: 6, set: 0.7, run: 125, len: 54, lean: 0.35, water: 6, build: 0.6, reach: 98, w: 5, turn: 0.6, push: [60, 28], sting: 0.3, beat: 0.6, crowd: 110, soak: 5,
                      foot: 6, fail: 0.25, swell: 1.5, least: 0.16, leak: { every: 0.3, r: 26, kb: 150 }, fly: [0.9, 2.3], v: 205, leash: 78, hit: 8, share: 0.28, dmg: 13, own: 0.08, boss: 0.012, kb: 190, again: 1,
                      sit: 2.6, frail: 1.8, guard: 0.35, heal: 5, gems: 3, xp: 0.02, pack: 0.9, far: 165, max: 2 } },
  bellows:  { name: 'Горнодув', sprite: 'bellows', hp: 56, speed: 22, dmg: 6, r: 6, xp: 6, from: 320, weight: 1.1,
              jet: { near: 84, first: 2.5, every: 6.5, gap: 2.5, set: 0.9, sweep: 1.2, cool: 0.8, arc: 1.3, start: 6, len: 80, w: 4, dmg: 10, foe: 16, max: 2 } },
  // Огнёвка: a grey ash moth, come in flocks (`pack`), fluttering side to side (`flut`). Every `scan` s an unlit one looks
  // for fire within `see` (a smouldering patch, a burning foe, a moth alight) and flies at it (× `seek`); touching it,
  // it catches fire. Alight, for `lit` s it rushes at the hero (× `rush`), setting alight every foe it brushes (`catch` s,
  // `burn` a tick), then bursts: on the hero, where its fire runs out, or where it is felled (sparing the hero if `spare`),
  // burning whoever is within `r`: the hero × `hurt` of its bite, foes `foe` × their toughness (a guardian × `boss`).
  // So many on the map at once (`max`)
  firemoth: { name: 'Огнёвка', sprite: 'firemoth', hp: 6, speed: 30, dmg: 3, r: 4, xp: 1, from: 150, weight: 2, float: true, pack: 4,
              moth: { see: 70, scan: 0.25, seek: 1.4, flut: 16, lit: 4, rush: 2.1, catch: 1.6, burn: 3, r: 20, hurt: 3.5, foe: 14, boss: 0.25, kb: 50, max: 12, gap: 0.25, spare: false } },
  // Misty marsh
  mudling:  { name: 'Тинник',           sprite: 'mudling',  hp: 9,   speed: 20, dmg: 5,  r: 5,  xp: 1, from: 0,   weight: 10 },
  gnat:     { name: 'Гнус',             sprite: 'gnat',     hp: 4,   speed: 42, dmg: 3,  r: 4,  xp: 1, from: 30,  weight: 4, wobble: true, float: true },
  // Жабий язык (C257): a toad sitting between leaps snaps up a glowing shot (an orb or a hex, not an arrow, a quill or a
  // drop) that flies within `reach` of its mouth, as if it were a moth: the shot is gone. Then it sits `sit` s more, its
  // belly glowing `glow` s, and can snap again after `cd` s. The sound no oftener than `gap` s
  toad:     { name: 'Жаба-прыгунья',    sprite: 'toad',     hp: 15,  speed: 10, dmg: 6,  r: 5,  xp: 2, from: 55,  weight: 5,
              charge: { range: 999, windup: 0.32, dash: 0.3, speed: 150, rest: 0.2, cd: 0.8, hop: true },   // moves in leaps
              tongue: { reach: 30, cd: 2.5, sit: 0.4, glow: 1.5, gap: 0.2 } },
  angler:   { name: 'Болотный удильщик', sprite: 'angler',  hp: 30,  speed: 20, dmg: 7,  r: 6,  xp: 5, from: 300, weight: 0.9,
              hook: { keep: 62, range: 105, near: 26, first: 2, every: 8, gap: 3, windup: 0.9, speed: 160, len: 115, r: 3, back: 240,
                      pull: 210, to: 16, hit: 0.6, lure: [5, -6] } },   // casts a hook down the line he shows; on the hero it drags him in.
                                                                      // `lure`: where the line starts, in world units from his centre (facing right)
  // Кикимора (marsh): keeps at a distance like a caster and now and then (ready, on screen, `near`..`range` from the hero,
  // no other one just threw: `gap`) gathers a clump of mire over her head for `windup` s, then flings it where the hero
  // will be `lead` s on if he keeps going. It flies `fly` s (the spot is marked on the ground); a hero within `hit` of
  // it is struck (`dmg`); it leaves a puddle `r` across for `life` s in which he wades as in the mire
  kikimora: { name: 'Кикимора',         sprite: 'kikimora', hp: 32,  speed: 20, dmg: 6,  r: 6,  xp: 5, from: 270, weight: 1.1,
              muck: { keep: 70, range: 125, near: 24, first: 2.5, every: 7, gap: 2.5, windup: 0.75, fly: 0.85, lead: 0.1, reach: 130, hit: 9, dmg: 8, r: 15, life: 8, rest: 0.4 } },
  // Бобр-запрудник (marsh): walks in like any walker. Ready (`first` s after he comes, then about every `every`), on screen,
  // `near`..`range` from the hero and no dam begun by anyone in the last `gap` s, he stops and slaps the water with his tail
  // for `windup` s: pale outlines show where the logs will rise, `ahead` past where the hero will be by then if he keeps on
  // his way. Then `n` logs, `step` apart, rise across that way: each a heap of radius `log` that walkers and the hero go
  // round (gnats, bats and spirits fly over it, a dash jumps it). The dam stands `life` s and sinks over the last `sink`;
  // with `max` dams standing a new one sends the oldest under. A moment to get his breath (`rest`), and he waddles on
  beaver:   { name: 'Бобр-запрудник',   sprite: 'beaver',   hp: 40,  speed: 24, dmg: 7,  r: 6,  xp: 5, from: 240, weight: 1.1,
              dam: { near: 24, range: 120, first: 3, every: 9, gap: 3.5, windup: 0.9, ahead: 26, n: 5, step: 9, log: 5, life: 11, sink: 0.8, rest: 0.6, max: 3 } },
  // Водомерка (C221, marsh): a long-legged bug as big as a cat that skates the marsh in straight runs and does not swerve
  // to chase the hero. A push of its oars (`push` s) sends it up to `speed`, then it glides `glide` s, slowing to `min` ×
  // that, and pushes again the same way. It sets off, and turns round once it is `margin` past an edge of the screen, on
  // a line through where the hero stands; it bounces off the hero when it runs into him. On the mire it skates `pool` ×
  // as fast. Once it is past him (he is behind it, within `spray.near`), each stroke flings `spray.n` drops back at him,
  // `spray.spread` rad apart, flying at `spray.speed` for `spray.life` s; each stings for `spray.dmg`. So many at once (`max`)
  strider:  { name: 'Водомерка',        sprite: 'strider',  hp: 22,  speed: 40, dmg: 6,  r: 5,  xp: 3, from: 280, weight: 1.6,
              skate: { speed: 140, push: 0.1, glide: 0.6, min: 0.4, pool: 1.4, margin: -8, max: 3,
                       spray: { near: 64, n: 3, spread: 0.32, speed: 110, life: 0.65, r: 1.6, dmg: 4 } } },
  // Цапля (C256, marsh): a tall grey wading bird that waits for the hero in the mire on his way. She flies to the pool
  // nearest the spot `ahead` steps before him along the way he goes (none nearer him than `near`, none another heron
  // holds; she looks `scan` cells round it), at `fly`, `lift` px up, and lands in it. Standing there she can't be
  // pushed off. Once he is within `reach` + his own size she draws her neck back (`tell` s, the line locked on where he
  // will be by then if he keeps on, × `lead`) and strikes along it `reach` far: the first one on the line takes it, the
  // hero (`dmg`) or a foe (`foe`, thrown back `kb`), so a foe between them shields him. A foe as weak as `eat` within
  // reach when he is not is her prey too: she spears it and swallows it (`gulp` s). The beak is out `strike` s, then she
  // stands `rest` s. Once he is `leave` from her she flies on; `land` s after landing she may strike. So many at once
  // (`max`)
  heron:    { name: 'Цапля',            sprite: 'heron',    hp: 40,  speed: 24, dmg: 6,  r: 6,  xp: 5, from: 260, weight: 1.2,
              jab: { reach: 40, w: 4, tell: 0.5, lead: 0.8, strike: 0.12, dmg: 13, foe: 30, kb: 30, rest: 1.3, ahead: 70, near: 46, scan: 2,
                     leave: 150, fly: 100, lift: 12, land: 0.5, eat: 15, gulp: 1, max: 3 } },
  // Рак-свистун (marsh, C388): «когда рак на горе свистнет». He walks tail first, as crayfish do, and keeps `keep` away. With the hero nearer than `near` (and no nearer than `least`) he heaves up a hill of mud under
  // himself (`dig` s, `hill` across), climbs on it with a clay whistle and blows `beats` times: `tell` s to fill his cheeks, redder each time, `gap` s after. A whistle runs out from the hill at `run` a second, `reach` far
  // (the last one `last` × as far), and carries off every foe it meets, away from the hill: `push` units in `slide` s (elites half as far); one so carried that runs into the hero wounds for `bite` × its own blow.
  // On the hill he takes `guard` of each shot. The hero runs up it (within `touch` of its edge): the crayfish is shoved off and lies on his back `back` s, blows do `frail`, and the whistle is the hero's: `shrill` blasts,
  // the first in `soon` s, then every `each` s, `mine` far round him: `hit` (grows with theirs) or `share` of their health, elites `own`, a guardian `boss`, dazed `daze` s where they stop. Again after `every` s; at most `max` of them about
  cray:     { name: 'Рак-свистун', sprite: 'cray', hp: 64, speed: 27, dmg: 9, r: 7, xp: 8, from: 230, weight: 0.35,
              whistle: { keep: [58, 82], near: 100, least: 40, first: 1.2, every: 7, dig: 0.9, hill: 14, touch: 5, tell: 1.15, beats: 3, gap: 0.7, off: 0.6, run: 170, reach: 130, last: 1.3, push: 66, slide: 0.42, aim: { cos: 0.3, far: 115, over: 24, v: 215, n: 6 }, bite: 1.25,
                         guard: 0.6, back: 3.6, frail: 1.7, shrill: 3, soon: 0.2, each: 2, mine: 96, hit: 9, share: 0.16, own: 0.05, boss: 0.012, daze: 0.8, max: 2 } },
  drowned:  { name: 'Утопленник',       sprite: 'drowned',  hp: 24,  speed: 22, dmg: 9,  r: 6,  xp: 3, from: 130, weight: 4,
              rise: { delay: 1.4, hp: 0.6 } },           // sinks when beaten, then gets up once more
  // Fallen outpost (ruins)
  rat:      { name: 'Крыса',            sprite: 'rat',      hp: 7,   speed: 30, dmg: 4,  r: 4,  xp: 1, from: 0,   weight: 10 },
  // `stick` (C245): an arrow sticks in the first foe on its line (not the archer, nor fliers, ghosts or ones out of reach),
  // which takes `mul` × the arrow's damage, pushed `kb` along its flight: keep the crowd between you and the archers
  archer:   { name: 'Мёртвый стрелок',  sprite: 'archer',   hp: 18,  speed: 24, dmg: 6,  r: 5,  xp: 3, from: 220, weight: 2,
              ranged: { keep: 74, every: 3.6, windup: 0.6, speed: 85, dmg: 6, r: 2.5, life: 3, hand: [8, -2], arrow: true, stick: { mul: 2, kb: 40 } } },   // arrows fly faster than hexes
  armored:  { name: 'Ржавый латник',    sprite: 'armored',  hp: 60,  speed: 16, dmg: 12, r: 7,  xp: 6, from: 200, weight: 3, armor: 3, plates: true },   // each hit loses `armor` damage (at least 1 gets through)
  // keeps his distance and every `every` s raises `n` of `type` around him (runes glow for `windup` s first, then they
  // climb out for `rise` s), never more than `max` at once; the raised give `xp` and crumble to dust when he falls
  necro:    { name: 'Костяной жрец',    sprite: 'necro',    hp: 34,  speed: 22, dmg: 6,  r: 5,  xp: 6, from: 320, weight: 1.4,
              raise: { keep: 80, every: 8, first: 2.5, windup: 1.1, n: 3, ring: 22, max: 6, type: 'skeleton', xp: 1, rise: 0.8, hand: [8, -14] } },
  // Мёртвый дозорный walks his rounds along a leg aimed close past the hero, his lantern lighting a cone `len` long and
  // `cone` (half-angle) wide ahead of him. While he is on screen and the hero stands in the light, his eye fills; held
  // there `spot` s, he stops and blows his horn for `horn` s (kill him now and nobody comes), then the garrison (`call`)
  // climbs out of the rubble round him (`ring`, rising `rise` s, worth `xp` each) and his lantern is shuttered `rest` s.
  // Out of the light the eye empties `cool` × as fast. He walks `legs` legs, `turn` s at each end, then goes; `max` at once
  sentry:   { name: 'Мёртвый дозорный', sprite: 'sentry',   hp: 40,  speed: 19, dmg: 7,  r: 5,  xp: 3, from: 250, weight: 1.2, lamp: [8, -4],
              watch: { len: 80, cone: 0.4, off: 26, past: 70, turn: 0.7, legs: 4, spot: 0.6, cool: 0.6, horn: 1, rest: 9, max: 2,
                       call: [['skeleton', 5], ['armored', 2]], ring: 22, rise: 0.8, xp: 1 } },
  // Павший знаменосец: holds back about `keep` from the hero behind the crowd, the garrison's banner up; every foe within
  // `r` of him (not guardians, not another bannerman) marches `speed` times as fast. So many on the field at once (`max`)
  bannerman: { name: 'Павший знаменосец', sprite: 'bannerman', hp: 50, speed: 15, dmg: 7, r: 6, xp: 6, from: 300, weight: 1.2,
               banner: { r: 64, flat: 0.8, speed: 1.35, keep: 72, max: 2 } },
  // Каторжник (ruins): a dead convict still dragging his iron ball on a `chain`. Within `near` of the hero (and on screen,
  // `gap` s after any other convict started) he swings it up for `wind` s (a red ring shows its path), then whirls it
  // round himself for `spin` s on an oval R wide (`sq` of that deep, as rings lie on the ground), `w` rad/s, walking at
  // `walk` of his pace. The ball (radius `ball`) strikes the hero it passes over for dmg × mul and smashes every other
  // foe it meets once a whirl (`foe`, thrown out by `kb`). Then he reels for `dizzy` s, standing, struck `frail` times harder.
  // Not `whirl`: that flag is the Пыльник's (a funnel takes it); sharing the name made sandlings walk like convicts
  convict:  { name: 'Каторжник',        sprite: 'convict',  hp: 110, speed: 15, dmg: 10, r: 7,  xp: 8, from: 280, weight: 0.9,
              chainBall: { chain: 13, first: 2.5, every: 7.5, near: 50, gap: 4, wind: 0.9, spin: 2.2, R: 30, sq: 0.7, w: 6.5, walk: 0.3,
                           ball: 5, mul: 1.3, foe: 35, kb: 110, dizzy: 1.5, frail: 1.5 } },
  // Самострельщик (ruins): a dead crossbowman of the garrison with a siege crossbow on his shoulder. Within `near` of the
  // hero (on screen, `every` s after his last stand) he sets it on its forked stand (`set` s) and takes aim for `aim` s:
  // a red line runs from the bow, following the hero at `turn` rad/s, and `lock` s before the shot it stops. The heavy
  // quarrel flies `len` along that line at `speed` through everyone on it: the hero takes dmg, every foe `foe` (thrown
  // on by `kb`). `shots` shots from one stand, `reload` s apart (he cranks the string back), then he packs it up
  // (`pack` s) and walks on, keeping `keep` off (he comes on while off screen). At most `max` of them about, and `gap` s
  // between any two shots.
  arbalist: { name: 'Самострельщик',   sprite: 'arbalist', hp: 44,  speed: 20, dmg: 6,  r: 6,  xp: 6, from: 300, weight: 1.1,
              siege: { keep: 80, near: 150, first: 2, every: 5, set: 0.6, aim: 1.3, lock: 0.45, turn: 2.2, len: 320, speed: 500,
                       w: 3, dmg: 12, foe: 30, kb: 80, reload: 2.2, shots: 2, pack: 0.6, gap: 1.5, max: 2, nose: 8 } },
  // a tower off a giant's chessboard, as tall as a man and all of stone: no blow moves it, and a whole one takes only `cut` of
  // each. It goes as a rook does, straight along a row or a column: a hop of `cell` (`air` s in the air), then `hop` s of rest, first
  // the way that brings it onto the hero's row or column (it reckons where he will be `lead` s on). Standing on his line
  // (off it by less than `lane`) and within `near`, it takes aim for `tell` s: the squares it is about to cross light up. Then
  // it slides along them at `speed`, `past` beyond him (`min`..`far` in all), crushing every foe on the way (`foe` + `part` of
  // its health, `elite` of an elite's, thrown aside by `kb`), breaking lanterns, and hitting the hero for `bite` × its blow if he
  // is still on them. It ends the slide stuck askew for `jam` s, taking `frail` × each blow. A guardian or another tower in its
  // way stops it short, and it cracks (`crack` of its health). `every` s between slides, `gap` s between any two towers' slides;
  // at most `max` of them about.
  castle:   { name: 'Каменная тура',   sprite: 'castle', hp: 80,  speed: 19, dmg: 11, r: 8,  xp: 9, from: 260, weight: 1.1,
              rank: { cell: 15, hop: 0.8, air: 0.28, lead: 0.4, lane: 6, near: 140, first: 1.5, every: 2.4, gap: 0.8, tell: 0.85, speed: 190,
                      min: 60, past: 55, far: 190, foe: 36, part: 0.35, elite: 0.15, kb: 190, bite: 1.6, jam: 1.7, cut: 0.4, frail: 1.7, crack: 0.6, max: 2 } },
  // Кружевница (ruins, C379): a spider in a lace cap who has nobody left to make lace for. She keeps `keep` away and walks round the hero; with him within `near` she rattles her
  // bobbins (`tell` s) and throws threads (`fly` s) to up to `n` plain foes no bigger than `big` within `far` of her, none whose thread would pass within `clear` of him, no two nearer than `apart` radians about him. Then, `beats` times: they walk on
  // for `walk` s (the first time `soon`) but come no nearer than `hold`, she hoists them all at once (`lift` s; a red ring for each glides after him, `glide`: how close it keeps: one where he will be in `lead` s, one just before him, two abreast of the first, `spread` away), then the rings stop and they leap there (`leap` s, `reach` at most);
  // one that comes down within `r` of him wounds for `bite` × her blow. On a thread they take `guard` of each shot. He runs across a thread (nearer than `w` to it, between `cut` of its length, `grace` s after
  // it took hold) and it snaps: whoever hung on it falls, loses `hit` + `part` of his health and lies `daze` s. `need` snapped in one go (or all, if there were fewer), and the ends wind round her: `tangle` s on her back, blows do `frail`.
  // Felled, she lets them all fall: `fall` of their health. Threads longer than `len` slip off. Again after `every` s; at most `max` of them about
  lacer:    { name: 'Кружевница', sprite: 'lacer', hp: 70, speed: 30, dmg: 9, r: 7, xp: 8, from: 230, weight: 1,
              lace: { keep: [60, 84], near: 116, first: 1.2, every: 5, tell: 0.7, n: 4, big: 9, far: 125, clear: 16, apart: 0.8, hold: 46, fly: 0.3, beats: 4, soon: 0.7, walk: 1.5, lift: 0.7, leap: 0.44, reach: 130, glide: 10, lead: 0.46, spread: 21, r: 14, bite: 1.2,
                      guard: 0.4, cut: [0.1, 0.88], w: 5, grace: 0.4, hit: 14, part: 0.4, daze: 2.4, need: 3, tangle: 3.4, frail: 1.6, fall: 0.5, len: 180, max: 2 } },
  // Crystal mines
  shardling:{ name: 'Осколыш',          sprite: 'shardling', hp: 9,  speed: 33, dmg: 5,  r: 4,  xp: 1, from: 0,   weight: 10 },
  // a stone glutton that goes for the experience lying about rather than the hero: a gem within `range` that the hero
  // is not already pulling in, it hurries to (`rush` × its speed) and swallows. Each point of experience inside adds `hp`
  // health (`hpMax` at most in all); past each of `stages` ([swallowed, sprite, size]) it grows. Killed, it gives back `back` × all it swallowed.
  gemeater: { name: 'Рудоед',           sprite: 'gemeater', hp: 50,  speed: 26, dmg: 8,  r: 6,  xp: 3, from: 270, weight: 2,
              eat: { range: 85, rush: 1.25, hp: 3, hpMax: 200, back: 1.5, stages: [[0, 'gemeater', 1], [8, 'gemeater2', 1.3], [20, 'gemeater3', 1.65]] } },
  miner:    { name: 'Мёртвый рудокоп',  sprite: 'miner',    hp: 46,  speed: 18, dmg: 10, r: 6,  xp: 5, from: 190, weight: 3, armor: 1, lamp: [5, -11] },   // the helmet turns the lightest blows; its lamp (offset from the sprite centre) still burns
  // Жильный многоног (Хрустальные копи): `n` plated parts in a chain, `gap` apart; the head hunts weaving `weave` rad at `weaveF`,
  // each part follows the one ahead (up to `catchup` × its speed). The head has `headHp` × health and bites full; a part bites
  // `bodyDmg` ×. A part whose front falls grows a head and hunts on its own: cut in the middle, it is two. `max` chains at once
  crawler:  { name: 'Жильный многоног', sprite: 'crawler', hp: 12,  speed: 27, dmg: 9,  r: 5,  xp: 1, from: 230, weight: 1.1,
              chain: { part: 'crawlerSeg', n: 8, gap: 5.5, max: 2, weave: 0.7, weaveF: 2.4, catchup: 1.9, pull: 20, headHp: 2, bodyDmg: 0.6 } },
  // Кварцевый звонарь: keeps about `keep` off like a caster. Ready, on screen and no other one rang in the last `gap` s, he
  // raises his quartz fork for `tell` s (pale lanes already run out from him where the ring will open), then strikes it:
  // a ring of sound `band` thick runs out from his feet at `speed` to `reach`. It has `gaps` openings `gapW` rad wide;
  // a hero whose foot the band crosses outside an opening (not dashing) is struck for `hurt`, once a ring. Again after `every` s
  ringer:   { name: 'Кварцевый звонарь', sprite: 'ringer', hp: 34, speed: 19, dmg: 7, r: 6, xp: 5, from: 260, weight: 1,
              ring: { keep: 58, range: 105, near: 22, first: 3, every: 9, gap: 3.5, tell: 0.9, speed: 62, reach: 125, band: 5, gaps: 3, gapW: 0.62, hurt: 7, rest: 0.5 } },
  // Гоблин-подрывник (mines): a goblin with a bag of black-powder charges who keeps `keep` off the hero and strafes like
  // a caster. Ready (every `every` s, the first after `first`), on screen, within `range` and no other one just went
  // (`gap`), he lights a fuse (`light` s, a spark over his head) and runs in at `run` times his pace toward where the hero
  // will be `lead` s on, until he is `near` it (or `dash` s are up), crouches `plant` s and sets the charge at his feet.
  // Then he runs off for `flee` s. The charge smoulders: from `arm` s on, a hero (not dashing) within `trip` of it makes
  // it flare, and it goes off `fuse` s later; left alone `wait` s it catches by itself and burns `burn` s. The burst: a
  // hero within `r` takes `dmg` (grows with the night like a bite); every foe within it takes `foeDmg`, the goblin too,
  // and a cloud of Гремучий газ it touches catches. No more than `max` about at once
  sapper:   { name: 'Гоблин-подрывник', sprite: 'sapper', hp: 20, speed: 30, dmg: 5, r: 5, xp: 4, from: 200, weight: 1.6,
              sap: { keep: 75, first: 2, every: 6, light: 0.45, range: 130, run: 2.1, lead: 1.2, near: 16, dash: 2.2, plant: 0.35, flee: 1.3,
                     arm: 0.6, trip: 15, fuse: 0.45, wait: 10, burn: 1.5, r: 18, dmg: 12, foeDmg: 26, gap: 1.5, max: 2 } },
  // Слепыш (C242, mines): a blind digger that hunts by the hero's steps. Till it hears him it walks in like any foe.
  // A hero on the move within `r` of it is heard (one who creeps, the stick pushed part way, from that part of `r`, but
  // no less than `hush` of it; a dash from `loud` times as far): it runs at `run` (faster than he walks) for him, and
  // its bite at the run is `bite` × its own. Once he has stood still `still` s it loses him: it stops and listens
  // `listen` s, then creeps (`creep` × its pace) to spots up to `wander` round where it last heard him, a new one every
  // `sniff` s, till a step is heard again. While one hears him, his steps ring on the ground (`ring` s apart). No more
  // than `max` about at once
  mole:     { name: 'Слепыш', sprite: 'mole', hp: 32, speed: 20, dmg: 8, r: 6, xp: 5, from: 300, weight: 1,
              hear: { r: 90, hush: 0.25, loud: 1.5, run: 70, bite: 1.3, still: 0.3, listen: 1.4, creep: 0.7, wander: 36, sniff: 1.6, ring: 0.3, max: 3 } },
  // Передразница (mines): within `near` of the hero she curtsies for `bow` s while a line of light settles on the floor
  // midway between them, square to the way from one to the other; then for `dur` s she wears his shape in crystal and is his
  // reflection across that line: he goes along it and so does she, he comes nearer and so does she. The line lets him no
  // further than `lead` off: it is drawn after him. She catches up at `pace` (and hums a waltz, a note a `beat`); moving at `min` or faster she cuts whoever is in
  // her way (`foe` + `part` of their health, an elite `elite`, each again after `again` s, thrown `kb`), and every cut is a
  // crack: at `need` of them she shatters. So she does if they meet on the line (`bump` × her bite, nothing in a dash). The
  // splinters strike all within `boomR` for `boom`. Every `shard.every` s she flings a splinter straight across at him. In the
  // dance blows do only `guard`; `tired` for as long after it, they do `frail`. An elite loses `whole` of her health instead
  mime:     { name: 'Передразница', sprite: 'mime', hp: 46, speed: 27, dmg: 10, r: 6, xp: 7, from: 240, weight: 1,
              mime: { near: 100, first: 1, every: 4.5, bow: 1.1, dur: 8, lead: 33, gap: 26, pace: 330, min: 16, beat: 0.3, foe: 14, part: 0.34, elite: 0.05, again: 0.5, kb: 95, need: 8,
                      bump: 1.5, boom: 24, boomR: 46, boomKb: 160, gems: 4, guard: 0.3, frail: 1.6, tired: 1.6, whole: 0.35, far: 175, max: 2,
                      shard: { first: 0.9, every: 1.5, tell: 0.45, dmg: 6, speed: 98, r: 3, life: 2.4 } } },
  // Железняк (mines, C370): a beetle grown round a vein of lodestone, his jaws a horseshoe magnet. Within `near` he stands still and hums (`hum` s):
  // `n` pieces of old iron stir (the first time dug out of the floor, `ring` away, one `behind` the hero, so that its lane always runs through
  // him), each with a lane to the beetle on the floor. Then they fly to him (`fly` s, faster and faster) and strike whoever stands in the lane, `w` to either
  // side: the hero for `hurt` × his bite, foes for `foe` + `part` of their health (elites `elite`, guardians `boss`). He wears them for `wear` s (blows do `guard`,
  // he goes at `pace`), stops and turns his poles about (`flip` s, lanes outward, the first at the hero), and casts the lot off, `reach` far in `out` s. Then he
  // lies spent (`spent` s, blows do `frail`). The iron stays where it fell, and next time it comes back from there, if within `far`; the hero can pick
  // it up (`grab`; a coin of `coin` each). If none is left to come he hums in `vain` and lies spent for so long. Again after `every` s. Felled with the
  // iron on, he sheds it as coins; iron with no master rusts away in `rust` s
  lode:     { name: 'Железняк', sprite: 'lode', hp: 72, speed: 22, dmg: 9, r: 8, xp: 8, from: 215, weight: 0.9,
              lode: { near: 112, first: 1.5, every: 4, hum: 1, n: 5, ring: [56, 88], behind: [32, 48], far: 135, fly: 0.5, w: 6, hurt: 1.2, foe: 14, part: 0.35, elite: 0.07, boss: 0.012, kb: 110,
                      wear: 2.8, pace: 0.85, guard: 0.35, flip: 0.85, reach: [66, 94], out: 0.42, spent: 2.2, frail: 1.6, vain: 3, grab: 11, coin: 1, max: 2, rust: 9 } },
  // Singing sands
  sandling: { name: 'Пыльник',          sprite: 'sandling', hp: 9,   speed: 30, dmg: 5,  r: 4,  xp: 1, from: 0,   weight: 10, wobble: true, whirl: true },   // `whirl`: wobbles like a bat but stays on the sand, so a funnel takes it
  // `sting`: closer than `near` he stops and rears his tail (`windup` s), then it comes down where the hero stood
  // (up to `reach` from him): whoever is within `r` of that spot takes `mul` times his bite. Again after `every` s
  // Пустынный гриф (dunes): circles high over the hero (`orbit` wide), out of reach of every blow: only its shadow crosses
  // the sand. Every `every` s or so (the first after `first`), while on screen, it hangs still for `aim` s and a lane on
  // the sand shows its dive: from its shadow through where the hero will be in `lead` s, and `over` beyond. Then it
  // dives along the lane at `speed`, low enough to bite and to be hit, and climbs back up for `rise` s. After `dives`
  // dives it flies off for good; no more than `flock` circle at once. `height`: how high it flies, in render pixels
  vulture:  { name: 'Пустынный гриф',   sprite: 'vulture',  hp: 30,  speed: 42, dmg: 12, r: 6,  xp: 5, from: 240, weight: 1.6,
              dive: { orbit: 62, height: 26, first: 4, every: 5.5, aim: 0.75, lead: 0.3, speed: 200, over: 34, rise: 0.7, dives: 4, flock: 3 } },
  // Поющий лик (Поющие пески): a statue head sunk in the sand, put down `ahead` on the hero's way; it does not move or bite.
  // Once the hero is within `near`, it wakes for `wake` s (its eyes kindle, the arc it will sweep shows on the sand), then sings:
  // a ray `len` long and `w` rad wide turns `turn` rad/s through `sweep` rad, centred on where the hero stood; in it the hero
  // takes `dmg` every `tick` s. Then `rest` s of silence. Far behind (`far` × the view) it sinks away; `max` at once
  face:     { name: 'Поющий лик',       sprite: 'face',     hp: 80,  speed: 0,  dmg: 0,  r: 9,  xp: 6, from: 200, weight: 1.1,
              song: { ahead: 150, cone: 0.9, near: 80, wake: 1.1, len: 78, w: 0.24, turn: 1.5, sweep: 4.2, tick: 0.25, dmg: 12, rest: 6, max: 2, far: 1.1 } },
  // Ветродуй (Поющие пески): keeps `keep` from the hero. Ready (`first`, then about every `every` s) with the hero within
  // `range` and on screen, and `gap` s after any other one blew, he plants his feet and fills his cheeks (`tell` s; a pale
  // wedge on the sand shows the way he will blow), then blows sand along it for `blow` s: `len` long, `arc` rad to each side.
  // A hero in it is pushed away from him at up to `push` (half that at the far end; he can still walk out sideways; a dash
  // goes through) and the grit stings him once a blast, `sting` times his bite. Then `rest` s
  blower:   { name: 'Ветродуй',         sprite: 'blower',   hp: 30,  speed: 22, dmg: 6,  r: 6,  xp: 5, from: 230, weight: 1.2,
              blow: { keep: 62, range: 88, first: 3, every: 8, gap: 3, tell: 0.9, blow: 1.1, len: 95, arc: 0.34, push: 80, sting: 0.6, rest: 0.6 } },
  // Солнцелов (Поющие пески): a desert hermit with a great polished lens on a staff. He keeps `keep` off; with the hero
  // within `near` and on screen, `first` s and then about `every` s after his last, and `gap` s after any other one, he
  // plants the staff and lifts the lens (`set` s), then holds it up for `hold` s: a spot of sunlight lights up on the
  // sand `start` short of the hero's feet on his side and creeps after them at up to `speed` (getting going at `acc`),
  // no farther than `reach` from him, growing from `r0` to `r` over `grow` s (`sq` of that deep, as it lies on the sand).
  // Once the hero's feet have been in it `grace` s in a row he burns: the bite every `tick` s (a dash goes through).
  // Every foe in it takes `foe` every `tick` (not the bearer, not a boss). Then he lowers the lens (`cool` s) and walks
  // on. The light goes out when he falls or is scared off. At most `max` of them about
  lensman:  { name: 'Солнцелов',        sprite: 'lensman',  hp: 40,  speed: 19, dmg: 6,  r: 6,  xp: 6, from: 270, weight: 1.1,
              lens: { keep: 90, near: 160, first: 2.5, every: 7, gap: 2, set: 0.8, hold: 5, cool: 0.7, start: 46, speed: 30, acc: 70,
                      reach: 190, r0: 3, r: 11, grow: 0.7, sq: 0.6, grace: 0.35, tick: 0.5, dmg: 5, foe: 12, max: 2 } },
  // Шальной ковёр (C298): a flying carpet that lost its master. It hovers `keep` off the hero and never bites. `first` s after it
  // comes and about `every` s after each go it looks (every `retry` s) for a knot of walkers `see` from the hero, within
  // `gather` of one another, who fill `least` of its `seats` (`kin`: how many seats each kind takes), slides to them
  // at `slip` (gives up after `give` s), takes them on in `load` s, rises (`up` s, to `high`) and flies at `fly` past the hero
  // to set them down in his way: `ahead` of a walking one, `beside` one who stands. The place is set `lock` s before it
  // lands (`long` s in the air at most) and shows on the ground; they hop off in `hop` s. Riders are out of reach and bite nobody. Shot
  // down in the air it drops them: they fall for `drop` s, lose `fall` of their full health and lie dazed `daze` s, and the carpet
  // lies where it fell for `rug.life` s, tame: a hero who steps on it (`take` from its middle) is flown the way he goes at `v`
  // for `air` s, over the crowd and untouchable, turning after the stick at up to `steer` rad/s; where he lands the foes within `land`
  // are thrown back (`kb`, `dmg`). At most `max` of them about, `gap` s between arrivals
  carpet:   { name: 'Шальной ковёр',    sprite: 'carpet',   hp: 34,  speed: 40, dmg: 0,  r: 8,  xp: 6, from: 130, weight: 1.6, float: true,
              rides: { max: 2, gap: 14, keep: 78, first: 2.5, every: 8, retry: 0.7, see: [55, 230], gather: 22, least: 2, seats: 3,
                       kin: { sandling: 1, skeleton: 1, scorpion: 1, boar: 2, troll: 3 },
                       slip: 120, give: 3.5, near: 4, load: 0.7, up: 0.5, high: 15, fly: 125, long: 5, ahead: 74, beside: 36, lock: 0.95, down: 0.3, hop: 0.4,
                       drop: 0.35, fall: 0.5, daze: 1.6,
                       rug: { life: 9, take: 11, v: 135, air: 1.6, steer: 3.4, land: 26, kb: 120, dmg: 12 } } },
  scorpion: { name: 'Барханный скорпион', sprite: 'scorpion', hp: 44, speed: 21, dmg: 9,  r: 6,  xp: 5, from: 190, weight: 3,
              sting: { near: 20, reach: 30, lead: 0.8, lunge: 0.15, stop: 6, r: 8, windup: 0.6, rest: 0.45, every: 3, first: 0.8, mul: 1.8 } },
  // Закатная нива (C243): field voles running in litters, rooks wheeling over the rye, sheaves that walk off the field.
  // `straw`: fire takes it `burn` × as hard: its burning ticks hit that much harder (a dry sheaf goes up like tinder)
  vole:     { name: 'Полёвка',          sprite: 'vole',     hp: 8,   speed: 28, dmg: 4,  r: 4,  xp: 1, from: 0,   weight: 10 },
  // Грач на огонёк (`peck`): a rook that sees a spell glowing in a caster's hand within `reach` flies at it (`dash`, not
  // at the hero) and pecks it once within `hit`: the caster loses the spell as from a blow (Осечка, the burst takes the
  // rook too). If the spell leaves the hand first it turns back to the hero, and looks again after `rest` s
  rook:     { name: 'Грач',             sprite: 'rook',     hp: 6,   speed: 40, dmg: 3,  r: 4,  xp: 1, from: 30,  weight: 4, wobble: true, float: true,
              peck: { reach: 40, dash: 150, hit: 4, rest: 1.5, feed: { reach: 34, rest: 5 } } },   // `feed` (C289): with no spell to go for it takes a locust off the rye within `reach`, whole, and wants no more for `rest` s
  // Саранча (C289): it comes in lots of `lot`, `gap` s apart at the least, no more than `max` about at once. Green, it minds
  // nobody and bites nobody: it hops about (`leap` long in `hop` s, then it sits `rest` s; straight on without a rest when
  // it is `far` past its place), keeps some `keep` off the hero (inside the screen by `edge`), springs away within `shy` of
  // him, and is drawn to others of its kind within `herd`. Where `need` of them sit within `near` of one of them, and he is
  // within `reach`, all within `join` turn dark for `stir` s (one swarm at a time): they hop after him in step (a hop each
  // `step` s, `march` on average, up to `halt` from him) and shiver on the spot for the last `lock` s. Fell them down to fewer than
  // `least` by then and the rest lose heart. Else they rise as one and fly at `fly` along a lane (set `lock` s before, aimed
  // where he will be when they reach him, at most `long` off), `past` beyond that, no wider than `wide` each side; any green
  // one within `sweep` of its middle is swept along. The swarm
  // strikes him once: its bite × (`bite` + `each` for each of them, `most` counted). Then they come down, green and spent,
  // and gather again only after `calm` s
  locust:   { name: 'Саранча',          sprite: 'locust',   hp: 14,  speed: 30, dmg: 3,  r: 3.5, xp: 1, from: 100, weight: 0.8, float: true,
              plague: { lot: 8, gap: 11, max: 32, leap: 24, hop: 0.3, rest: [0.15, 0.6], keep: 72, far: 26, edge: 13, shy: 22, herd: 90,
                        near: 26, need: 7, join: 42, reach: 110, stir: 1.3, lock: 0.3, least: 5, creep: 14, march: 66, step: 0.36, halt: 58, fly: 140, long: 160, past: 46, wide: 12, sweep: 24,
                        bite: 1, each: 0.3, most: 14, calm: [3.5, 6] } },
  sheafman: { name: 'Снопник',          sprite: 'sheafman', hp: 40,  speed: 17, dmg: 8,  r: 7,  xp: 4, from: 120, weight: 3, straw: { burn: 2 } },
  // Пугало (C244): it stands stock-still while the hero looks its way and hops after him while his back is turned. The hero
  // looks where he last walked (h.dirX/dirY): it is seen while the cosine between that and the line from him to it is above
  // `cos` (a little behind his shoulder too: walking sideways keeps it in sight) and it is within `far`. Unseen, it hops at
  // `run` on average: each hop takes `hop` s in the air, then it stands `rest` s; seen, it freezes where it stands (a
  // hop broken off lands at once). No more than `max` about at once
  scarecrow: { name: 'Пугало',          sprite: 'scarecrow', hp: 70, speed: 12, dmg: 10, r: 7,  xp: 6, from: 180, weight: 2, straw: { burn: 2 },
               gaze: { cos: -0.2, far: 170, run: 64, hop: 0.36, rest: 0.14, max: 4 } },
  // Жница (C267, `toss`): within `near` of the hero, on screen, she stops and raises her sickle for `windup` s, its loop
  // marked on the ground: the tip aims where he will be (`ahead` along his way), `min`..`reach` from her hand, and follows
  // him till the last `lock` s. Then the sickle flies the loop in `fly` s: out along one side (`wide` off the straight
  // line, the side turns each throw), through the tip, back along the other into her hand. It cuts the hero once a throw
  // (`dmg`) and every other foe it passes once (`cut`, pushed `kb`; not bosses); while it flies she walks at `slow`.
  // If she falls with it in the air it drops where it is. No more than `max` about at once
  harvester: { name: 'Жница',         sprite: 'harvester', hp: 36, speed: 20, dmg: 7,  r: 6,  xp: 5, from: 150, weight: 1,
               toss: { near: 120, windup: 0.7, lock: 0.25, ahead: 40, min: 50, reach: 130, wide: 28, fly: 1.5, r: 5, dmg: 7, cut: 14, kb: 30, slow: 0.4, every: 7, max: 2 } },
  // Гуси (C307, `gaggle`): a gander (`lead` × the health) and his geese, `n` in all, come in single file, `step` apart. Who runs
  // from them is chased: once the hero has walked away from the gander (cosine over `away`) for `itch` s within `see` of him,
  // all of them spread their wings and run at him at `rush`, shoulder to shoulder (`wide` apart), for `long` s, then get their
  // breath back for `puff` s (at `slow` of their pace). Who walks straight at them (cosine over `at` to one of them within `near`) for `dare` s, or
  // dashes at them, scares them: they turn tail and run the way he was going for `run` s at `flee`, fanned out by `fan` rad each, through the
  // crowd: every other foe in their way is knocked aside once (`hit` past the bodies, `cut` of its full health, an elite `elite`, a guardian nothing;
  // `kb`, dazed `daze` s). In flight, and for the `rest` s they shake themselves after it, they bite nobody.
  // At most `max` gaggles about, `gap` s apart
  goose:    { name: 'Гусь',             sprite: 'goose',    hp: 30,  speed: 23, dmg: 5,  r: 4.5, xp: 2, from: 150, weight: 1.2,
              gaggle: { n: 5, max: 2, gap: 20, lead: 2.5, step: 10, sway: 0.4, haul: 2, see: 88, away: 0.35, itch: 0.4, rush: 84, wide: 9, long: 3, puff: 1.4, slow: 0.4,
                        at: 0.78, near: 62, dare: 0.2, run: 2.1, flee: 92, fan: 0.19, hit: 4, cut: 0.4, elite: 0.1, kb: 120, daze: 0.7, rest: 1.5 } },
  // everywhere: a thief that flees with a hoard and perches now and then; harmless, worth chasing
  mimic:    { name: 'Фонарь-обманка',   sprite: 'mimic',    hp: 40,  speed: 44, dmg: 9,  r: 5,  xp: 4,
              mimic: { wake: 16, rise: 0.45, pounce: 170, coins: 6, coin: [2, 4] } },   // stands among the lanterns; wakes when the hero comes near or a weapon touches it
  magpie:   { name: 'Сорока-воровка',   sprite: 'magpie',   hp: 60,  speed: 50, dmg: 0,  r: 5,  xp: 3, float: true, thief: true },
  // guardians: every few seconds near the hero they raise their fists and slam the ground (`slam`):
  // a telegraphed ring that hurts whoever stays inside; each guardian leaves something of its land behind
  golem:    { name: 'Каменный страж',   sprite: 'golem',    hp: 900, speed: 17, dmg: 22, r: 10, xp: 50, boss: true,
              slam: { r: 34, windup: 1.1, every: 5, first: 3, mul: 0.8, ring: '#ffd27a',
                      // the forest's own: `n` cracks race out (one at the hero) at `speed`; `warn` s behind each crack's front
                      // the roots burst from it and stand `up` s; whoever they catch is hurt `dmg` and held `hold` s, as by a Корнехват
                      roots: { n: 3, len: 120, speed: 150, warn: 0.6, up: 0.5, w: 5, dmg: 8, hold: 0.9 } } },
  icegolem: { name: 'Ледяной страж',    sprite: 'icegolem', hp: 950, speed: 17, dmg: 22, r: 10, xp: 50, boss: true,
              slam: { r: 34, windup: 1.1, every: 5, first: 3, mul: 0.8, ring: '#b9efff', leave: { kind: 'frost', n: 4, r: 13, life: 5, slow: 0.55 } } },
  ashgolem: { name: 'Пепельный исполин', sprite: 'ashgolem', hp: 1000, speed: 17, dmg: 22, r: 10, xp: 50, boss: true,
              slam: { r: 34, windup: 1.1, every: 5, first: 3, mul: 0.8, ring: '#ffa030', leave: { kind: 'ember', n: 4, r: 10, life: 4, dmg: 4 } } },
  boggolem: { name: 'Трясинный страж',  sprite: 'boggolem', hp: 1000, speed: 17, dmg: 22, r: 10, xp: 50, boss: true,
              slam: { r: 34, windup: 1.1, every: 5, first: 3, mul: 0.8, ring: '#bede40', raise: { type: 'drowned', n: 2 } } },
  irongolem:{ name: 'Железный страж',   sprite: 'irongolem', hp: 1050, speed: 17, dmg: 22, r: 10, xp: 50, boss: true,
              slam: { r: 34, windup: 1.1, every: 5, first: 3, mul: 0.8, ring: '#c8d0e4', raise: { type: 'skeleton', n: 2 } } },
  crystalgolem: { name: 'Хрустальный страж', sprite: 'crystalgolem', hp: 1100, speed: 17, dmg: 22, r: 10, xp: 50, boss: true,
              slam: { r: 34, windup: 1.1, every: 5, first: 3, mul: 0.8, ring: '#c8a8ff', raise: { type: 'shardling', n: 3 } } },
  sandgolem: { name: 'Песчаный страж', sprite: 'sandgolem', hp: 1150, speed: 17, dmg: 22, r: 10, xp: 50, boss: true,
              slam: { r: 34, windup: 1.1, every: 5, first: 3, mul: 0.8, ring: '#f0d27a', raise: { type: 'sandling', n: 3 } } },
  strawgolem: { name: 'Соломенный страж', sprite: 'strawgolem', hp: 1100, speed: 17, dmg: 22, r: 10, xp: 50, boss: true, straw: { burn: 2 },
              slam: { r: 34, windup: 1.1, every: 5, first: 3, mul: 0.8, ring: '#f2d27a', raise: { type: 'vole', n: 3 } } },
  dusklord: { name: 'Владыка сумерек',  sprite: 'dusklord', hp: 750, speed: 19, dmg: 24, r: 11, xp: 0, boss: true, final: true, float: true,
              lord: { every: 4.2, windup: 0.9, n: 12, speed: 46, dmg: 8, r: 3.5, life: 4.5,
                      summonEvery: 12, summonN: 5, summon: 'wraith', summonMax: 12,
                      // the hero farther than `far` for `wait` s: he melts into the dark and steps out `dist` from the hero
                      step: { far: 150, wait: 2, fade: 0.6, emerge: 0.5, dist: 60 },
                      // Явление: he does not walk in from past the edge; a pool of shadow opens `dist` ahead of the hero and he
                      // rises out of it over `time` s, out of reach meanwhile (at 15:00 and each time he comes back in the night)
                      arrive: { dist: 60, time: 2.4 },
                      // three stages by health: below phases[0] he starts to rush, below phases[1] he is enraged
                      phases: [0.7, 0.4], roar: 0.8, pace: [1, 0.8, 0.65],
                      plans: [['ring'], ['ring', 'rush'], ['ring', 'rush', 'spin']],
                      rush: { windup: 0.85, speed: 150, len: 130, range: 140, rest: 0.5, burst: 8 },   // burst: a ring of orbs where he stops
                      spin: { lead: 0.5, dur: 2.4, rate: 0.12, arms: 3, turn: 2.2, speed: 50 } } },
};

// Bestiary: one line per enemy, shown once the player has beaten one.
const LORE = {
  mimic: 'Притворяется фонарём, каких много у края дороги. Подойдёшь или заденешь оружием, и он вскочит на тонких лапах и бросится кусаться. Самонаводящееся оружие спящего не замечает. Внимательный заметит, как фонарь иногда моргает. Зато внутри у него горсть золота и всё, что нашлось бы в настоящем фонаре.',
  magpie: 'Утаскивает блестящее и улетает. Летит рывками и присаживается передохнуть — тут её и лови. Не кусается, но и клад не отдаст, если упустить.',
  slime: 'Медленный и липкий. Поодиночке не страшен, но приходит толпой с первых секунд.',
  bat: 'Летит зигзагом и быстро догоняет. Хрупкая: хватает одного удара.',
  skeleton: 'Старый страж рубежа, которого подняли сумерки. Крепче слизней и бьёт больнее.',
  wraith: 'Быстрый дух, скользит сквозь толпу. Налетает стаями, а Владыка зовёт духов на подмогу.',
  troll: 'Медленный здоровяк с толстой шкурой. Бьёт так, что подпускать его не стоит.',
  ooze: 'Если его разрубить, разваливается на трёх слизней.',
  shaman: 'Держится поодаль и бросает колдовские сгустки. Перед броском в руке разгорается огонёк: ударь в этот миг, и сгусток рванёт у него в руке.',
  boar: 'Замирает, дрожит и бросается рывком по прямой. Красная дорожка показывает, куда.',
  frostling: 'Ожившая ледышка. Медленная, но на перевале их всегда много.',
  tick: 'Бурый клещ с собаку величиной. Выводок сидит в траве у тропы, и выдаёт его только дрожащий пучок. Сам не кусает: прыгает, цепляется и пьёт кровь, и чем больше их на тебе, тем тяжелее идти. Рывок стряхивает всех разом.',
  hedgehog: 'Лесной ёж ростом с барсука, иглы у него как вязальные спицы. Сам по себе неспешен, но стоит его задеть, сворачивается в колючий клубок, иглы встают дыбом, и через миг он выстреливает ими во все стороны. Пока он клубок, держись подальше.',
  rootling: 'Старый пень, что ушёл из земли на корнях. Ходит медленно, а подобравшись, пускает корни туда, где ты стоишь: там пробиваются ростки. Не сойдёшь с круга — корни схватят за ноги. Рывок вырывает из любой хватки.',
  squirrel: 'Рыжая белка с хвостом больше её самой. Сумерки сделали её злой и меткой: держится поодаль, садится столбиком и швыряет шишки. Упав, шишка скачет дальше по полёту, так что уходи от неё вбок, а не назад.',
  mummy: 'Триста лет её кутали в лучшее полотно, и за триста лет никто не спросил, не жарко ли. Бросает конец бинта и ловит героя за ногу. Стоишь на месте, она пляшет вокруг и пеленает тебя, как младенца. А побежишь от неё, бинт натянется, и она закрутится волчком, раскидывая толпу, пока не останется скелет в полосатых подштанниках. Скелет стесняется и удирает, враги хохочут, а чистый бинт тебе ещё пригодится.',
  genie: 'Тысячу лет просидел в медной лампе и отлежал себе всё, кроме ладоней. Лампа скачет по дюнам сама, а как увидит героя, выпускает хозяина: хлопнет он ладонями, и от того, кто между ними, мокрого места не останется. Но джинн служит тому, кто лампу потрёт. Проскочи мимо него к лампе, и он поклонится и исполнит три желания.',
  noon: 'Высокая девица в белом, в венке из колосьев и васильков. Ходит по ниве в полдень и следит, чтобы никто не работал, а где она, там и полдень, хоть бы и ночь стояла. Любит слушать про лён: как посеяли, как взошёл, как спряли да сшили рубаху. Доскажешь до конца, и она скосит серпом всех, кто мешал слушать. Собьёшься, и косить станет тебя.',
  volkodlak: 'Мужик из дальней деревни, что знает старое слово. Воткнёт нож в трухлявый пень, перекинется через него и встанет волком в красной рубахе. Пока нож в пне, его не убить: полежит и поднимется. Но нож помнит хозяина. Выдерни его, и он сам полетит в волка, сквозь всех, кто на пути, и разметает тех, кто бежал с ним рядом.',
  elk: 'Старый лось с рогами как лопаты. Сумерки его не тронули: он бредёт через лес по своим делам и никого не замечает. Но задень его, и он опустит рога и бросится на тебя по прямой, раскидывая всех, кто окажется на пути. Трижды, потом остынет и уйдёт.',
  wolf: 'Охотится стаей по три. Быстрый, но хрупкий.',
  wisp: 'Парит над снегом и оставляет наледь: на ней герой скользит медленнее.',
  trapper: 'Охотники с перевала, что не вернулись с последней облавы. Ходят всегда вдвоём и держат между собой верёвку изо льда: заходят с двух сторон, и верёвка сама находит того, кто между ними. Кто в неё попал, тот спотыкается, а пока выпутывается, подоспевают остальные.',
  shewolf: 'Вожачка перевала, седая ещё с той зимы, когда тропу замело насовсем. Сама не нападает: кружит поодаль и водит стаю кольцом вокруг тебя. Запрокинула голову и завыла — волки припадают к снегу и разом бросаются наперерез. Сверни в последний миг, и они столкнутся лбами. Без неё стая разбегается, поджав хвосты.',
  ermine: 'Зимой шубка у него белая, и только кончик хвоста чёрный, будто в чернильницу макнул. Ловчих он не боится, а мечтает об одном: шесть баллов от всех судей разом. Выточил коньки из рыбьей кости, надел вышитую жилетку и выписывает круги вокруг всякого, кто попадётся. Замкнёт круг, и льдина кувырком, а он раскланивается. Подставишь ему ножку, прокатится через всю толпу и долго потом лежит, глядя в небо.',
  leopard: 'Белая кошка в дымчатых пятнах, с хвостом длиннее себя. На снегу её почти не видно: держится поодаль, обходит кругом и всё норовит зайти со спины. Перед прыжком припадает к земле и глухо рычит, а по снегу к тебе бегут следы когтей: туда она и прыгнет. Шагни вбок, и она пролетит мимо.',
  frostwitch: 'Отшельница с перевала, что разговаривает со стужей. Держится поодаль, а на конце её ледяного посоха медленно закручивается белый вихрь: она отпускает его туда, где стоит герой. Вихрь летит неспешно, ранит слабо, но морозит руки: несколько секунд всё оружие героя бьёт реже, клинки вокруг него кружат медленнее. Рывок проносит сквозь вихрь, рябиновый оберег принимает его целиком.',
  shieldman: 'Воин, вмёрзший в перевал. Идёт на героя за глыбой прозрачного льда: стрелы, копья, топоры и камни, летящие ему в лицо, разбиваются о неё. После шести таких ударов лёд трескается и рассыпается, и без щита он бежит в полтора раза быстрее. Святое пламя, Вихрь секир, Лунный серп, молнии и всё, что бьёт сбоку, его щит не держит.',
  yeti: 'Лохматый великан с перевала. Поднимает над головой снежный ком и катит его по прямой: ком растёт на ходу, сбивает героя и давит всех, кто попался на пути, даже своих. Красная дорожка показывает, куда покатится.',
  golem: 'Каменный страж леса. Приходит раз в три минуты, медленный и очень живучий. Вблизи заносит кулаки и бьёт оземь: из круга надо успеть выйти. От удара по земле бегут три трещины, одна прямо к тебе, и из них рвутся корни: сойди с трещины, а схватили — вырвись рывком. Роняет сундук.',
  icegolem: 'Страж перевала, обросший льдом. Его удар оземь оставляет вокруг наледь. Приходит раз в три минуты и тоже роняет сундук.',
  cinder: 'Тлеющий комок угля с огоньком на макушке. Медленный, но в пустоши их всегда много.',
  beetle: 'Шустрый жук с раскалённым панцирем. Умирая, оставляет тлеющее пятно: в нём жжёт.',
  imp: 'Порхает поодаль и швыряет огненные шары. Перед броском шар в лапе вспыхивает: ударь в этот миг, и шар рванёт у него в лапе.',
  worm: 'Роется в горячем пепле, и под землёй его ничем не достать. Подкравшись, выжигает под героем кольцо трещин и вырывается оттуда. Наверху он недолго: бей, пока снова не ушёл в пепел.',
  salamander: 'Ящерица с огненным гребнем, в горячем пепле ей тепло. Забегает вокруг героя дугой, и позади неё загорается дорожка огоньков. Наступишь — обожжёт, но огоньки скоро гаснут.',
  brooder: 'Чешуйчатая тварь пустоши с горячим зобом. Ходит медленно и вразвалку, а время от времени присаживается и оставляет позади жаркое яйцо.',
  bloater: 'Раздутая тварь пустоши: в брюхе у неё, как в горне, тлеют угли, и шкура на нём потрескалась от жара. Подобравшись, замирает, раздувается и лопается огнём, обжигая всех вокруг, и своих тоже. Срази его раньше, и огонь достанется только тем, кто стоит рядом с ним.',
  bellows: 'Коренастый кузнец пустоши, чёрный от сажи. За спиной у него кузнечные мехи, в руках железное сопло. Говорят, он раздувал горн, в котором ковали ворота заставы, и с тех пор не может остановиться. Подойдя, упирается ногами в пепел и качает мехи, а потом ведёт огненную струю веером. Где она пройдёт, видно на земле заранее. Враги в веере горят тоже.',
  fireman: 'Деревня сгорела семь лет назад, а он всё тушит: приказа отбой никто не отдал. Ставит бочку с насосом, разматывает шланг и бьёт водой по всему, что движется, а ты движешься. Да вот беда: шланг длинный, лежит на дороге. Наступи, и вода встанет. Он заглянет в ствол, что такое? А ты шагни в сторону. Дальше он полетит сам, верхом на струе, по головам.',
  stove: 'От деревни на краю пустоши остались одни печи. Семь лет эта стояла на пепелище и ждала своих, а потом встала на кирпичные ножки и пошла искать, кого накормить. Распахнёт дверцу и тянет к себе всё, что перед ней: врагов глотает и печёт из них караваи, а тебя обожжёт и выплюнет. Накормишь её досыта, лопнет по швам. Не накормишь, рассердится и плюнет углями.',
  firemoth: 'Серая ночная бабочка пустоши, мохнатая, как хлопок золы. Летает стайками и летит на любой огонь: на тлеющий пепел, на горящего врага, на загоревшуюся подругу. Загоревшись, мчится к герою, поджигая всех, мимо кого пролетает, и вспыхивает. Сбитая на лету, вспыхивает там, где упала: лучше бы среди врагов, а не рядом с тобой.',
  emberEgg: 'Кладка пепельной наседки. Пока цело, просто греется, но с каждой секундой горячее, а под конец трескается. Не разбил вовремя, и из него выкатятся три уголька.',
  ashgolem: 'Страж пустоши, внутри у него течёт лава. От его удара оземь остаются тлеющие пятна. Приходит раз в три минуты и роняет сундук.',
  mudling: 'Ком тины с глазами. Медленный, но в топи их всегда много.',
  gnat: 'Тучка мошкары. Кусает слабо, зато налетает тучами и вьётся зигзагом.',
  toad: 'Ползает еле-еле, зато прыгает. Присела — сейчас прыгнет туда, где ты стоишь. Колдовской сгусток, что пролетает мимо, она ловит языком, как мотылька, и потом сидит, светясь брюхом.',
  beaver: 'Старый бобр с проседью на загривке и обгрызенным хвостом. Топь он считает своей запрудой, а героя щепкой, которую надо остановить. Шлёпнет хвостом по воде, и поперёк пути, куда ты бежишь, из тины встают брёвна. Запруда стоит недолго, но держит всех, кто ходит: и тебя, и тех, кто гонится за тобой. Рывок её перескакивает.',
  kikimora: 'Болотная хозяйка в космах тины. Держится поодаль, набирает над головой ком грязи и швыряет туда, куда ты идёшь: на земле заранее темнеет метка. Ком бьёт, а растёкшаяся лужа держит, как трясина. Сверни, пока ком летит.',
  angler: 'Сидит в тине, над пастью качается светящаяся приманка. Закидывает крючок по прямой: зацепит героя, подтянет к самой пасти. Перед броском приманка разгорается, а красная линия показывает, куда полетит крючок. Рывок срывает с крючка.',
  strider: 'Длинноногий жук с кошку величиной. По топи бегает, как по льду: толкнётся длинными лапами и летит по прямой, пока не упрётся в край, а там разворачивается и летит обратно, прямо на тебя. Не сворачивает, а проскочив мимо, каждым гребком брызжет назад, и капли жалят. По трясине скользит ещё быстрее.',
  cray: 'Рак сроду не свистел, на том и пословица держалась. А этому на ярмарке подарили глиняную свистульку, и теперь он всякому показывает, что бывает, когда рак на горе свистнет. Гору он носит с собой: нагребёт тины, влезет и дует, с каждым разом краснее. От его свиста мертвецы летят кубарем, и лучше бы тебе не стоять у них на пути. Ходит он задом наперёд, а с горки его и мальчишка столкнёт.',
  heron: 'Высокая серая птица на длинных ногах. Летит не за тобой, а наперёд: садится в лужу у тебя на пути и ждёт. Подойдёшь близко — втянет шею и ударит клювом, как копьём, по прямой, туда, куда ты идёшь. Кто первый на линии, тому и достанется: лягушка, утопленник или ты. Мелочь, что попадётся ей на клюв, она глотает целиком.',
  drowned: 'Падает в трясину, а через миг встаёт снова, только слабее. Опыт даёт со второго раза.',
  rat: 'Живёт в развалинах заставы. Быстрая и хрупкая, приходит стаями.',
  shardling: 'Каменная мелочь из Хрустальных копей: на спине у неё растут кристаллы. Быстрая, хрупкая, бегает стаями.',
  gemeater: 'Каменный обжора из копей. Кристаллы опыта на земле ему милее героя: бежит к ним, глотает и раздувается, а мешок на спине светится всё ярче. Убей его, и он отдаст проглоченное в полтора раза больше.',
  miner: 'Рудокоп, которого копи так и не отпустили. Лампа на каске до сих пор горит, а каска гасит самые лёгкие удары.',
  crystalgolem: 'Страж Хрустальных копей, обросший кристаллами. Ударом оземь выбивает из пола трёх осколышей. Приходит каждые три минуты.',
  sandling: 'Маленький смерч с глазами-угольками. Крутится на острие, петляет и бросается под ноги стаями. Хрупкий.',
  face: 'Голова забытого колосса, засыпанная по подбородок. Таких по пескам много, но у этой на лбу золотой знак. Подойдёшь, и она открывает глаза и поёт: песня идёт по кругу, как луч маяка, и режет всё на своём пути. Пока лик молчит, его можно разбить.',
  vulture: 'Лысый гриф с крыльями шире всадника. Кружит высоко над головой, и стрелы его не достают: видна только тень на песке. Зависнув, высматривает, куда ты идёшь, а на песке ложится его путь. Потом падает камнем вдоль него и снова набирает высоту. Пока пикирует, он низко, и его можно сбить. Бросившись вниз раз, дальше довольствуется падалью: завидев убитого тролля, вепря или скорпиона, садится клевать и забывает обо всём.',
  blower: 'Пустынный дух из красной глины, приземистый и пузатый, в обрывках выцветшего кушака. Близко не подходит: держится поодаль, а потом упирается ногами, набирает полные щёки и дует. Песок летит клином, сбивает с ног и сечёт лицо. Кто попал в порыв, того относит прочь, иной раз прямо в толпу. Уйди вбок, пока он надувается, или проскочи порыв рывком.',
  carpet: 'Ковёр-самолёт из каравана, который не дошёл. Хозяина он потерял, а летать не разучился и теперь катает кого попало: подстелется под пыльников или скелетов, поднимет их над песками и высадит у тебя на дороге. Сам он не дерётся. Собьёшь его в полёте, и седоки посыплются на песок, а ковёр ляжет смирно и унесёт любого, кто на него встанет.',
  lensman: 'Отшельник в выгоревшем балахоне с огромной линзой на посохе. Говорят, он когда-то шлифовал стёкла для маяка, который так и не построили. Близко не подходит: втыкает посох в песок, поднимает линзу, и на песке у тебя под ногами вспыхивает пятно солнца. Оно ползёт за тобой, медленнее шага, и жжёт, если в нём задержаться. Враги в пятне горят тоже. Линза держит солнце даже ночью.',
  scorpion: 'Подобравшись вплотную, встаёт и заносит хвост над головой, а на песке загорается круг там, куда идёт герой. Через полсекунды скорпион бросается к кругу, и жало падает почти вдвое сильнее укуса. Кто свернул или встал, тот цел.',
  sandgolem: 'Страж Поющих песков, сложенный из охряного камня, с бирюзовыми знаками на груди. Ударом оземь поднимает из песка трёх пыльников. Приходит каждые три минуты.',
  vole: 'Полевая мышь, каких в ниве тьма. По одной не страшна, но к закату выходит целыми выводками и бежит прямо по колосьям.',
  locust: 'Зелёный кузнечик с ладонь, каких в ниве не счесть. Поодиночке он мирный: скачет по стерне, жуёт колос и от тебя шарахается. Но стоит им сбиться в кучу, и они темнеют, трещат крыльями и разом снимаются с места — уже не кузнечики, а туча, и летит она сквозь тебя. Проредишь их, пока зелёные, — тучи не будет. Грачи саранчу любят.',
  goose: 'Гуси с хутора за нивой, хозяева которого давно ушли. Ходят гуськом за старым гусаком и никого не боятся, пока от них бегут: растопырят крылья, вытянут шеи, зашипят и догонят. А пойдёшь прямо на них, и вся храбрость кончится: с гоготом бросятся наутёк туда же, куда идёшь ты, не разбирая дороги, и посшибают всех, кто попался.',
  rook: 'Чёрный грач с белёсым клювом. Грачи кружат над нивой стаей, падают сверху, клюют и снова взмывают. На огонёк в руке шамана грач кидается, как на блестяшку, и заклятье рвётся.',
  scarecrow: 'Пугало с дальнего края нивы: мешковина вместо лица, пуговицы вместо глаз, старый кафтан на жерди. Пока на него смотришь, стоит как вкопанное. Отвернёшься — подскакивает ближе. Соломенное: подожжённое, горит вдвое сильнее.',
  harvester: 'Жница в белой рубахе и красном платке, с серпом за поясом. Жнёт до темноты, а в сумерки жнёт уже не рожь. Серп она не бросает наугад: замахнётся, и по земле ляжет петля, по которой он полетит, — вперёд по одной стороне, через то место, куда ты идёшь, и назад ей в руку по другой. Кто окажется на петле, тому и достанется: тебе или тем, кто идёт за тобой. Внутри петли тихо.',
  sheafman: 'Сноп, который забыли убрать с поля, и он ушёл сам. Перевязан соломенным жгутом, под колосьями тлеют два уголька. Медленный и плотный, но подожжённый горит вдвое сильнее: вспыхивает, как сухая солома.',
  strawgolem: 'Страж Закатной нивы: солома, увязанная на каменном остове, и маковый цвет на груди. Ударом оземь поднимает из жнивья трёх полёвок. Подожжённый, горит вдвое сильнее. Приходит каждые три минуты.',
  archer: 'Стоял на стене заставы и стоит до сих пор. Держится поодаль и пускает стрелы: быстрые, но их видно на лету. Целится он плохо: стрела застревает в первом, кто окажется на пути, и своих он ранит вдвое сильнее.',
  crawler: 'Живёт в кристальных жилах и ползёт сквозь камень, как по воде. Все его кольца сами по себе живые: отруби голову, и следующее кольцо отрастит новую. Разрубленный посередине расползается на двух.',
  sapper: 'Гоблин с мешком пороховых зарядов и очками на лбу. Держится поодаль, а потом поджигает фитиль, забегает наперёд и ставит заряд у тебя на пути. Фитиль тлеет, пока не подойдёшь: тогда вспыхивает, и через миг взрыв. Взрыв рвёт и своих: заманивай толпу на его заряды.',
  mole: 'Роет ходы в глубине копей, куда свет не доходил никогда, и глаз у него давно нет. Зато уши как у летучей мыши: он слышит, как в соседней штольне сыплется песок. Услышит твои шаги — бросится на звук быстрее, чем ты бежишь. Замри, и он растеряется: постоит, прислушиваясь, и начнёт рыскать вокруг, водя носом по земле.',
  mime: 'Девчонка из рудничного посёлка, что передразнивала всякого, кто пройдёт мимо. Спустилась в копи подразнить эхо, а эхо в хрустальной штольне её и оставило. Присядет в поклоне, на полу между вами ляжет светлая черта, и вот она уже стоит по ту сторону с твоим лицом и повторяет каждый твой шаг. Руки у неё острые, как сколы, и кого заденет на бегу, того режет. Только сама она из хрусталя: от каждого пореза на ней трещина.',
  lode: 'Жук, что вырос на жиле магнитного железняка и сам стал магнитом. Рудокопы узнавали о нём по стрелке компаса: она вдруг начинала вертеться, а следом у всех разом вылетали из рук кирки. Загудит, и к нему по полу со всех сторон летит старое железо, сшибая и чужих, и своих. Поносит его как латы, перевернёт полюса и раскидает, а потом лежит без сил. Подбери железо, пока он отдыхает, и гудеть ему будет не над чем.',
  ringer: 'Живёт в глубоких штольнях и слушает, как поёт камень. Носит камертон из кварца выше себя ростом. Ударит в него, и по полу бежит звенящее кольцо, а в кольце есть просветы: там, где звон не сложился.',
  bannerman: 'Нёс знамя гарнизона в последнем бою и не выпустил его до сих пор. Держится позади толпы, подняв рваное красное полотнище с белой башней, и каждый мертвец в шестидесяти шагах от знамени идёт в бой на треть быстрее. Сам бьёт слабо. Пока он жив, толпа догоняет.',
  arbalist: 'Стоял на стене заставы у станкового самострела и не ушёл с поста, когда застава пала. Теперь таскает самострел с собой, а завидев живого, ставит его на рогатину и целится: красная линия показывает, куда полетит болт. За миг до выстрела линия замирает. Тяжёлый болт пробивает всех на своём пути, и мертвецы на линии тоже падают.',
  lacer: 'Плела кружева для жены коменданта, и таких не было ни в одной столице. Заставы нет, заказов нет, а коклюшки всё стучат. Теперь она накидывает нитки на мертвецов и дёргает их, как кукол: вздёрнет разом и швырнёт прыжком туда, куда ты бежишь. Нитка прочная, меч её не берёт, но беги прямо сквозь неё, и она лопнет, а мертвец рухнет. Порвёшь три подряд, и кружевница запутается в собственном кружеве.',
  castle: 'Великаны играли в шахматы на плацу заставы и бросили партию, когда пришла тьма. Тура с их доски ходит до сих пор, и только по прямой. Встанешь с ней на одну линию, она прицелится, и по земле лягут клетки: через миг она пронесётся по ним и раздавит всякого, кто не сошёл, хоть своего. С разгона она застревает между плит. Тогда её и бей: целый камень гасит больше половины удара.',
  convict: 'Умер в подвале заставы, прикованный к чугунному ядру, и так и не снял кандалов. Волочит ядро за собой, а подойдя, раскручивает его на цепи вокруг себя: красный круг на земле показывает, где оно пролетит. Ядру всё равно, кого бить, и мертвецы на его пути разлетаются. Раскрутившись, он шатается и пропускает удары.',
  sentry: 'Стоял в дозоре, когда застава пала, и до сих пор обходит стены с фонарём. Идёт мимо, светя перед собой. Попадёшь в свет, он заметит, остановится и затрубит в рог, и из-под плит встанет гарнизон. Пока трубит, его можно успеть сразить.',
  necro: 'Служил при часовне заставы и служит до сих пор. Держится позади толпы и поднимает из-под плит костяных воинов. Падёт он, и все поднятые им рассыплются в прах.',
  armored: 'Пустые латы, которые всё ещё несут дозор. Ржавая броня гасит часть каждого удара, так что мелкие удары почти не проходят. Против него нужен тяжёлый удар. Рассыпавшись, латы не всегда затихают: если в шлеме тлеет огонёк, они сползутся к нему и встанут ещё раз. Пни шлем, пока лежит.',
  irongolem: 'Страж заставы, окованный железом. Ударом оземь поднимает из-под плит двух скелетов. Приходит раз в три минуты и роняет сундук.',
  boggolem: 'Страж топи, весь в тине и коряжинах. Ударом оземь поднимает из трясины двух утопленников. Приходит раз в три минуты и роняет сундук.',
  dusklord: 'Хозяин сумерек. В 15:00 поднимается из лужи тени прямо на пути героя и, пока встаёт, неуязвим. Бросает кольца сгустков и зовёт духов. Раненый бросается напролом по прямой, а на последней трети сил впадает в ярость и крутит спираль из сгустков.',
};

// Maps: which enemies come, what the swarms and the 3-minute boss are, and how the ground looks.
// `sunset` tints the golden hour before dusk, `night` is the colour of the dark after it (r,g,b).
// `from` overrides an enemy's arrival time on this map. A locked map opens for gold or after surviving `unlockAt` s.
// a map's own events, by the flag it carries in MAPS (the bestiary's MAP_EVENTS in main.js has one card for each)
const MAP_EVENT_FLAGS = ['herd', 'fairy', 'thunder', 'blizzard', 'avalanche', 'hotspring', 'meteors', 'rift', 'geyser', 'tide', 'wisps', 'murk', 'swans', 'alarm', 'watch', 'mill', 'pendulum', 'gate', 'cavein', 'gas', 'vein', 'shaft', 'organ', 'funnel', 'sail', 'caravan', 'sphinx', 'plough', 'longshade', 'rick', 'deadwood', 'sundew', 'samovar', 'seesaw', 'drake', 'anvil', 'snowman', 'barkhan', 'hut', 'carousel', 'joust', 'trolley', 'karavay', 'swing'];
const MAPS = {
  forest: { name: 'Сумеречный лес', dawn: 'над лесом светает', difficulty: 1, desc: 'Слизни, мыши и духи, раз в три минуты приходит Каменный страж. Корнехват хватает корнями за ноги, в траве ждут клещи, белки швыряют шишки. Временами через лес проносится сумеречное стадо, на полянах вырастают ведьмины круги, сухая гроза поджигает траву, а из тумана выходит сухостой, который можно свалить на врагов. Порой забредает избушка на курьих ножках: обеги её, и она угостит пирожками. На полянах поскрипывают качели: раскачайся в такт, и доска раскидает толпу. Волкодлак втыкает нож в пень и оборачивается волком: выдерни нож. По тропам бродит сохатый: не тронешь его, и он тебя не тронет.', cost: 0, herd: true,
    roster: ['slime', 'bat', 'skeleton', 'wraith', 'ooze', 'troll', 'shaman', 'boar', 'rootling', 'tick', 'hedgehog', 'squirrel', 'elk', 'volkodlak'], swarm: ['bat', 'wraith'], boss: 'golem', fairy: true, thunder: true, deadwood: true, hut: true, swing: true,
    look: { ambient: 'leaves', glowLife: 'fireflies', ground: '#3a7350', blades: [['#33694a', 140], ['#2e6044', 90], ['#447f57', 120], ['#4f8d5f', 70], ['#5c9a66', 30]], specks: '#6a5a44',
            patch: 'patch', decor: [['tuft', 0], ['tuft', 1], ['tuft', 2], ['tuft', 0], ['flowerY', 0], ['flowerP', 0], ['flowerW', 0],
              ['stone', 0], ['stone', 1], ['mushroom', 0], ['bones', 0], ['bush', 0], ['stump', 0]], preview: ['slime', 'bat', 'skeleton'], prop: 'lantern', propChips: ['#ffd27a', '#ff7a24', '#824c25', '#595d7c'],
            sunset: '255,140,60', night: '12,6,38' } },
  pass: { name: 'Снежный перевал', dawn: 'над перевалом светает', difficulty: 2, desc: 'Волки и волчица, наледь. Щитоносцы во льду, ворожеи, ловчие с верёвкой, барс прыгает со спины. Горностай вырезает под тобой льдину. Сугробы гасят выстрелы, тонкий лёд не держит тяжёлых. От лавины укроют скалы. Источник лечит, карусель бьёт.',
    cost: 200, unlockAt: 600,
    roster: ['frostling', 'wolf', 'skeleton', 'wisp', 'wraith', 'troll', 'shaman', 'boar', 'yeti', 'shieldman', 'frostwitch', 'trapper', 'leopard', 'shewolf', 'ermine'], from: { wraith: 150, troll: 210 },
    swarm: ['wolf', 'wraith'], boss: 'icegolem', blizzard: true, avalanche: true, hotspring: true, banks: true, thinice: true, snowman: true, carousel: true,
    look: { ambient: 'snow', prints: ['#62729a', '#c9d5ec'], ground: '#93a4c6', blades: [['#8798bc', 150], ['#a2b2d2', 140], ['#b3c2de', 80], ['#7f90b4', 60], ['#c6d3ea', 40]], specks: '#ffffff',
            patch: 'drift', decor: [['snowTuft', 0], ['snowTuft', 1], ['snowTuft', 2], ['snowTuft', 0], ['iceShard', 0], ['snowRock', 0], ['snowRock', 1],
              ['pine', 0], ['pine', 0], ['bones', 0], ['snowStump', 0], ['snowRock', 0]], preview: ['wolf', 'frostling', 'wisp'], prop: 'icelamp', propChips: ['#ffffff', '#b9efff', '#5dbfe9', '#595d7c'],
            sunset: '255,150,170', night: '6,14,42' } },
  ash: { name: 'Пепельная пустошь', dawn: 'над пепельной пустошью светает', difficulty: 3, desc: 'Огнежуки и бесы-поджигатели. Погибший огнежук оставляет тлеющее пятно, в нём жжёт. Саламандры бегают вокруг героя, и позади них горит след. Пепельная наседка кладёт жаркие яйца: разбей их, пока не вылупились угольки. Жаробрюх подходит вплотную и лопается огнём: выйди из круга, а лучше срази его в толпе, тогда огонь достанется только врагам. Горнодув ведёт огненную струю веером: выйди из веера, пока он качает мехи. Огнёвки летят на огонь и, загоревшись, несут его к тебе. Костяной пожарный бьёт водой из шланга: наступи на шланг. Время от времени с неба падает огненный дождь, а земля трескается, и в разломе поднимается лава. Из трещин бьют гейзеры: встань на бурлящий, и он перебросит тебя через толпу. А в пепле попадается драконье яйцо: согрей его у лавы, и вылупится дракончик. Порой из туч бьёт молот небесной кузни: подведи его под наковальню, и он откуёт тебе ключ.',
    cost: 400, unlockAt: 720,
    roster: ['cinder', 'beetle', 'skeleton', 'wraith', 'imp', 'troll', 'boar', 'worm', 'salamander', 'brooder', 'bloater', 'bellows', 'firemoth', 'stove', 'fireman'], from: { wraith: 160, troll: 230 },
    swarm: ['beetle', 'wraith'], boss: 'ashgolem', meteors: true, rift: true, geyser: true, drake: true, anvil: true,
    look: { ambient: 'embers', glowLife: 'embers', prints: ['#211b1f', '#5c5155'], ground: '#3b3036', blades: [['#342a30', 140], ['#463a3e', 120], ['#52464a', 70], ['#2c2228', 90], ['#6a5a56', 25]], specks: '#ff7a24',
            patch: 'lavaPool', patchGlow: true, decor: [['ashTuft', 0], ['ashTuft', 1], ['ashTuft', 2], ['ashTuft', 0], ['emberRock', 0], ['emberRock', 1],
              ['obsidian', 0], ['obsidian', 0], ['charStump', 0], ['bones', 0], ['bones', 0]], preview: ['cinder', 'beetle', 'imp'], prop: 'brazier', propChips: ['#ffe890', '#ffa030', '#e8501a', '#2e2a44'],
            sunset: '255,100,40', night: '26,6,10' } },
  marsh: { name: 'Туманная топь', dawn: 'над топью светает, туман редеет', difficulty: 3, desc: 'Жабы-прыгуньи и утопленники, что встают ещё раз. В трясине герой вязнет, а здешним хоть бы что. Кикимора швыряет тину, и под ногами растекается та же трясина, а бобры поперёк дороги ставят запруды. Водомерки носятся по прямой и брызжут назад, а цапли поджидают в топи у тебя на пути. Рак влезает на горку и свистит: толпу сдувает прямо на тебя, пока не столкнёшь его. В прилив трясина разливается, болотные огни манят за собой по топи, а в белом мороке враги теряют тебя из виду. Порой всплывает лягушка в короне: принеси ей стрелу, и она спляшет для тебя.',
    cost: 450, unlockAt: 780, bog: true, tide: true, wisps: true, murk: true, sundew: true, swans: true,
    roster: ['mudling', 'gnat', 'toad', 'skeleton', 'drowned', 'wraith', 'troll', 'shaman', 'angler', 'kikimora', 'beaver', 'strider', 'heron', 'cray'], from: { wraith: 170, troll: 240 },
    swarm: ['gnat', 'wraith'], boss: 'boggolem',
    look: { ambient: 'spores', glowLife: 'marshlights', ground: '#36412e', blades: [['#2f3a28', 140], ['#3f4c33', 120], ['#4a5a3a', 80], ['#2a3324', 90], ['#5e6a40', 30]], specks: '#a89a5a',
            patch: 'mire', decor: [['reed', 0], ['reed', 1], ['reed', 2], ['bogTuft', 0], ['bogTuft', 1], ['bogTuft', 2], ['cattail', 0],
              ['mossRock', 0], ['mossRock', 1], ['snag', 0], ['bones', 0], ['mushroom', 0]], preview: ['toad', 'drowned', 'mudling'], prop: 'bogLamp', propChips: ['#f0ffb8', '#b8f060', '#5a8a2c', '#46281a'],
            mist: true, sunset: '230,170,90', night: '4,18,16' } },
  ruins: { name: 'Павшая застава', dawn: 'над стенами заставы светает', difficulty: 3, desc: 'Крысы, мёртвые стрелки и латники в ржавой броне: мелкие удары её почти не берут. Мёртвый дозорный обходит заставу с фонарём, не попадайся ему на свет. Павший знаменосец ведёт мертвецов в бой: у его знамени они идут быстрее. Каторжник крутит над головой ядро на цепи, самострельщик бьёт болтом вдоль красной линии. Каменная тура ездит только прямо и давит всех на своей линии. Кружевница дёргает мертвецов за нитки: пробеги сквозь нитку, и она лопнет. Временами бьёт набат, а на руинах вспыхивает старый сторожевой костёр, и мертвецы сходятся его затоптать. А ещё с мельницы срывается жернов: толкни его, и он покатится, давя мертвецов. Встретятся старые ворота, пробеги в них: решётка рухнет прямо на погоню. Призрачный рыцарь зовёт на турнир: садись на коня и скачи ему навстречу.',
    cost: 500, unlockAt: 840, alarm: true, watch: true, mill: true, pendulum: true, joust: true, gate: true,
    roster: ['rat', 'skeleton', 'archer', 'wraith', 'armored', 'troll', 'boar', 'necro', 'sentry', 'bannerman', 'convict', 'arbalist', 'castle', 'lacer'], from: { wraith: 160, troll: 260 },
    swarm: ['rat', 'wraith'], boss: 'irongolem',
    look: { ambient: 'thistle', glowLife: 'moths', ground: '#4b4f45', blades: [['#43473e', 140], ['#555a4d', 120], ['#5d6452', 70], ['#3c4038', 90], ['#6a7258', 30]], specks: '#8a8478',
            patch: 'flagstones', decor: [['tuft', 0], ['rubble', 0], ['column', 0], ['tuft', 1], ['banner', 0], ['rubble', 1], ['stone', 0], ['bones', 0], ['tuft', 2],
              ['stone', 1], ['rubble', 0], ['column', 0]], preview: ['armored', 'archer', 'rat'], prop: 'brazier', propChips: ['#ffe890', '#ffa030', '#e8501a', '#2e2a44'],
            sunset: '255,150,90', night: '14,10,26' } },
  mines: { name: 'Хрустальные копи', dawn: 'в штольни тянет рассветом', difficulty: 3, desc: 'Брошенные копи, где из камня растут кристаллы. Стаи осколышей, мёртвые рудокопы в касках, летучие мыши под сводами. Жильный многоног ползёт цепью: разрубишь посередине, и ползут уже двое. Звонарь пускает по полу звенящее кольцо: ищи в нём просвет. Гоблин-подрывник ставит у тебя на пути тлеющий заряд: не подходи, он вспыхнет и рванёт. Слепыш не видит, зато слышит шаги: замри, и он тебя потеряет. Передразница повторяет каждый твой шаг по ту сторону светлой черты: веди её сквозь толпу. Железняк стягивает к себе старое железо со всей штольни: сойди с красной полосы, а толпу оставь на ней. Страж копей выбивает из пола осколышей. В штольнях копится гремучий газ: ударь врага в облаке, и оно рванёт. Из пола встают самоцветные жилы: бей их или копай. А порой вырастает хрустальный орган: лови его ноты, и каждая ударит волной по толпе. Из-под пола встают рельсы: замани толпу под состав и успей сойти.',
    cost: 550, unlockAt: 900,
    roster: ['shardling', 'bat', 'skeleton', 'miner', 'wraith', 'troll', 'gemeater', 'shaman', 'boar', 'crawler', 'ringer', 'sapper', 'mole', 'mime', 'lode'], from: { wraith: 160, troll: 250 },
    swarm: ['shardling', 'bat'], boss: 'crystalgolem', cavein: true, gas: true, vein: true, shaft: true, trolley: true, organ: true,
    look: { ambient: 'dust', glowLife: 'glints', ground: '#2a2733', blades: [['#25222e', 140], ['#302c3a', 120], ['#38344a', 70], ['#211e29', 90], ['#4a4560', 25]], specks: '#9a72e8',
            patch: 'crystalBed', patchGlow: true, decor: [['oreRock', 0], ['oreRock', 1], ['crystal', 0], ['crystal', 0], ['crystal', 1], ['rails', 0], ['rails', 1],
              ['beam', 0], ['cart', 0], ['pick', 0], ['bones', 0], ['oreRock', 0], ['crystal', 0]], preview: ['shardling', 'miner', 'bat'], prop: 'lantern', propChips: ['#ffd27a', '#ff7a24', '#824c25', '#595d7c'],
            sunset: '200,150,255', night: '10,6,28' } },
  dunes: { name: 'Поющие пески', dawn: 'над песками светает, и они замолкают', difficulty: 3, desc: 'Золотые дюны и головы забытых статуй. Пыльники петляют стаями, барханные скорпионы бьют жалом на упреждение, ветродуи сдувают героя песчаным порывом, солнцеловы ловят линзой солнце и жгут песок у тебя под ногами, а грифы пикируют с неба, если не нашли падали. Голова статуи с золотым знаком на лбу просыпается рядом с героем и поёт: песня обходит круг, как луч. Медная лампа скачет по дюнам сама, в ней джинн: потри её, и он исполнит три желания. Мумия ловит бинтом за ногу: беги, и она размотается. Пески поют и открывают воронку, она глотает врагов, а ветер пригоняет песчаную ладью: встань на неё и тарань всех на пути. Порой мимо бредёт призрачный караван: тебя призраки пропускают, а толпу нет, и с верблюдов можно сбить тюки с добычей. А если пробежать по гребню бархана, песок сползёт и засыплет врагов в его ложбине. Порой из песка встаёт каменный сфинкс и загадывает загадки о врагах: ответь верно, и они рассыплются песком. Страж песков поднимает из дюн пыльников.',
    cost: 600, unlockAt: 900,
    roster: ['sandling', 'bat', 'skeleton', 'scorpion', 'wraith', 'troll', 'shaman', 'boar', 'vulture', 'face', 'blower', 'lensman', 'carpet', 'genie', 'mummy'], from: { wraith: 160, troll: 250 },
    swarm: ['sandling', 'wraith'], boss: 'sandgolem', funnel: true, sail: true, caravan: true, barkhan: true, sphinx: true, carrion: true,
    // `grain: 'ripple'`: the ground's strokes lie flat, like ripples combed by the wind, instead of standing up like blades
    look: { ambient: 'sand', glowLife: 'scarabs', prints: ['#86622f', '#d9b67e'], ground: '#b48e58', grain: 'ripple', blades: [['#a8824e', 150], ['#bc9862', 130], ['#c9a56e', 80], ['#9c7646', 70], ['#d8b67e', 40]], specks: '#7a5634',
            patch: 'duneShade', decor: [['ripple', 0], ['ripple', 1], ['sandRock', 0], ['sandRock', 1], ['statue', 0], ['ripple', 0], ['pillar', 0], ['hornSkull', 0],
              ['dryBush', 0], ['dryBush', 1], ['urn', 0], ['bones', 0], ['statue', 1], ['ripple', 1]], preview: ['scorpion', 'sandling', 'skeleton'], prop: 'censer', propChips: ['#fbe08a', '#ffb040', '#a87a24', '#3a2408'],
            sunset: '255,150,70', night: '16,10,36' } },
  // Закатная нива (C243): a rye field in the last light; cornflowers and poppies in the rye, sheaves left standing, a
  // wattle fence along the balk; mown furrows for patches; chaff blows by on the wind, at night the ears catch the moon
  field: { name: 'Закатная нива', dawn: 'над нивой светает', difficulty: 3, desc: 'Ржаное поле в последнем свете. Полёвки бегут выводками, грачи кружат, пугала крадутся со спины, жницы мечут серпы петлёй. Снопники горят вдвое. Подожги скирду, и огонь перекинется на врагов. Накидай шишек в самовар, и он обдаст их паром. Прыгни на поднятый конец доски, и враги с другого улетят в небо. Соха пашет борозду: замкни кольцо. На закате твоя тень держит врагов. От гусей не беги: пойди на них, и они сомнут толпу. А Полуднице расскажи про лён, от семени до рубахи, и она скосит всех вокруг тебя. Подойди к караваю, и враги встанут в хоровод: пой с ними в лад, а потом выбирай.',
    cost: 650, unlockAt: 960,
    roster: ['vole', 'rook', 'skeleton', 'wraith', 'sheafman', 'troll', 'shaman', 'boar', 'hedgehog', 'tick', 'scarecrow', 'harvester', 'locust', 'goose', 'noon'], from: { wraith: 160, troll: 240 },
    swarm: ['vole', 'rook'], boss: 'strawgolem', plough: true, longshade: true, rick: true, samovar: true, seesaw: true, karavay: true,
    look: { ambient: 'chaff', glowLife: 'ryegleam', ground: '#544322', blades: [['#62502a', 150], ['#76622e', 130], ['#8e783a', 90], ['#4e3e22', 80], ['#a89040', 40]], specks: '#2e2010',
            patch: 'furrow', decor: [['ryeTuft', 0], ['ryeTuft', 1], ['ryeTuft', 2], ['ryeTuft', 0], ['cornflower', 0], ['poppy', 0], ['poppy', 0],
              ['sheaf', 0], ['stone', 0], ['fence', 0], ['bones', 0], ['stump', 0], ['ryeTuft', 1]], preview: ['vole', 'rook', 'sheafman'], prop: 'lantern', propChips: ['#ffd27a', '#ff7a24', '#824c25', '#595d7c'],
            sunset: '255,120,50', night: '16,8,30' } },
};

// Playable heroes: starting weapon and stat changes; extra heroes are unlocked with gold.
// `alt`: Облик победителя, the hero's second look once he has beaten the Lord: his sprite with the colours of the clothes
// turned this many degrees round the colour wheel (sprites.js, hueTurn)
const HEROES = {
  wanderer:  { name: 'Странник',      sprite: 'hero',      weapon: 'bolt', cost: 0, alt: 90,
               perks: [['+', 'Без слабых мест']], mods: {} },
  warden:    { name: 'Латница',       sprite: 'knight',    weapon: 'axe',  cost: 250, alt: 270,
               perks: [['+', '+20 к здоровью'], ['+', 'Броня +1: удары слабее'], ['-', 'Скорость −12%']],
               mods: { maxHp: 20, armor: 1, speed: -0.12 } },
  pyre:      { name: 'Жрица пламени', sprite: 'priestess', weapon: 'aura', cost: 400, alt: 180,
               perks: [['+', 'Зона оружия +15%'], ['+', '+0.4 здоровья в секунду'], ['-', 'Здоровья на 20 меньше']],
               mods: { area: 0.15, regen: 0.4, maxHp: -20 } },
  ranger:    { name: 'Следопытка',    sprite: 'ranger',    weapon: 'spear', cost: 300, alt: 90,
               perks: [['+', 'Скорость +10%'], ['+', 'Кристаллы летят издалека'], ['-', 'Здоровья на 20 меньше']],
               mods: { speed: 0.1, magnet: 0.4, maxHp: -20 } },
  druid:     { name: 'Друид',         sprite: 'druid',     weapon: 'thorns', cost: 350, alt: 180,
               perks: [['+', '+10 к здоровью'], ['+', 'Опыта на 10% больше'], ['-', 'Скорость −10%']],
               mods: { maxHp: 10, growth: 0.1, speed: -0.1 } },
  witch:     { name: 'Лунная ведьма', sprite: 'witch',     weapon: 'sickle', cost: 450, alt: 90,
               perks: [['+', 'Шанс крита +8%'], ['+', 'В сумерках (с 8:00) урон +15%'], ['-', 'Здоровья на 15 меньше']],
               mods: { crit: 0.08, duskMight: 0.15, maxHp: -15 } },
  tamer:     { name: 'Хозяйка стаи',  sprite: 'tamer',     weapon: 'spirit', cost: 400, alt: 180,
               perks: [['+', 'Волки кусают на 25% сильнее'], ['+', 'Скорость +5%'], ['-', 'Здоровья на 10 меньше']],
               mods: { petMight: 0.25, speed: 0.05, maxHp: -10 } },
  smith:     { name: 'Кузнец',        sprite: 'smith',     weapon: 'hammer', cost: 350, alt: 180,
               perks: [['+', 'Урон по элите и стражам +30%'], ['+', '+25 к здоровью'], ['-', 'Скорость −6%']],
               mods: { bigMight: 0.3, maxHp: 25, speed: -0.06 } },
  scribe:    { name: 'Рунописец',     sprite: 'scribe',    weapon: 'rune', cost: 400, alt: 90,
               perks: [['+', 'Руны манят врагов вдвое дальше'], ['+', 'Руны бьют на 30% сильнее'], ['-', 'Здоровья на 10 меньше']],
               mods: { runeLure: 1, runeMight: 0.3, maxHp: -10 } },
  dancer:    { name: 'Танцовщица клинков', sprite: 'dancer', weapon: 'orbit', cost: 400, alt: 180,
               perks: [['+', 'На 1 рунный клинок больше'], ['+', 'Клинки разлетаются вдвое чаще'], ['-', 'Здоровья на 10 меньше']],
               mods: { bladeCount: 1, bladeSwing: 1, maxHp: -10 } },
  storm:     { name: 'Заклинатель бурь', sprite: 'storm', weapon: 'lightning', cost: 450, alt: 270,
               perks: [['+', 'Молния перескакивает ещё на двух врагов'], ['+', 'Перескок бьёт в полную силу'], ['-', 'Здоровья на 15 меньше']],
               mods: { zapChain: 2, zapArc: 0.3, maxHp: -15 } },
  cutter:    { name: 'Огранщица',     sprite: 'cutter',    weapon: 'prism', cost: 450, alt: 90,
               perks: [['+', 'Лучи призмы на 25% длиннее'], ['+', 'На полпути луч раскалывается на три'], ['-', 'Здоровья на 15 меньше']],
               mods: { beamLen: 0.25, beamFork: 1, maxHp: -15 } },
  sculptor:  { name: 'Ваятель',       sprite: 'sculptor',  weapon: 'idol', cost: 450, alt: 270,
               perks: [['+', 'Идолы манят к себе врагов'], ['+', 'Идолы стоят на 30% дольше'], ['-', 'Скорость −8%']],
               mods: { idolLure: 1, idolLife: 0.3, speed: -0.08 } },
  stargazer: { name: 'Звездочёт',     sprite: 'stargazer', weapon: 'bolt', cost: 450, alt: 50,
               perks: [['+', 'Первое знамение уже на 1:30'], ['+', 'Знамение на выбор из четырёх'], ['-', 'Здоровья на 10 меньше']],
               mods: { omenEarly: 1, omenPick: 1, maxHp: -10 } },
  pilgrim:   { name: 'Скиталица',     sprite: 'pilgrim',   weapon: 'stride', cost: 400, alt: 150,
               perks: [['+', 'Скорость +12%'], ['+', 'Звёзды тропы горят вдвое дольше'], ['-', 'Здоровья на 15 меньше']],
               mods: { speed: 0.12, trailLife: 1, maxHp: -15 } },   // C79: 0.5 → 1 (bot, forest 48 runs: 30 → 40 wins; the herd's middle is 37)
  shepherd:  { name: 'Пастушка',      sprite: 'shepherd',  weapon: 'sling', cost: 400, alt: 200,
               perks: [['+', 'Камни пращи отскакивают на 2 раза больше'], ['+', 'Золота за забег на 20% больше'], ['-', 'Здоровья на 10 меньше']],
               mods: { slingHops: 2, greed: 0.2, maxHp: -10 } },
  // Мельник: his wind ward carries the crystals it passes over to him (`gustGather`), and a shot it blows away flies
  // back at the nearest foe for `gustBack` damage (on top of Око бури's own)
  miller:    { name: 'Мельник',       sprite: 'miller',    weapon: 'gust', cost: 400, alt: 210,
               perks: [['+', 'Ветряной оберег несёт к тебе кристаллы'], ['+', 'Сдутые выстрелы летят обратно во врагов'], ['-', 'Здоровья на 10 меньше']],
               mods: { gustGather: 1, gustBack: 20, maxHp: -10 } },
  // Перевозчица: as her pool of dusk closes, she mends `wellHeal` for each foe the burst catches (WELL.healMax at most a
  // burst), and the foes it catches wade slowly for `wellSlow` s, wet through with the dark water
  ferry:     { name: 'Перевозчица',   sprite: 'ferry',     weapon: 'well', cost: 400, alt: 150,
               perks: [['+', 'Взрыв омута лечит: 0,5 за врага, до 3'], ['+', 'Задетые взрывом вязнут 0,8 секунды'], ['-', 'Здоровья на 20 меньше']],
               mods: { wellHeal: 0.5, wellSlow: 0.8, maxHp: -20 } },
  // Кочевница: what speed adds to her flail's blow counts `flailRun` + 1 times over (only the gain: the slow side strikes
  // no softer), and her chain is `flailLen` longer
  nomad:     { name: 'Кочевница',     sprite: 'nomad',     weapon: 'flail', cost: 400, alt: 200,
               perks: [['+', 'Прибавка к удару кистеня на бегу вдвое больше'], ['+', 'Цепь кистеня длиннее на 6'], ['-', 'Здоровья на 15 меньше']],
               mods: { flailRun: 1, flailLen: 6, maxHp: -15 } },
  // Травница: her vine drinks `vineSip` more a sip (and its cup holds that much more a second), and when a held foe
  // falls its shoot leaps straight on to the next (`vineJump`, like Ненасытный вьюн)
  herbalist: { name: 'Травница',      sprite: 'herbalist', weapon: 'vine', cost: 400, alt: 180,
               perks: [['+', 'Лоза лечит на 50% больше'], ['+', 'С павшего врага побег сразу перекидывается на соседа'], ['-', 'Здоровья на 15 меньше']],
               mods: { vineSip: 0.5, vineJump: 1, maxHp: -15 } },
  // Вестница: two dashes back to back from the start (`dashMore`, as Ветер в сапогах, and with it three), and each dash
  // cuts the foes it passes as Перо буревестника's first level does (`feather`, which the item's cards add to)
  herald:    { name: 'Вестница',      sprite: 'herald',    weapon: 'gust', cost: 400, alt: 160,
               perks: [['+', 'Два рывка подряд'], ['+', 'Рывок рассекает врагов на пути'], ['-', 'Здоровья на 15 меньше']],
               mods: { dashMore: 1, feather: 1, maxHp: -15 } },
  // Скоморох: a wandering juggler. Each time his disc glances off an edge of the view it hits `discEdge` harder (of its
  // own damage, adding up: +15%, +30%, …), and his discs fly `discLife` s longer, so they glance more
  jester:    { name: 'Скоморох',      sprite: 'jester',    weapon: 'disc', cost: 400, alt: 200,
               perks: [['+', 'Каждый отскок диска: +15% к его урону'], ['+', 'Диски летают на секунду дольше'], ['-', 'Здоровья на 15 меньше']],
               mods: { discEdge: 0.15, discLife: 1, maxHp: -15 } },
  // Пасечница: a beekeeper with a smoker. Her swarm has `beeCount` more bees (Гнев улья's too), and each bee, having
  // stung, flies on to `beeHop` more foes before it comes home
  beekeeper: { name: 'Пасечница',     sprite: 'beekeeper', weapon: 'bees', cost: 400, alt: 150,
               perks: [['+', 'В рое на 1 пчелу больше'], ['+', 'Ужалив, пчела летит жалить ещё одного врага'], ['-', 'Здоровья на 15 меньше']],
               mods: { beeCount: 1, beeHop: 1, maxHp: -15 } },
  // Грибник: an old mushroom forager with a big puffball. His spore clouds reach `sporeReach` further, and the poison
  // on a foe builds `sporeStacks` layers deeper (Грибница's too)
  forager:   { name: 'Грибник',       sprite: 'forager',   weapon: 'spores', cost: 400, alt: 200,
               perks: [['+', 'Яд копится на 2 слоя глубже'], ['+', 'Облако спор на 20% дальше'], ['-', 'Здоровья на 15 меньше']],
               mods: { sporeStacks: 2, sporeReach: 0.2, maxHp: -15 } },
  // Провожатая: she sees the dead off. Her lantern holds `soulCap` more souls (Негасимый фонарь's too), so its volleys
  // are bigger, and each of its flames goes through `soulPierce` more foes
  guide:     { name: 'Провожатая',    sprite: 'guide',     weapon: 'souls', cost: 400, alt: 160,
               perks: [['+', 'Фонарь держит на 2 души больше'], ['+', 'Огоньки прошивают ещё одного врага'], ['-', 'Здоровья на 15 меньше']],
               mods: { soulCap: 2, soulPierce: 1, maxHp: -15 } },
  // Пряха: she spins the silver thread. She keeps `pegMore` more pegs standing (Поющая сеть's too), and her threads are
  // `threadW` thicker (THREAD.w 5 → 10), so a ring catches the foes beside the thread as well as those on it
  spinner:   { name: 'Пряха',         sprite: 'spinner',   weapon: 'thread', cost: 400, alt: 150,
               perks: [['+', 'На 1 колышек больше'], ['+', 'Нить задевает врагов вдвое шире'], ['-', 'Здоровья на 15 меньше']],
               mods: { pegMore: 1, threadW: 5, maxHp: -15 } },
  // Вещунья: a seeress who keeps ravens. Hers finish a plain foe left with `ravenCut`% more of its health (Вещие вороны'
  // too), and a raven that has just finished one is ready at once for the next (`ravenChain`: no cooldown after a kill)
  seeress:   { name: 'Вещунья',       sprite: 'seeress',   weapon: 'raven', cost: 400, alt: 300,
               perks: [['+', 'Вороны добивают раненых с 15% больше'], ['+', 'Добив врага, ворон сразу бросается на следующего'], ['-', 'Здоровья на 15 меньше']],
               mods: { ravenCut: 15, ravenChain: 1, maxHp: -15 } },   // forest 48: ravenCut 10 23 wins, 15 26 (wanderer 25)
  // Летунья (C212): she flies kites. Her strings are `kiteLen` longer (× the weapon's `len`, Драконий змей's too), and a
  // foe her string or kite cuts is slowed for `kiteSlow` s (slowBy 'kite'; not a guardian)
  flyer:     { name: 'Летунья',       sprite: 'flyer',     weapon: 'kite', cost: 400, alt: 200,
               perks: [['+', 'Нитка змея на четверть длиннее'], ['+', 'Задетый змеем враг на 0,6 с замедлен'], ['-', 'Здоровья на 10 меньше']],
               mods: { kiteLen: 0.25, kiteSlow: 0.6, maxHp: -10 } },
  // Порубежник (C223): he keeps the frontier with palisades. Each time his stakes come up, a second row comes up under
  // the nearest walker the first row doesn't reach (`stakeTwin`; Калёный острог's too), and his rows are `stakeMore`
  // stakes longer
  borderer:  { name: 'Порубежник',    sprite: 'borderer',  weapon: 'stakes', cost: 400, alt: 150,
               perks: [['+', 'Колья встают сразу под двумя врагами'], ['+', 'В ряду на 2 кола больше'], ['-', 'Здоровья на 15 меньше']],
               mods: { stakeTwin: 1, stakeMore: 2, maxHp: -15 } },
  // Мыловарка (C229): she blows bubbles from a wand. She blows `bubbleMore` more of them each time (Пенная гроздь's too),
  // and a foe caught in one of hers floats away from her at `bubbleDrift` a second while it hangs (from where it was
  // caught, straight away from where she stood)
  soaper:    { name: 'Мыловарка',     sprite: 'soaper',    weapon: 'bubble', cost: 400, alt: 200,
               perks: [['+', 'На 1 пузырь больше'], ['+', 'Пойманный враг уплывает от неё в пузыре'], ['-', 'Здоровья на 15 меньше']],
               mods: { bubbleMore: 1, bubbleDrift: 24, maxHp: -15 } },
  // Табунщик (C232): a horse-herder of the steppe with a rope. He throws `lassoMore` more nooses each time (Ловчий
  // аркан's too), and swings each foe he ropes once round himself before he throws it (`lassoSpin` s a turn; see
  // CONFIG.hero.spin): it knocks away the foes it meets on the way round. Forest 48: 23 and 21 (--seed0 48) wins vs the
  // wanderer with the lasso from the start 26 / 19 and without it 21 / 18; his lasso 243–257 dps (the wanderer's 133–156)
  herder:    { name: 'Табунщик',      sprite: 'herder',    weapon: 'lasso', cost: 400, alt: 200,
               perks: [['+', 'На 1 аркан больше'], ['+', 'Раскручивает пойманного вокруг себя и сбивает им врагов'], ['-', 'Здоровья на 15 меньше']],
               mods: { lassoMore: 1, lassoSpin: 0.5, maxHp: -15 } },
  // Княжна (C236): a princess in exile who wears a crown of cut crystals over her head. While it holds no shards it sends
  // one out by itself every `crownSelf` s at the nearest foe in its reach (the crown alone is fed only by crystals, and
  // at the start there are none), and a shard of hers that fells a foe bursts there into `crownSplit` smaller ones that
  // fly on (CONFIG.hero.shatter). The first try, +1 shard a crystal instead of the shards by themselves: forest 48 2 and 3
  // wins, median life 151 / 167 s (nothing to fell the first foes, and the crown overflowed: more lost than flew). With a
  // shard every 0.4 s: 37 / 39 (no splitting 37, a shard every 0.7 s 36, every 1 s 33; Огранщица on the same runs 37,
  // Заклинатель бурь 22): the crown is strong as the only weapon from the start, not because of her perks (a lighter
  // crown, 10 a shard and +4/+5/+6, gave her 31 and the wanderer with it 20 vs 21, so the weapon stays). Now, every 1 s:
  // 33 and 38 (--seed0 48) wins, Огранщица 37 / 29, so she costs what the strong ones do; her crown ~480 dps
  princess:  { name: 'Княжна',        sprite: 'princess',  weapon: 'crown', cost: 450, alt: 150,
               perks: [['+', 'Пустой венец сам выпускает осколок раз в секунду'], ['+', 'Осколок, сразивший врага, раскалывается на два'], ['-', 'Здоровья на 15 меньше']],
               mods: { crownSelf: 1, crownSplit: 2, maxHp: -15 } },
  // Дударь (C255): a young piper from the reed beds who plays Колдовская свирель. His tune takes `pipeMore` more foes each
  // time, and a foe under his spell that bites another to death stays under it `pipeFeed` s longer (up to its full spell)
  piper:     { name: 'Дударь',        sprite: 'piper',     weapon: 'pipe', cost: 400, alt: 200,
               perks: [['+', 'Зачаровывает на 1 врага больше'], ['+', 'Загрызший врага остаётся под чарами на секунду дольше'], ['-', 'Здоровья на 15 меньше']],
               mods: { pipeMore: 1, pipeFeed: 1, maxHp: -15 } },
  // Дед Ковыль (C261): an old man of the dry steppe whose bushes roll where the wind sends them (Перекати-поле). He sends
  // `tumbleMore` more bushes each time, and each sets off as grown as if it had already knocked down `tumbleHead` foes
  // (wider, a harder blow, a bigger burst), though it still counts to the same cap; Суховей's young bushes start small
  kovyl:     { name: 'Дед Ковыль',    sprite: 'kovyl',     weapon: 'tumble', cost: 400, alt: 190,
               perks: [['+', 'Выкатывает на 1 куст больше'], ['+', 'Кусты выкатываются подросшими, будто уже сбили двоих'], ['-', 'Здоровья на 15 меньше']],
               mods: { tumbleMore: 1, tumbleHead: 2, maxHp: -15 } },
  // Рудознатец (C269): an ore-seeker who walks the hills with a hazel rod and listens for ore in the rock (Гномий бурав).
  // He sends `augerMore` more augers, and each sets off already spun up as if it had bored `augerSpin` s; a heavy sack of
  // ore on his back, so he walks a little slower
  prospector: { name: 'Рудознатец',  sprite: 'prospector', weapon: 'auger', cost: 400, alt: 150,
               perks: [['+', 'Пускает на 1 бурав больше'], ['+', 'Буравы вылетают уже раскрученными'], ['-', 'Ходит чуть медленнее']],
               mods: { augerMore: 1, augerSpin: 1, speed: -0.06 } },
  // Свечница (C275): a candle-maker who works wax, and her Восковая кукла with it. A foe her pin fells melts down into a
  // candle stub in a pool of wax (`dollMelt`; CONFIG.hero.stub): walkers that step in it stick, and while the wax is on
  // them her pins take them too, whatever kind they are
  chandler:  { name: 'Свечница',      sprite: 'chandler',  weapon: 'doll', cost: 400, alt: 200,
               perks: [['+', 'Сражённый булавкой оплывает огарком в лужице воска: враги в ней вязнут'], ['+', 'Кто в воске, того булавка колет тоже, какого бы вида он ни был'], ['-', 'Здоровья на 15 меньше']],
               mods: { dollMelt: 1, maxHp: -15 } },
  // Метельщица (C283): she sweeps the leaves of the whole Twilight Forest, and the forest's guests with them (Помело).
  // Where her pile was struck a heap of dry leaves smoulders (`leafHeap`; CONFIG.hero.leaf): walkers catch fire in it, and
  // swept up again it makes the next pile bigger and sets it ablaze
  sweeper:   { name: 'Метельщица',    sprite: 'sweeper',   weapon: 'broom', cost: 400, alt: 150,
               perks: [['+', 'На месте кучи тлеют сухие листья: кто в них наступит, загорится'], ['+', 'Листья, снова попав под помело, идут в счёт за троих, и вся куча вспыхивает'], ['-', 'Здоровья на 15 меньше']],
               mods: { leafHeap: 1, maxHp: -15 } },
  // Зеркальщица goes from village to village with mirrors on her back, and starts with Солнечный зайчик. She sets a mirror
  // down behind her (`glass`; CONFIG.hero.glass): the hare's reflection leaps out of it to the other side, till it shatters
  glazier: { name: 'Зеркальщица', sprite: 'glazier', weapon: 'hare', cost: 400, alt: 140,
             perks: [['+', 'Ставит за собой зеркала: зайчик скачет в одну сторону, отражение в другую'],
                     ['+', 'Отдав пять отражений, зеркало бьётся и ранит осколками всех рядом'],
                     ['-', 'Здоровья на 15 меньше']],
             mods: { glass: 1, maxHp: -15 } },
  // Лоскутница sews whatever comes to hand, and starts with Портновская игла. The foes on her thread leave scraps as they
  // fall, and out of the scraps she makes a quilt to throw over the crowd (`quilt`; CONFIG.hero.quilt)
  quilter: { name: 'Лоскутница', sprite: 'quilter', weapon: 'needle', cost: 400, alt: 200,
             perks: [['+', 'С каждого прошитого врага, когда он падёт, ей достаётся лоскут'],
                     ['+', 'Из 20 лоскутов шьёт одеяло: толпа под ним стоит 3 с, удары вдвое больнее'],
                     ['-', 'Здоровья на 15 меньше']],
             mods: { quilt: 1, maxHp: -15 } },
  // Гусляр (C311): an old teller of tales with a white beard, whose Гусли-самогуды play by themselves. The hardiest of the foes
  // can't keep its feet still and comes out to dance squatting (`solo`; CONFIG.hero.solo), kicking the crowd about
  gusliar: { name: 'Гусляр', sprite: 'gusliar', weapon: 'gusli', cost: 400, alt: 150,
             perks: [['+', 'Под гусли самый крепкий враг идёт вприсядку сквозь толпу'],
                     ['+', 'На каждый такт раскидывает всех пинками, в конце падает без сил'],
                     ['-', 'Здоровья на 15 меньше']],
             mods: { solo: 1, maxHp: -15 } },
  // Сказочница (C320): a grandmother who tells tales by the light of a splinter (Лучина) and shows them with her hands: a wolf,
  // an owl and a hare of shadow by turns (`tale`; CONFIG.hero.tale)
  teller: { name: 'Сказочница', sprite: 'teller', weapon: 'luchina', cost: 400, alt: 210,
            perks: [['+', 'Складывает руки у огня, и тень зверя оживает: волк рвёт толпу'],
                    ['+', 'Сова раскидывает врагов крыльями, заяц уводит погоню за собой'],
                    ['-', 'Здоровья на 15 меньше']],
            mods: { tale: 1, maxHp: -15 } },
  // Змеёвка (C329): the Great Snake's daughter out of the miners' tales, with a golden plait to her heels. When foes crowd her she turns into
  // a little snake, slips away between their feet, and whom she brushes turns to gold (`gild`; CONFIG.hero.gild)
  zmeyka: { name: 'Змеёвка', sprite: 'zmeyka', weapon: 'poloz', cost: 400, alt: 160,
            perks: [['+', 'Обступят трое или ранят — уползёт змейкой, никто не достанет'],
                    ['+', 'Кто теснил и кого задела — золотые: разбившись, ранят соседей и лечат её'],
                    ['-', 'Здоровья на 15 меньше']],
            mods: { gild: 1, maxHp: -15 } },
  // Игрушечник (C338): a carver from the toymakers' village with a box of toys on his back. He winds the whipped top, and his peasant and bear strike
  // with their hammers whenever he turns sharply (`clack`; CONFIG.hero.clack)
  toyman: { name: 'Игрушечник', sprite: 'toyman', weapon: 'kubar', cost: 400, alt: 200,
            perks: [['+', 'Резко развернётся — игрушка бьёт вокруг и сбивает снаряды: мужик крушит, медведь расшвыривает'],
                    ['+', 'Чем длиннее разбег, тем сильнее удар; кубарь рядом летит, как от кнута'],
                    ['-', 'Здоровья на 15 меньше']],
            mods: { clack: 1, maxHp: -15 } },
  // Коза-дереза (C347): the quarrelsome goat of the tale, in a raspberry sarafan. Her slabs stand up behind her as she runs, and whoever is before her
  // gets her horns (`goat`; CONFIG.hero.goat)
  goat:   { name: 'Коза-дереза', sprite: 'goat', weapon: 'domino', cost: 400, alt: 170,
            perks: [['+', 'Разбежится по прямой — первого встречного поднимет на рога, и он летит, сшибая остальных'],
                    ['+', 'Каждый третий раз подряд топочет: враги вокруг оглушены, снаряды падают'],
                    ['-', 'Здоровья на 15 меньше']],
            mods: { goat: 1, maxHp: -15 } },
  // Кот учёный (C356) from the oak by the sea: a learned Siberian in spectacles. To the right he sings, to the left he tells tales, and the two of them
  // set his golden chain going (`bayun`; CONFIG.hero.bayun)
  bayun:  { name: 'Кот учёный', sprite: 'bayun', weapon: 'gorodki', cost: 400, alt: 170,
            perks: [['+', 'Идёт направо — заводит песнь: она сносит врагов впереди и ломает снаряды'],
                    ['+', 'Идёт налево — говорит сказку: враги рядом засыпают. После обеих кружит златая цепь'],
                    ['-', 'Здоровья на 15 меньше']],
            mods: { bayun: 1, maxHp: -15 } },
  // Китоврас (C365), the wise centaur of the tale of King Solomon, who never walked but straight on: houses were pulled down before him. A road rolls out ahead of
  // him, and at its end he strikes with his hooves (`pave`; CONFIG.hero.pave)
  kitovras: { name: 'Китоврас', sprite: 'kitovras', weapon: 'bow', cost: 400, alt: 170,
            perks: [['+', 'Бежит прямо, и перед ним стелется дорога: враги расступаются, снаряды падают'],
                    ['+', 'Пройдёт её до конца, ударит копытом: по всей дороге врагов раскидает, а кто шёл следом, тем вдвое'],
                    ['-', 'Здоровья на 15 меньше']],
            mods: { pave: 1, maxHp: -15 } },
  // Колобок (C374), the round loaf of the tale, who got away from everybody and sang about it. A foe he slips away from unhurt is a line of his song; after six he rolls through
  // the crowd like a ball through skittles (`kolob`; CONFIG.hero.kolob)
  kolobok: { name: 'Колобок', sprite: 'kolobok', weapon: 'uhvat', cost: 400, alt: 170,
            perks: [['+', 'Пробежит мимо врага, и тот не достанет: «и от тебя ушёл!» Шесть таких, и песенка спета'],
                    ['+', 'Тогда катится сквозь толпу: враги летят кеглями, снаряды ломаются, самого не достать'],
                    ['-', 'Здоровья на 15 меньше']],
            mods: { kolob: 1, maxHp: -15 } },
  // Птичница (C410) from the tale «Диво дивное, чудо чудное»: a stout countrywoman who keeps a wonder goose of gold. Whoever touches it can't let go, nor can whoever touches him, and a string of foes trots after her; when she runs round and catches the last of
  // them, the goose shakes itself and they all fly off (`divo`; CONFIG.hero.divo)
  ptichnitsa: { name: 'Птичница', sprite: 'ptichnitsa', weapon: 'pan', cost: 400, alt: 160,
            perks: [['+', 'За ней идёт диво-гусь: кто его тронет, прилипнет, а кто тронет прилипшего, прилипнет к нему'],
                    ['+', 'Обеги кругом и догони хвост этой вереницы: гусь встряхнётся, и все разлетятся, сшибая остальных'],
                    ['-', 'Здоровья на 15 меньше']],
            mods: { divo: 1, maxHp: -15 } },
  // Пострел (C401), «наш пострел везде поспел»: a boy who slips through between two foes, and they knock their heads together behind his back; after five the crowd plays the old game «Ручеёк» with him, pairs with their hands
  // held up, and he runs through under them (`scamp`; CONFIG.hero.scamp)
  scamp: { name: 'Пострел', sprite: 'scamp', weapon: 'oxo', cost: 400, alt: 150,
            perks: [['+', 'Прошмыгнёт между двумя врагами, и они стукнутся лбами'],
                    ['+', 'После пяти таких пар толпа играет с ним в ручеёк: встаёт парами, руки вверх. Беги под ними до конца: никто не тронет, а пары стукаются одна за другой'],
                    ['-', 'Здоровья на 15 меньше']],
            mods: { scamp: 1, maxHp: -15 } },
  // Леший (C392), the wood goblin of the old tales: as tall as the trees in the forest and lower than the grass in the field. The thicker the crowd round him, the taller he is, and each step falls on their heads; at his full height
  // he hoots, and they lose their way; with nobody near he is too small to be hit (`leshy`; CONFIG.hero.leshy)
  leshy: { name: 'Леший', sprite: 'leshy', weapon: 'resheto', cost: 400, alt: 150,
            perks: [['+', 'Чем гуще толпа, тем выше он вырастает, и каждый шаг бьёт врагов под ногами'],
                    ['+', 'Вырос до неба, и кричит «Ау!»: враги сбиваются с пути и бродят кругами. А без врагов он ниже травы, и выстрелы летят мимо'],
                    ['-', 'Здоровья на 15 меньше']],
            mods: { leshy: 1, maxHp: -15 } },
  // Горшеня (C383), the potter of the old tales, whom nobody could outwit. He carries a pot as big as himself on his back; as he stands still among foes he hides under it, they rap on the clay, and as he
  // sets off it bursts and the sherds clear his way (`crock`; CONFIG.hero.crock)
  gorshenya: { name: 'Горшеня', sprite: 'gorshenya', weapon: 'skalka', cost: 400, alt: 190,
            perks: [['+', 'Остановится среди врагов и спрячется под корчагу: не достать ни зубами, ни снарядом'],
                    ['+', 'Враги стучат по глине. Пойдёт, и корчага лопнет: черепки летят вперёд, и чем больше стучали, тем больнее'],
                    ['-', 'Здоровья на 15 меньше']],
            mods: { crock: 1, maxHp: -15 } },
};

const HEAL_OPTION = { name: 'Походный хлеб', icon: 'iBread', text: 'Восстанавливает 40 здоровья', heal: 40 };

// Знамения (CONFIG.omen): `mods` add to the stats like an item, `hpMul` scales the health; the rest is in omenSystem / omenKill
const OMENS = {
  reap:  { name: 'Жатва',    icon: 'iOmenReap',  text: 'Каждый 20-й поверженный враг вспыхивает и ранит всех вокруг' },
  dew:   { name: 'Роса',     icon: 'iOmenDew',   text: 'Каждый подобранный кристалл опыта лечит 0,25 здоровья' },
  storm: { name: 'Гроза',    icon: 'iOmenStorm', text: 'Раз в 5 секунд молния бьёт самого крепкого врага на экране' },
  miser: { name: 'Скупец',   icon: 'iOmenCoin',  mods: { greed: 0.5 }, hpMul: 0.85, text: '+50% золота, но здоровья на 15% меньше' },
  steel: { name: 'Сталь',    icon: 'iOmenSteel', mods: { armor: 2, speed: -0.06 }, text: 'Удары по тебе слабее на 2, но бег на 6% медленнее' },
  dusk:  { name: 'Сумрак',   icon: 'iOmenDusk',  mods: { duskMight: 0.25 }, text: 'С 8:00 и до конца забега урон +25%' },
  wrath: { name: 'Ярость',   icon: 'iOmenWrath', text: '+1% урона за каждые 100 поверженных врагов в забеге, до +30%' },
  moons: { name: 'Две луны', icon: 'iOmenMoons', mods: { rerolls: 2, banishes: 1 }, text: '+2 переброса и +1 изгнание карточек' },
  gleam: { name: 'Зарница',  icon: 'iOmenGleam', text: 'Каждый новый уровень зажигает зарницу: она ранит врагов вокруг и лечит 5 здоровья' },
  lull:  { name: 'Затишье',  icon: 'iOmenLull',  text: 'Пока стоишь на месте, оружие бьёт на 30% чаще' },
  beast: { name: 'Загнанный зверь', icon: 'iOmenBeast', text: 'Пока здоровья меньше половины, урон +30% и бег на 10% быстрее' },
  poise: { name: 'Без царапины', icon: 'iOmenPoise', text: 'Пока тебя не ранят, урон растёт: +4% каждые 5 секунд, до +40%. Рана сбрасывает всё' },
  hunt:  { name: 'Охотничий азарт', icon: 'iOmenHunt', text: 'Элита приходит чаще, а каждая сражённая даёт +6% урона до конца забега, до +36%' },
  thick: { name: 'В гуще', icon: 'iOmenThick', text: 'Чем теснее толпа, тем сильнее удары: +3% урона за каждого врага в круге вокруг тебя, до +36%' },
  rime:  { name: 'Иней', icon: 'iOmenRime', text: 'Каждые 8 секунд от тебя расходится иней: враги рядом замедлены на 3 секунды' },
  rush:  { name: 'Разбег', icon: 'iOmenRush', text: 'Пока бежишь без остановки, урон растёт: +2% каждую секунду, до +30%. Стоит замереть, и разбег пропадает' },
  lamps: { name: 'Свет фонарей', icon: 'iOmenLamps', text: 'Фонари загораются вдвое чаще, к ним ведут стрелки, и в каждом только находка: ни простого золота, ни кристалла' },
  umbra: { name: 'Тень-спутница', icon: 'iOmenUmbra', text: 'Твоя тень идёт за тобой след в след и ранит врагов, через которых проходит. С ночью она крепнет, как и враги' },
  place: { name: 'Место силы', icon: 'iOmenPlace', text: 'Раз в 24 секунды рядом загорается золотой круг: в нём и ещё 5 секунд после урон +40%' },
  strew: { name: 'Россыпь', icon: 'iOmenStrew', text: 'Кристалл, что пролежал на земле 5 секунд, мерцает. Враг, наступивший на него, вызовет вспышку: она ранит всех вокруг, а кристалл останется' },
  year:  { name: 'Колесо года', icon: 'iOmenYear', text: 'Каждые 40 секунд меняется время года: весной здоровье +1 в секунду, летом урон +25%, осенью опыта +30%, зимой враги на 15% медленнее' },
  debt:  { name: 'Отсрочка', icon: 'iOmenDebt', text: 'Рана отнимает здоровье не сразу, а через 5 секунд. Каждый враг, сражённый за это время, списывает с неё 2%, до 20%. Новая рана взыщет прежнюю сразу' },
  zodiac: { name: 'Созвездие', icon: 'iOmenZodiac', text: 'Раз в 1,5 секунды сражённый враг оставляет звезду. Пятая замыкает созвездие: оно вспыхивает, ранит всех внутри и отдаёт тебе все кристаллы из него' },
  fork:  { name: 'Распутье', icon: 'iOmenFork', text: 'Раз в 45 секунд впереди встаёт камень и три дороги. К мечу: урон +50% на 20 секунд за 12% здоровья. К монетам: клад и толпа врагов. К сердцу: +30 здоровья, но 10 секунд удары слабее' },
  comet: { name: 'Хвостатая звезда', icon: 'iOmenComet', text: 'Над тобой встаёт комета, её хвост медленно метёт поле по кругу. В его свете удары по врагам сильнее на 50%. Срази там 50 врагов, и звезда хлестнёт хвостом вокруг тебя' },
  salt:  { name: 'Просыпанная соль', icon: 'iOmenSalt', text: 'Раз в 10 секунд бросаешь соль через левое плечо: враги сцепляются в кучу-малу, и она катится следом. Все вокруг, даже шаманы, забывают о тебе и бегут в драку. Элиту куча лупит всей толпой' },
  iris:  { name: 'Радуга', icon: 'iOmenIris', text: 'Раз в 15 секунд встаёт радуга. Одним концом она пьёт врагов, из другого они сыплются лягушками: скачут, не кусают и ранятся сильнее. Пробеги под ней, и 6 секунд урон +30%' },
  china: { name: 'Посуда к счастью', icon: 'iOmenChina', text: 'Раз в 12 секунд враги рядом подхватывают стопки посуды: идут осторожно и не кусают, оружие их не берёт. Задень одного, и звон побежит по соседям. Каждая разбитая стопка прибавит удачи' },
  depart: { name: 'Присядем на дорожку', icon: 'iOmenDepart', text: 'Замри на миг, и ты присядешь на узелок, а с тобой и все враги вокруг: таков обычай. Потом беги прочь: на пути встанут верстовые столбы, каждый даёт +8% урона. Но возвращаться нельзя' },
  sneeze: { name: 'Чих к правде', icon: 'iOmenSneeze', text: 'Раз в 15 секунд перо щекочет тебе нос. Повернись к толпе и чихни: врагов сдует, а отдача унесёт тебя прочь. Кого задело, тот скоро чихнёт сам и заразит соседей. Каждый десятый чих: «Будь здоров!»' },
  inside: { name: 'Рубаха наизнанку', icon: 'iOmenInside', text: 'Раз в 15 секунд рубаха выворачивается наизнанку: быть битому! Но и тумаки наизнанку: не ранят, а лечат. Кто тебя стукнет, сам вывернется и поколотит своих, а ты встряхнёшь рубаху и разметаешь толпу. Меньше пяти тумаков, и рубаха сама тебя отхлещет' },
  daisy: { name: 'Любит, не любит', icon: 'iOmenDaisy', text: 'Раз в 8 секунд в руке ромашка. Бежишь, и лепестки говорят по очереди: любит, не любит, плюнет, поцелует, к сердцу прижмёт, к чёрту пошлёт. Замри на нужном слове, и оно сбудется' },
  slumber: { name: 'Летал во сне', icon: 'iOmenSlumber', text: 'Раз в 12 секунд ты засыпаешь и летаешь во сне. Проведи путь над толпой, и твой сон, ростом до неба, пройдёт по нему и всех растопчет. Летаешь, значит растёшь: +1 здоровья за 10 врагов' },
  eagle: { name: 'Орёл или решка', icon: 'iOmenEagle', text: 'Раз в 7 секунд на дороге крутится монета. Подними её орлом, и орёл пять раз ударит по самым крепким. Решкой, и на толпу рухнет клетка. Трижды подряд одной стороной: вдвое сильнее' },
  guest: { name: 'Упала вилка', icon: 'iOmenGuest', text: 'Раз в 7 секунд впереди тебя виснет огромная вилка, ложка или нож, враги сбегаются под тень поглазеть. Остановись, и прибор рухнет. После третьего гость смахнёт толпу со стола' },
  rooster: { name: 'Третьи петухи', icon: 'iOmenRooster', text: 'Петух кричит трижды, и с края встаёт заря. Нечисть на свет не ступит, а кого он застал, тот слепнет и горит. Встреть на свету третий крик, и заря хлынет по всему полю' },
  crane: { name: 'Журавлиный клин', icon: 'iOmenCrane', text: 'Раз в 16 секунд летит журавлиный клин. Догони тень вожака, и журавли закружат колесом: собьют крыльями врагов и выстрелы. Потом клин умчится вперёд и расчистит дорогу' },
  cat:   { name: 'Чёрная кошка', icon: 'iOmenCat', text: 'Раз в 15 секунд чёрная кошка перебегает дорогу между тобой и врагами. Кто переступит её след, споткнётся, и 6 секунд ему не будет везти: каждый удар по нему двойной' },
};

// Сверх предела: once the cards run out of weapons and items to raise, small boons fill them. Each can be taken again
// and again up to `max` (gold has no end); `stat` and `per` work as on a passive, `gold` is paid at once.
// While no item is left at all, the bread stays as the last card.
const BOONS = {
  fury:   { name: 'Жар битвы',       icon: 'iBoonMight', stat: 'might',  per: 0.03, max: 20, text: '+3% урона' },
  stride: { name: 'Попутный ветер',  icon: 'iBoonHaste', stat: 'speed',  per: 0.02, max: 10, text: '+2% скорости бега' },
  tempo:  { name: 'Ровное дыхание',  icon: 'iBoonTome',  stat: 'cd',     per: -0.02, max: 10, text: 'Оружие перезаряжается на 2% быстрее' },
  brawn:  { name: 'Закалённое тело', icon: 'iBoonHeart', stat: 'maxHp',  per: 6,    max: 20, text: '+6 к здоровью и лечит 6' },
  reach:  { name: 'Широкий замах',   icon: 'iBoonArea',  stat: 'area',   per: 0.03, max: 10, text: '+3% к размеру атак' },
  spring: { name: 'Тихий родник',    icon: 'iBoonRegen', stat: 'regen',  per: 0.1,  max: 10, text: '+0.1 здоровья в секунду' },   // C84
  knack:  { name: 'Зоркость',        icon: 'iBoonOwl',   stat: 'crit',   per: 0.02, max: 10, text: '+2% к шансу двойного удара' },
  purse:  { name: 'Горсть монет',    icon: 'iBoonCoin',  gold: 20,       text: '+20 золота' },
};

// First-run tips, each shown once per device (ids kept in sr_meta.tips).
// `run` tips pop up over the battlefield; `panel` tips sit inside a menu panel.
const TIPS = {
  move:   { run: true, text: 'Веди пальцем в любом месте экрана, чтобы идти', desk: 'Ходи на WASD или стрелках' },
  auto:   { run: true, text: 'Оружие бьёт само. Твоё дело не попасться толпе' },
  gems:   { run: true, text: 'Собирай кристаллы: они дают новый уровень' },
  dash:   { run: true, text: 'Кнопка справа внизу — рывок: короткий бросок, во время которого тебя не задеть', desk: 'Пробел — рывок: короткий бросок, во время которого тебя не задеть' },
  lowhp:  { run: true, text: 'Мало здоровья! Зелья падают с врагов, лечат на 30' },
  elite:  { run: true, text: 'Элита и стражи роняют сундуки. В сундуке бывает эволюция' },
  gifts:  { run: true, text: 'Знак у короны элиты — её дар: стремительная догонит, оберег пробей, взрывная рассыплет огни, вожак зовёт своих, целящая лечит, стужевая замедляет' },
  mimic:  { run: true, text: 'Фонарь-обманка! Иногда фонарь моргает: это зверь. Побьёшь его, и он рассыплет золото' },
  prop:   { run: true, text: 'Разбей фонарь оружием или на бегу: внутри зелье, золото или свиток' },
  chalk: { run: true, text: 'Обережный мел: враги не переступят черту, она их жжёт, а выстрелы рассыпаются о неё. Под конец черта вспыхнет и отбросит толпу: тогда уходи. Стражам и Владыке черта не помеха' },
  comb:   { run: true, text: 'Гребень встал лесом! Враги в нём вязнут, выстрелы застревают. Собери землянику, она лечит, а потом деревья рухнут на толпу' },
  divo:   { run: true, text: 'Враг прилип к диво-гусю! Веди их за собой: кто тронет вереницу, тоже прилипнет. Потом обеги кругом и догони последнего, гусь встряхнётся, и все разлетятся' },
  scamp:  { run: true, text: 'Прошмыгни между двумя врагами, и они стукнутся лбами! Пять пар, и толпа встанет ручейком: пробеги под руками до самого конца' },
  leshy:  { run: true, text: 'Враги рядом, и Леший растёт! Не бойся толпы: иди прямо по ней, каждый шаг бьёт оземь. В полный рост он крикнет «Ау!», и враги забродят кругами' },
  crock:  { run: true, text: 'Корчага готова! Остановись, когда враги рядом, и она накроет тебя: никто не достанет. Пусть стучат, трещин станет больше. Пойдёшь, и она лопнет, а черепки полетят туда, куда идёшь' },
  kolob:  { run: true, text: 'Колобок: пробеги мимо врага, не дав себя укусить, и над тобой загорится его мордочка. Соберёшь шесть, покатишься сквозь толпу. Стик поворачивает на ходу, а отпустишь, он сам найдёт, где гуще' },
  pave:   { run: true, text: 'Китоврас: беги прямо, и перед ним ляжет дорога, враги с неё уйдут. Добеги по ней до золотой подковы, не сворачивая: удар копыта побежит назад по всей дороге' },
  bayun:  { run: true, text: 'Кот учёный: беги направо, и он запоёт на врагов впереди. Беги налево, и сказка усыпит всех рядом. Песня и сказка подряд раскрутят златую цепь' },
  goat:   { run: true, text: 'Рога опущены! Беги прямо на врага: он полетит вперёд и собьёт толпу. Три раза подряд без раны, и Коза затопочет' },
  rod:   { run: true, text: 'Клюёт! Беги прочь от поплавка, стрелка покажет куда: враг вылетит, как рыба, и шлёпнется впереди тебя, в самую толпу', desk: 'Клюёт! Беги прочь от поплавка, стрелка покажет куда: враг вылетит, как рыба, и шлёпнется впереди тебя' },
  sea:   { run: true, text: 'Море волнуется раз! Волна бежит туда, куда бежишь ты, и сгребает врагов. Будет три волны, а потом промокшие замрут: беги и толкай их!', desk: 'Море волнуется раз! Волна бежит туда, куда бежишь ты, и сгребает врагов. Будет три волны, а потом промокшие замрут: беги и толкай их!' },
  uzda:  { run: true, text: 'Ты верхом на враге! Скачи прямо, и он разгонится и потопчет всех впереди. Развернёшь круто — лягнёт задними ногами туда, куда скакал. Раны достаются ему, а не тебе. Рывок — спрыгнуть, и он помчится дальше один' },
  zhmur: { run: true, text: 'Жмурки! Враг с платком на глазах водит, а ты хлопаешь в ладоши, и он идёт на звук. Остальные сбежались подразнить его и не кусаются. Обходи толпу кругом, чтобы он прошёл сквозь неё. Не дай поймать себя: игра кончится' },
  apple: { run: true, text: 'Враги впали в детство! Малыши не кусаются, и оружие их не трогает. Ты водишь: догони и осаль, и малыш уйдёт домой, а тебе прибавится здоровья. Осалишь всех, помолодеешь сам' },
  pyatak: { run: true, text: 'Пятак откупил тебя от раны! Враги сбежались его отнимать. Срази того, кто держит монету над головой, и она вернётся со сдачей' },
  mitten: { run: true, text: 'Враги лезут в рукавичку греться! Набьётся битком, подбеги и надень: вытряхнешь всех на толпу, а тёплая рукавица отведёт несколько ударов. Опоздаешь, и она лопнет по швам' },
  clew:   { run: true, text: 'Клубок показал дорогу! Беги по красной нити: пока ты на ней, враги и выстрелы тебя не заденут. Добеги до клубка, и он покатится назад по погоне' },
  clack:  { run: true, text: 'Игрушка взведена! Резко развернись, и мужик с медведем ударят по всем вокруг. Чем длиннее разбег, тем сильнее' },
  domino: { run: true, text: 'Каменное домино: беги, и плиты встанут за тобой. Замкни круг у первой плиты, и весь ряд рухнет внутрь, на толпу' },
  paper: { run: true, text: 'Лист складывается сам, и фигура зависит от тебя: беги прямо, выйдет самолётик, постой, вертушка, поверни, журавлик. Три значка под листом: собери все, и следующий лист будет огромным' },
  pan: { run: true, text: 'Блин в воздухе! Добеги до золотого кружка раньше, чем кольцо сожмётся: поймаешь, и блин шлёпнется в самую гущу, а кого накрыл, побредёт вслепую. Каждый пойманный подряд шире и горячее. Упустишь — упадёт комом, как и самый первый' },
  oxo: { run: true, text: 'Партия началась! Шагни в клетку, и там встанет крестик, раскалённый: он жжёт всех, кто на него наступит. Собери три в ряд, золотая клетка подскажет куда, и черта перечеркнёт толпу насквозь. Соперник ходит после тебя, а его свежий нолик держит врагов на месте' },
  resheto: { run: true, text: 'Решето накрыло толпу! Дёргай стик из стороны в сторону: от каждого рывка решето встряхнётся, слабые провалятся, а новые враги попадут внутрь. Рывки отмечены огоньками на ободе' },
  skalka: { run: true, text: 'Враги раскатаны в лепёшку! Скалка идёт назад по стрелкам и наматывает всех на пути. Встань так, чтобы стрелки шли через толпу: рулет прокатится под тобой и дальше' },
  uhvat: { run: true, text: 'Враг на ухвате! Он закроет от выстрелов. Беги прямо на толпу: набери полный ухват, и все полетят туда, где враги гуще всего' },
  bow: { run: true, text: 'Тугой лук: беги прямо, и тетива натянется. Блеснула золотом, сворачивай: стрела полетит назад и прошьёт всю погоню, а тебя сорвёт вперёд' },
  gorodki: { run: true, text: 'Герой ставит городки! Успей отбежать за белую черту: оттуда рюхи бьют в полтора раза сильнее и летят дальше' },
  kubar:  { run: true, text: 'Кубарь теряет ход! Подбеги к нему, и кнут подстегнёт его снова. Чем дольше он не падает, тем сильнее бьёт' },
  league: { run: true, text: 'Сапоги-скороходы! Держи, куда скакать: шаг в толпу бьёт её, и каждый следующий сильнее. Попадёшь семь раз подряд, и седьмой шаг выйдет семимильным. Шаг мимо сбивает счёт' },
  sneeze: { run: true, text: 'Перо щекочет нос, сейчас чихнёшь! Повернись к врагам: их сдует, а тебя отбросит прочь. Кто попал под чих, начихает на соседей, и так по всей толпе. Начихали десятеро, и ты здоровее' },
  inside: { run: true, text: 'Рубаха наизнанку: быть битому! Не убегай, лезь в толпу: пока видны швы, тумаки тебя лечат, а кто дотронулся, тот сам вывернется и побьёт своих. Набери хотя бы пять тумаков, не то рубаха сама тебя отхлещет' },
  daisy: { run: true, text: 'Ромашка гадает! Беги, и лепестки облетают, каждый со своим словом. Замри на миг, и слово сбудется: поцелует, значит вылечит, к чёрту пошлёт, значит самых крепких врагов утащат под землю. Чем меньше осталось лепестков, тем сильнее' },
  slumber: { run: true, text: 'Спи спокойно, во сне тебя никто не тронет. Веди себя по небу над врагами: за тобой останется звёздная дорожка. Проснёшься, и по ней пройдёт великан из твоего сна. Рывок разбудит раньше' },
  eagle: { run: true, text: 'Монета на счастье! Она переворачивается: подбеги и подними той стороной, какая нужна. Орёл бьёт элиту и стражей, решка запирает толпу в клетку. Третий раз подряд та же сторона, и сила двойная' },
  guest: { run: true, text: 'Упала вилка — жди гостя! Тень прибора бежит впереди тебя, враги сбегаются под неё поглазеть и не кусают. Набралась толпа — остановись! Вилка накалывает, ложка оглушает, нож режет вдоль. После третьего придёт гость' },
  rooster: { run: true, text: 'Петух поёт, встаёт заря! Беги на свет: враги столпятся у его края, но не войдут. Дождись там третьего крика, и свет хлынет на всех, а больнее всего на тех, кто стоял у самой черты' },
  crane: { run: true, text: 'Летят журавли! Встань в золотой круг, в тень вожака, и крикни: «Колесом дорога!» Журавли закружат вокруг тебя, а потом клин расчистит путь туда, куда ты бежишь' },
  depart: { run: true, text: 'Узелок собран! Отпусти стик, и герой присядет на дорожку, а с ним сядет и вся толпа. Высиди до третьей точки и беги прочь не сворачивая: вёрсты дают силу. Повернёшь назад, и всё пропадёт', desk: 'Узелок собран! Замри, и герой присядет на дорожку, а с ним сядет и вся толпа. Высиди до третьей точки и беги прочь не сворачивая: вёрсты дают силу. Повернёшь назад, и всё пропадёт' },
  turnip: { run: true, text: 'Выросла репка большая-пребольшая! Враги тянут её вереницей и не кусаются. Когда их станет шестеро, подбеги к последнему и берись за него: репка вылетит, вереница повалится, а сама она рухнет на толпу. Наберёшь десятерых, и в ней найдётся сундук' },
  kasha: { run: true, text: 'Горшочек, вари! Каша растекается, и пешие враги в ней вязнут. Чем дольше варится, тем крепче, но ждать до конца нельзя: убежит. Вернись, тронь горшочек, и каша втянется обратно со всеми, кто в ней стоит, а потом выплеснется. Поспевшая каша прибавит сил' },
  suma: { run: true, text: 'Двое из сумы! Один молодец бежит впереди тебя, другой позади, и перекидывают врага друг другу сквозь толпу. Поворачивай: линия между ними повернётся за тобой. Чем больше передач, тем больше «мячей»' },
  swatter: { run: true, text: 'Мухобойка с неба! Куда муха сядет, туда и шлёпнет. Идёшь: муха садится на врагов впереди. Стоишь: садится на тебя, и толпа сбегается. Отскочи в последний миг, удар будет вдвое злее' },
  emelya: { run: true, text: 'Емелина печь! Сама едет, куда скажешь, только поворачивает не сразу. Дави толпу: каждый враг ей вместо полена, и печь раскаляется. А щука исполняет желания: вёдра, топор и сани тоже пойдут сами' },
  koschei: { run: true, text: 'Кощеев ларец! Заяц скачет по головам, и смерть каждого, кого он задел, теперь на конце иглы. Гони его через толпу, потом поймай. Из зайца вылетит утка, из утки выпадет яйцо: лови его и сломай иглу' },
  knights: { run: true, text: 'Тридцать три богатыря! Беги, и они идут стеной впереди. Остановись, и они сомкнут щиты вокруг тебя. Чем больше их уцелеет, тем сильнее волна, которой они уйдут' },
  milk: { run: true, text: 'Молочная река, кисельные берега! Беги, и она разольётся за тобой. Враги вязнут в киселе, а молоко уносит их назад и выплёскивает там, где лежала крынка. Встань в реку сам: молоко лечит' },
  saucer: { run: true, text: 'Катись, яблочко, по блюдечку! Беги, и блюдечко накренится: яблоко покатится вперёд. Повернёшь или встанешь, и оно полетит назад, прямо в погоню. Чем быстрее катится, тем больнее бьёт. Собьёт 24 врагов, нальётся соком и лучше вылечит' },
  cloth: { run: true, text: 'Скатерть-самобранка стелется за тобой: беги там, где враги её увидят. Они усядутся есть и забудут о тебе, а потом скатерть скатает гостей в узел и вытряхнет. Раненый герой может съесть блюдо сам, пока место свободно' },
  fern: { run: true, text: 'Цвет папоротника: беги и не оглядывайся. Кого оставишь за спиной, того оплетёт папоротник и обожжёт огненный цветок. Оглянешься, и цвет погаснет, а добежишь до конца, и откроется клад' },
  salute: { run: true, text: 'Потешные огни! Беги вокруг толпы: за тобой встанут семь ракет, а потом шнур догорит сам. Враги сбегутся поглазеть, и на них посыплются искры. Соберёшь двенадцать зрителей, и прилетит Жар-птица' },
  sword: { run: true, text: 'Меч-кладенец рубит туда, куда ты идёшь, а каждый третий раз кругом. Срубленные враги удлиняют клинок, чужие выстрелы он рассекает. Под конец меч улетит по светлой полосе перед тобой' },
  seine: { run: true, text: 'Невод тянется за тобой: обойди толпу, чтобы сеть прошла сквозь неё. Удары по пойманным копятся в сети, а потом она лопается, и всё достаётся каждому, кто в ней и рядом' },
  mortar: { run: true, text: 'Летучая ступа: никто не достанет, метла сметает кристаллы, но оружие бьёт втрое реже. Собери толпу под собой: в зелёном круге ступа рухнет и оглушит всех' },
  mirage: { run: true, text: 'Морок: пока двойник стоит, враги рядом идут к нему, а не к тебе. Лопнув, он их замедлит' },
  bog:    { run: true, text: 'В трясине ты вязнешь, а болотным тварям хоть бы что. Обходи её' },
  shot:   { run: true, text: 'Этот враг бьёт издали: огонёк у него в руке значит, что сейчас бросок. Выстрел летит туда, где ты стоишь, так что шагни в сторону, и он пролетит мимо' },
  tick: { run: true, text: 'На тебе клещ! Он пьёт здоровье и тянет к земле. Рывок стряхивает всех клещей разом', desk: 'На тебе клещ! Он пьёт здоровье и тянет к земле. Рывок (пробел) стряхивает всех клещей разом' },
  starfall: { run: true, text: 'Падает звезда! Беги по белой стрелке: осколок сразу даёт новый уровень, но через 30 секунд гаснет' },
  captive: { run: true, text: 'У края экрана ждёт пленный стрелок. Постой рядом, пока не перережешь верёвки, и он пойдёт с тобой и будет стрелять во врагов' },
  trader: { run: true, text: 'За краем экрана ждёт торговец. Подойди к нему: зелье, свиток и другое за золото этого забега' },
  alarm:  { run: true, text: 'Набат: враги бегут быстрее, зато опыта с них вдвое. Самое время собирать кристаллы' },
  herd:   { run: true, text: 'Сумеречное стадо: уйди с полосы, где клубится пыль. Кто останется на ней, попадёт под копыта' },
  tide:   { run: true, text: 'Прилив: трясина разливается, и из неё встают утопленники. Держись суши, пока вода не спадёт' },
  blizzard: { run: true, text: 'Метель: по ветру бежишь быстрее, против ветра медленнее. Кристаллы сносит ветром' },
  avalanche: { run: true, text: 'Лавина! Встань прямо под скалой, в светлую полосу: снег обойдёт скалу и тебя. Рывок тоже проносит сквозь снег' },
  beaver: { run: true, text: 'Бобр-запрудник шлёпает хвостом, и там, куда ты бежишь, проступают тени брёвен: через миг встанет запруда. Сверни, пока не встала, или перескочи её рывком. Брёвна держат и врагов' },
  kikimora: { run: true, text: 'Кикимора швыряет ком тины туда, куда ты идёшь: где темнеет метка, туда он и упадёт. Сверни в сторону, а из лужи выходи: в ней вязнешь, как в трясине' },
  heron: { run: true, text: 'Цапля ждёт в луже у тебя на пути. Втянула шею — сейчас ударит клювом по прямой туда, куда ты идёшь: сверни или встань, а лучше держи между вами другого врага, он примет удар на себя' },
  strider: { run: true, text: 'Водомерка мчится по прямой, а у края экрана разворачивается на тебя. Проскочив мимо, она брызжет назад: шагни вбок с её линии, не стой у неё за спиной' },
  angler: { run: true, text: 'Болотный удильщик закидывает крючок по красной линии. Зацепит — подтянет к себе. Рывок срывает с крючка' },
  trapper: { run: true, text: 'Снежные ловчие ходят парой и держат ледяную верёвку. Не стой между ними: верёвка ранит и путает ноги. Перескочи её рывком или убей одного, и верёвка упадёт' },
  shewolf: { run: true, text: 'Седая волчица завыла: сейчас стая бросится разом туда, куда ты идёшь. Как только красный круг замер, сверни в просвет, и волки столкнутся лбами' },
  leopard: { run: true, text: 'Снежный барс подкрадывается со спины. Зарычал — значит, припал к земле, и следы когтей показывают, куда прыгнет: шагни вбок с этой линии или проскочи её рывком' },
  frostwitch: { run: true, text: 'Ледяная ворожея закручивает на посохе снежный вихрь. Попадёт — обморозит руки, и несколько секунд всё оружие будет бить реже. Сверни с пути вихря или проскочи его рывком' },
  shieldman: { run: true, text: 'Ледяной щитоносец закрывается щитом: выстрелы ему в лицо разбиваются. Шесть ударов, и щит рассыпется. Бей сбоку или тем, что бьёт вокруг тебя' },
  yeti:   { run: true, text: 'Снежный йети катит ком по красной дорожке. Отойди с неё в сторону, а лучше заведи ком в толпу: он давит и врагов' },
  hedgehog: { run: true, text: 'Колючий ёж свернулся в клубок: сейчас выстрелит иглами во все стороны. Отойди от него подальше' },
  rootling: { run: true, text: 'Корнехват пускает корни под тебя: где пробились ростки, там схватит. Сойди с круга, а попался — вырвись рывком' },
  squirrel: { run: true, text: 'Белка швыряет шишку: где сжимается круг, туда она упадёт и отскочит дальше. Уходи вбок, а не назад' },
  mummy: { run: true, text: 'Мумия поймала тебя бинтом за ногу. Беги от неё: бинт натянется, она закрутится волчком по толпе и размотается до подштанников. Не стой на месте, спеленает!' },
  genie: { run: true, text: 'Джинн хлопает ладонями: шагни вверх или вниз, пока они не сошлись. А добежишь до его лампы и потрёшь её, он исполнит три твоих желания' },
  noon: { run: true, text: 'Полудница просит рассказать про лён. Обеги приметы одну за другой, пока солнышко не обошло её круг: каждая держит врагов вокруг себя. Доскажешь, и она скосит толпу; не успеешь, и серп пойдёт на тебя' },
  volkodlak: { run: true, text: 'Волкодлак воткнул нож в пень и стал волком. Пока нож там, он встаёт снова. Добеги до пня и наступи: нож сам полетит в волка и посечёт всех, кто на пути и рядом с ним' },
  elk: { run: true, text: 'Сохатый разозлился: его задело твоё оружие. Сейчас он трижды бросится по прямой и раскидает всех на пути. Поставь между вами врагов, а в последний миг уйди вбок' },
  closing: { run: true, text: 'Тесный круг: сумрак сжимается кольцом вокруг места, где ты начал. За кольцом жжёт. Когда покажется новое кольцо, успей зайти внутрь' },
  seasoned: { run: true, text: 'Матёрые: враг, что прожил двадцать секунд, крепнет. Красные шевроны над головой: чем их больше, тем он крепче, быстрее и больнее бьёт, зато и опыта с него больше. Не води толпу за собой подолгу: бей её' },
  restless: { run: true, text: 'Неупокоенные: почти каждый третий павший враг встаёт из земли бледной тенью. Тень быстрее прежнего, кристалла не оставляет, а второй раз не встанет.' },
  snares: { run: true, text: 'Забытые капканы: по полю разбросаны старые ржавые капканы. Наступишь, и капкан схватит за ногу на полторы секунды; рывок вырвет сразу. Враги тоже наступают на капканы: те ранят их, но не держат.' },
  moon: { run: true, text: 'Кровавая луна восходит раз в минуту с небольшим: пока она в небе, враги бегут быстрее и бьют вдвое больнее, а кристаллы падают крупнее. Держись и собирай' },
  heels: { run: true, text: 'Твоя тень идёт по твоим следам и ранит при встрече. Не стой на месте дольше трёх секунд и не возвращайся той же тропой: обходи её сбоку или проскочи рывком' },
  pouch: { run: true, text: 'Тяжёлая сума тянет к земле: чем полнее полоска опыта, тем медленнее ты идёшь. Новый уровень опустошает суму, так что не тяни с ним: собирай кристаллы, пока враги не догнали' },
  stare:  { run: true, text: 'Око сумрака открывается и ищет тебя. Пока веки расходятся, уйди от толпы, а когда оно посмотрит, замри: кто движется, того оно бьёт. Не найдёт тебя, и взгляд обожжёт врагов вокруг' },
  belt:   { run: true, text: 'Дырявый пояс: ремешок лопнул, и оружие торчит из земли позади. Пока лежит, не бьёт, зато враги сбегаются на него поглазеть. Вернись к нему, и герой размахнётся: зевак раскидает, а отдохнувшее оружие будет бить чаще' },
  grief:  { run: true, text: 'Горе привязалось и лезет к тебе по верёвке. Пробеги маленький круг, и оно раскрутится вокруг тебя, сметая врагов. Чем ближе подпустишь, тем сильнее закружит, но не дай сесть на шею' },
  pnk:    { run: true, text: 'Пеньков меньше, чем желающих! Пока играет шарманка, ходи между ними, но не касайся: пенёк лягается. Музыка фальшивит и обрывается? Скорее садись на свободный! Кому не хватило, тот лишний' },
  wrm:    { run: true, text: 'Жар-камень спрятан под землёй! Иди и слушай: «теплее» — верно, «холоднее» — поверни. Твои следы помнят, где было жарко. В мороз ты еле идёшь, а у самого камня под ногами горит земля. Не успеешь, замёрзнешь!' },
  knt:    { run: true, text: 'Канат через лужу! Беги прочь от неё, пока ватага переводит дух. Услышишь «и-и-и», шагни к луже: дёрнут впустую и сядут, вот тогда тяни изо всех сил' },
  cuf:    { run: true, text: 'Цу-е-фа! Зелёных оружие почти не берёт, зато об тебя они ломаются: беги прямо на них. От красных держись подальше. Наберёшь полный счёт, и щелбан достанется толпе, не успеешь, тебе' },
  hedge:  { run: true, text: 'Живая изгородь! Вокруг вырос лабиринт. Доберись до любого выхода с фонарями: изгородь захлопнется, и шипы достанутся врагам внутри. Не успеешь, достанутся тебе. Элита и стражи ломятся напролом' },
  vault:  { run: true, text: 'Чехарда! Враги скачут друг через друга прямо на тебя, и спины у них крепкие. Подпусти их поближе, а как стрелки покраснеют, поверни вбок: проскочат мимо и повалятся в кучу, тут и бей' },
  spud:   { run: true, text: 'Горячая картошка! Она вот-вот лопнет: коснись врага и отдай. Он побежит её вернуть, а враги станут перебрасывать её друг другу всё ближе к тебе. Отбегай, и пусть лопнет у них' },
  chasm:  { run: true, text: 'Земля тонка: где ты пробежал, там она проваливается. Не возвращайся по своему следу, а понадобится, перемахни пропасть рывком. Враги падают туда за тобой, но вылезают злыми' },
  apart:  { run: true, text: 'Душа нараспашку: она вылетела из груди и ходит, как отражение в зеркале. Пойдёшь влево, она вправо. Собери ею три искры и подойди к черте, там вы сольётесь. Без искр удары слабее, а кто укусит душу, ранит и тебя' },
  odd:    { run: true, text: 'Поле в клетку: солнце, луна, солнце, луна. Кости над тобой решают, что загорится: чёт, и вспыхнут солнца, нечет, и вспыхнут луны, а дубль зажжёт и те и другие, по очереди. Успей перешагнуть на соседнюю клетку. Врагов огонь тоже не щадит, но с горящими пятками они бегут быстрее' },
  giant:  { run: true, text: 'Ты идёшь по спине спящего великана, и он ворочается! Под тобой проседает лощина, и стрелки показывают, куда всё покатится. Отойди с неё вбок, а то собьют с ног: враги скатятся кубарем и лягут кучей рядом, а встанут злыми' },
  shy:    { run: true, text: 'Кристаллы отрастили ножки и бегут от тебя! Ты быстрее: догони, пока они не выдохлись, или гони их туда, где нет врагов' },
  scars:  { run: true, text: 'Каждая рана оставляет шрам: тёмный хвост полоски здоровья не лечится ничем. Новый уровень сводит все шрамы разом, так что набирай опыт и не подставляйся' },
  hunger: { run: true, text: 'Голодный край: жёлтая полоска под здоровьем тает сама. Побеждай врагов, чтобы её пополнить, элита и стражи кормят сытнее. Пустая полоска отнимает здоровье' },
  ice: { run: true, text: 'Гололёд: героя несёт по льду. Отпускай стик заранее, а рывок кончается долгим заносом', desk: 'Гололёд: героя несёт по льду. Отпускай клавиши заранее, а рывок кончается долгим заносом' },
  salamander: { run: true, text: 'Огненная саламандра бежит вокруг тебя, а позади неё горит след. Не наступай на огоньки: они скоро погаснут' },
  brooder: { run: true, text: 'Пепельная наседка кладёт жаркие яйца. Разбей яйцо, пока не треснуло, иначе из него выкатятся три уголька' },
  bellows: { run: true, text: 'Горнодув качает мехи: на пепле видно, где пройдёт огненная струя. Выйди из веера или отойди дальше струи, а рывок проносит сквозь огонь' },
  fireman: { run: true, text: 'Костяной пожарный размотал шланг и бьёт водой. Наступи на шланг и стой: вода встанет, а шланг раздуется. Сойдёшь, и пожарного понесёт по толпе!' },
  stove: { run: true, text: 'Печь-погорелица открыла дверцу и тянет к себе всё, что перед ней. Держись подальше и води её за собой, чтобы между вами была толпа: она наглотается врагов и раздаст караваи, а перекормишь, лопнет' },
  firemoth: { run: true, text: 'Огнёвки летят на огонь и загораются. Горящая мчится к тебе и вспыхивает: сбей её издали, лучше в толпе, тогда огонь достанется врагам, а не тебе' },
  bloater: { run: true, text: 'Жаробрюх раздувается и лопается огнём: выйди из красного круга. Убитый раньше, он взорвётся среди врагов, а тебя не тронет' },
  worm:   { run: true, text: 'Пепельный червь вынырнет там, где загорелись трещины. Отойди, а потом бей, пока он наверху' },
  crawler: { run: true, text: 'Жильный многоног: где кольцо отрублено, отрастает новая голова. Руби его с головы, а разрубишь посередине, и ползут двое' },
  bannerman: { run: true, text: 'Павший знаменосец ускоряет врагов у своего знамени. Он держится позади толпы: срази его первым, и толпа снова пойдёт медленно' },
  arbalist: { run: true, text: 'Самострельщик целится: красная линия показывает, куда полетит болт. Когда она замрёт, шагни в сторону. Болт пробивает и врагов на линии' },
  ermine: { run: true, text: 'Горностай вырезает под тобой льдину. Замкнёт кольцо, и она перевернётся со всеми, кто на ней. Подожди, пока наберётся толпа, и сойди за прорезь в последний миг' },
  cray: { run: true, text: 'Рак влез на горку и сейчас свистнет: всю толпу между вами сдует прямо на тебя. Свистнет он трижды. Взбеги на горку, столкни его, и свистулька станет твоей' },
  lacer: { run: true, text: 'Кружевница накинула нитки на врагов: вздёрнет их и бросит в красные круги. Когда круги замрут, сверни. А пробежишь прямо сквозь нитку, и она лопнет, а враг рухнет. Порви три, и кружевница запутается' },
  castle: { run: true, text: 'Каменная тура ходит прямо, как в шахматах. Она прицелилась: шагни вбок с клеток, и она проедет мимо, давя врагов. Пока она стоит накренившись, удары по ней больнее' },
  convict: { run: true, text: 'Каторжник раскручивает ядро: красный круг показывает, где оно пролетит. Отойди за круг или прижмись к нему вплотную, а потом бей, пока он шатается' },
  sentry: { run: true, text: 'Дозорный светит фонарём перед собой. Не стой в свете, иначе он затрубит и встанет гарнизон. Успеешь сразить его, пока трубит, и никто не придёт' },
  necro:  { run: true, text: 'Костяной жрец поднимает мёртвых. Прорвись к нему, и все поднятые им рассыплются' },
  meteor: { run: true, text: 'Огненный дождь: уходи из тёмных кругов, туда упадут камни. Врагам от них тоже достаётся' },
  rift:   { run: true, text: 'Земля трескается! Сойди с трещины, сейчас в ней поднимется лава. Враги, что полезут через разлом, сгорят' },
  organ:  { run: true, text: 'Хрустальный орган! Ноты бегут от труб вниз по светлым струнам. Встань на струну и поймай ноту: она ударит волной по толпе. Чем дольше без промаха, тем сильнее волна и тем медленнее враги' },
  shaft:  { run: true, text: 'Старая штольня! Ступи в одну из двух ям: под землёй тебя не достать, а выскочишь из другой, далеко от толпы. Камни на выходе раскидают тех, кто рядом' },
  vein: { run: true, text: 'Самоцветная жила! Бей её оружием или встань вплотную и копай: каждый удар выбивает кристалл опыта, последний — её сердце. Через полминуты она уйдёт под землю' },
  hotspring: { run: true, text: 'Горячий источник! Пробеги через него: вода быстро лечит, пока не остынет, и отогревает замёрзшие руки. Враги в воде вязнут, а ледяные твари тают' },
  geyser: { run: true, text: 'Гейзеры! Встань на бурлящий гейзер, и пар подбросит тебя высоко над толпой. Врагов на нём он ошпарит и раскидает' },
  face:   { run: true, text: 'Поющий лик проснулся: сейчас его песня пойдёт по кругу, он отмечен на песке. Уйди за круг или туда, где песня уже прошла. Молчащий лик можно разбить' },
  vulture: { run: true, text: 'Гриф пикирует! Полоса на песке показывает, где он пролетит. Сойди с неё. В небе его не достать, а пока он пикирует, оружие его бьёт' },
  blower: { run: true, text: 'Ветродуй надувает щёки: светлый клин на песке показывает, куда он дунет. Уйди из клина вбок, иначе порыв отнесёт тебя прочь' },
  guardthrow: { run: true, text: 'Страж вырывает из земли глыбу: если держаться от него подальше, он швырнёт её в тебя. Где темнеет круг его цвета, туда она и упадёт: не стой на месте' },
  carpet: { run: true, text: 'Шальной ковёр поднял врагов и несёт их тебе наперерез! Где на песке лёг красный узор, там они и сойдут: сверни. Или сбей ковёр, пока он в воздухе' },
  rug: { run: true, text: 'Ковёр сбит и лежит смирно. Встань на него, и он унесёт тебя над толпой, а стиком ты будешь править' },
  lensman: { run: true, text: 'Солнцелов поднял линзу: по песку за тобой ползёт пятно солнца. Не стой в нём, оно медленнее тебя. Заведи его в толпу: враги в нём горят' },
  scorpion: { run: true, text: 'Барханный скорпион бьёт на упреждение: круг загорается там, куда ты идёшь. Сверни, пока не упало жало' },
  gemeater: { run: true, text: 'Рудоед глотает кристаллы опыта с земли и растёт. Убей его, и он вернёт всё проглоченное с лихвой' },
  sapper: { run: true, text: 'Гоблин-подрывник поставил заряд: обойди его. Подойдёшь близко, фитиль вспыхнет и через миг рванёт. Взрыв бьёт и врагов, а в облаке газа поджигает его' },
  scarecrow: { run: true, text: 'Пугало движется, только пока оно у тебя за спиной: тогда у него горят глаза и оно скачет быстрее тебя. Повернись к нему или беги вбок, и оно замрёт' },
  harvester: { run: true, text: 'Жница подняла серп — на земле легла петля, по которой он полетит и вернётся к ней в руку. Не стой на петле и не перебегай её, пока серп летит: внутри петли или в стороне от неё безопасно. Заведи врагов на петлю — серп порежет и их.' },
  mole: { run: true, text: 'Слепыш услышал твои шаги и бежит на звук: он быстрее тебя. Замри на миг, и он потеряет тебя: встанет послушать, а потом начнёт рыскать вокруг. Крадучись, едва наклонив стик, ты слышен только вблизи, а рывок слышно в полтора раза дальше' },
  lode: { run: true, text: 'Железняк загудел: сейчас к нему по красным полосам полетит железо. Сойди с полосы, а толпу оставь на ней. Упавшее железо можно подобрать, тогда гудеть ему будет не над чем' },
  mime: { run: true, text: 'Передразница повторяет твои шаги по ту сторону светлой черты. Беги вдоль черты, и она прорежет собой толпу, а потом разлетится сама. На черту не наступай, разве что рывком: рывок разобьёт её без вреда для тебя' },
  ringer: { run: true, text: 'Кварцевый звонарь поднял камертон: от него бегут светлые дорожки. Встань на дорожку, и звенящее кольцо пройдёт мимо, в просвет. Или проскочи кольцо рывком' },
  cavein: { run: true, text: 'Обвал: свод трескается. Беги из тёмного круга, пока не рухнули камни. Врагов под ними задавит, а завал придётся обходить' },
  gas:    { run: true, text: 'Гремучий газ: ударь врага в жёлтом облаке, и оно вспыхнет, а через миг рванёт. Заманивай толпу в облако, но сам из него выйди' },
  watch:  { run: true, text: 'Сторожевой костёр! Мертвецы идут его затоптать. Продержи его 20 секунд: он вспыхнет, обожжёт всех вокруг и оставит сундук. У огня и ты согреешься' },
  murk:   { run: true, text: 'Болотный морок: в тумане враги видят тебя только вблизи. Потерявшие бредут туда, где ты был, так что не стой на месте' },
  wisps:  { run: true, text: 'Болотный огонёк! Догони его: он даст золото и перелетит дальше. Шестой подожжёт весь путь, по которому ты шёл, и врагов на нём' },
  fairy:  { run: true, text: 'Вырос ведьмин круг! Постой в нём четыре секунды, можно урывками: грибы загорятся, круг отбросит врагов, подлечит тебя и оставит сундук' },
  charm:   { run: true, text: 'Удары скользят по элите с зелёной руной? Позади тебя встал камень-оберег, к ней от него тянется светлая нить. Коснись камня, и заговор спадёт. Оружие тоже разобьёт его, но за четыре удара' },
  shackle: { run: true, text: 'Элита раскручивает цепь: красная линия тянется к тебе. Отбеги или проскочи рывком. Прикованный, ты тащишь её за собой, а рывок рвёт цепь' },
  hurler:  { run: true, text: 'Элита подняла врага над головой? Красный круг на земле идёт за тобой и замрёт, когда она бросит: тогда сверни. Упавший бьёт и своих' },
  burr:    { run: true, text: 'Элита в репьях ощетинилась? Сейчас швырнёт веер репьёв: уйди вбок или проскочи рывком. Каждый прилипший репей делает любую рану сильнее. Отпадут сами или все разом, когда она падёт' },
  tabor:   { run: true, text: 'Элита бьёт в бубен. Кольцо сжимается к ней, и толпа вокруг замирает: бей её сейчас. С ударом все разом прыгнут к тебе: отбегай' },
  swap:    { run: true, text: 'Элита протянула к тебе две нити? Сейчас вы поменяетесь местами, и ты окажешься в её толпе. Рывок рвёт нити и оглушает её. А если окружили тебя самого, постой: пусть в толпе останется она' },
  toy:     { run: true, text: 'У элиты в спине медный ключ, и удары по ней звенят! Беги вокруг неё, пока дуга на земле не дойдёт до красной метки: пружина лопнет, и она волчком полетит по своей же толпе' },
  door:    { run: true, text: 'Тук-тук-тук! Элита стучит, и впереди тебя открывается красная дверь: через неё к тебе выскочит толпа. Подбеги и коснись двери: обе захлопнутся и оглушат всех, кто столпился рядом' },
  photo: { run: true, text: 'Элита-светописец! «Сейчас вылетит птичка!» Рамка бежит за тобой и щёлкает: сразу сверни и выйди из неё до вспышки, и застынут все, кто остался на снимке. А заманишь рамку на саму элиту, она снимет себя!' },
  gossip: { run: true, text: 'Элита-сплетница! По верёвочке с банками она передаёт приказ: «Хватай его!» Пробеги сквозь верёвочку перед бегущим словом, и его переврут: вместо тебя все побегут ругаться с ней. Не успеешь, бросятся разом!' },
  weep: { run: true, text: 'Элита-несмеяна! Плачет в три ручья, и на лужах слёз все поскальзываются. Веди толпу через лужи и катись по ним сам: шлёпнется достаточно народу, и она захохочет до упаду. Не рассмешишь, жди рёва!' },
  brush: { run: true, text: 'Элита-рисовальщица! Кисть рисует вокруг тебя человечков, и когда краска высохнет, они оживут. Беги прямо по рисункам, пока сырые: размажешь всех трёх, и она сама станет картинкой. Бегай по ней, стирай!' },
  rope: { run: true, text: 'Элита со скакалкой! Пробегай поперёк верёвки, пока она вверху: трижды проскочишь, и верёвка спеленает элиту и хлестнет по толпе' },
  stilt: { run: true, text: 'Элита на ходулях! Пока одна ходуля в воздухе, беги на ту, что стоит: выбьешь её, и элита рухнет прямо на толпу' },
  thimble: { run: true, text: 'Элита спряталась под напёрсток! Следи, где он, пока они меняются местами, а потом подбеги и коснись его. Под чужим сидит кулак на пружине' },
  mantle:  { run: true, text: 'Элита раскатала мантию, как ковровую дорожку, и по ней к тебе бежит вся свита! Наступи на неё: все попадают, а мантия достанется тебе' },
  balloon: { run: true, text: 'Элита надулась, как мяч! Беги прямо на неё: улетит туда, куда бежишь ты, сквозь свою же толпу, и лопнет. Не успеешь, сдуется и заносится по тебе' },
  lapta:   { run: true, text: 'Элита с лаптой подаёт тебе мяч! Встань в золотой круг к той секунде, когда мяч упадёт, и отобьёшь его сквозь её же толпу. Отобьёшь дважды подряд, и она промахнётся' },
  matry:   { run: true, text: 'Элита-матрёшка! Упадёт одна, из неё выпрыгнет другая, поменьше и позлее. Наступи на пустые половинки, пока в них не залез кто-нибудь из толпы: они разлетятся щепками по врагам' },
  leech:   { run: true, text: 'Элита-пиявка пьёт твой опыт, пока ты в её малиновом круге: полоска до нового уровня тает. Выйди из круга или срази её: всё выпитое высыплется кристаллами, да ещё с лихвой' },
  rewind:  { run: true, text: 'За этой элитой бледной тенью идёт её отголосок: где она была две с половиной секунды назад. Раз в несколько секунд она шагает назад в отголосок и снимает с себя все раны с тех пор. Добивай её одним натиском или пробеги сквозь отголосок: он рассыплется' },
  gyre:    { run: true, text: 'Вокруг элиты кружат камни? Они ловят стрелы и топоры, а кто попадёт под них, получит удар. Бей тем, что задевает всех вокруг: камни раскалываются за два удара, но через несколько секунд отрастают.' },
  thunder: { run: true, text: 'Сухая гроза: молния подожжёт траву там, где темнеет пятно. Огонь бежит во все стороны. Не стой в пламени: уходи на чёрную золу, она уже не горит. Враги в огне горят тоже' },
  funnel: { run: true, text: 'Пески поют: рядом откроется воронка. Она тянет к середине и глотает врагов, а в самой середине жжёт и тебя. Держись края' },
  sail:   { run: true, text: 'Песчаная ладья! Встань на неё: 12 секунд она мчит тебя по дюнам и таранит врагов. Рули джойстиком, остановить её нельзя' },
  caravan: { run: true, text: 'Призрачный караван! Пройди сквозь верблюда, и с него упадёт тюк с добычей. Тебя призраки пропускают, а толпу нет: перейди караван, и враги застрянут за ним' },
  helm:   { run: true, text: 'Латник рассыпался, но огонёк в шлеме ещё тлеет: скоро латы сползутся, и он встанет. Пни шлем с разбега: латник уже не поднимется, а шлем полетит в толпу' },
  mill:   { run: true, text: 'Жернов! Врежься в него с разбега, и он покатится, давя мертвецов на пути. Рывком толкнёшь сильнее, так что целься в толпу' },
  banks:  { run: true, text: 'Сугроб погасил выстрел! Встань в сугроб или за него, и сгустки шаманов и чары ворожей увязнут в снегу' },
  thinice: { run: true, text: 'Тонкий лёд проломился под тяжёлым врагом! Веди троллей, йети и щитоносцев по ледяным пятнам: кто тяжёл, провалится и застрянет в воде. Сам по открытой воде бредёшь медленно.' },
  carrion: { run: true, text: 'Грифы слетелись к падали! Убитый тролль, вепрь или скорпион лежит на песке, и гриф после первого броска садится клевать его, забыв о тебе. На земле его бьёт оружие.' },
  toadsnap: { run: true, text: 'Жаба поймала языком колдовской сгусток! Жабы ловят огоньки шамана: держи их между собой и колдуном' },
  goose: { run: true, text: 'Гуси погнались за тобой! От них не беги: повернись и шагни прямо на них, и они с гоготом бросятся туда, куда ты идёшь, сшибая врагов на пути' },
  locust: { run: true, text: 'Саранча сбилась в кучу и темнеет: сейчас снимется и пролетит сквозь тебя. Прореди её, пока не взлетела, или сойди с полосы вбок' },
  rookpeck: { run: true, text: 'Грач клюнул огонёк в руке шамана, и заклятье рвануло! Грачи кидаются на огоньки: води стаю мимо колдунов.' },
  misfire: { run: true, text: 'Осечка! Удар сбил колдуну заклятье, и оно рвануло у него в руках. Бей шаманов, бесов и ворожей, пока у них в руке горит огонёк: взрыв заденет и соседей.' },
  longshade: { run: true, text: 'Солнце садится, твоя тень легла далеко по ржи. Кто из пеших врагов на неё ступит, прирастёт к земле, пока стоит на ней. Веди тенью по толпе' },
  deadwood: { run: true, text: 'Сухостой! Ударь по мёртвому дереву трижды, и оно рухнет туда, где врагов гуще, придавив всех под стволом. Поваленный ствол ещё долго преграждает врагам путь, а ты через него перешагнёшь.' },
  sphinx: { run: true, text: 'Каменный сфинкс загадывает загадки о врагах, которых ты уже встречал. Вопрос на полоске сверху, ответы на трёх плитах: встань на нужную и подожди. Угадал, и этот род рассыплется песком, а толпа окаменеет. Ошибся, берегись лапы' },
  swans: { run: true, text: 'Царевна-лягушка! Подбери стрелу и отнеси ей. В пляске она слушается твоих ног: бежишь влево, из рукава разольётся озеро, вправо, полетят лебеди. По воде лебеди бьют вдвое сильнее, а ещё сбивают выстрелы' },
  sundew: { run: true, text: 'Росянка! Она хватает того, кто к ней ближе всех, врага или тебя. Держись дальше, чем враги: съест двенадцать и расцветёт, вылечит тебя и отдаст вдвое больше кристаллов' },
  hut: { run: true, text: 'Избушка на курьих ножках! Она всё время отворачивает дверь, а поворачиваясь, пинает врагов. Обеги её вплотную и встань перед дверью: избушка сядет и угостит пирожками. Чем больше врагов она распинала, тем больше пирожков' },
  barkhan: { run: true, text: 'Бархан! Замани толпу в его ложбину и пробеги по гребню: песок под ногами сползёт и засыплет врагов. Засыпь шестерых и обрушь весь гребень: под песком откроется сундук' },
  karavay: { run: true, text: 'Каравай! Подойди к нему, и враги встанут вокруг тебя хороводом. Слушай песню: «вышины» — беги, «нижины» — замри, «ширины» — беги к ним, «ужины» — к хлебу. А в конце коснись любого' },
  swing: { run: true, text: 'Качели! Встань на доску и отклоняйся туда, куда летишь: размах вырастет, и доска собьёт всех на пути. Раскачался до самого верха, и получится «солнышко». Рывок: спрыгнуть' },
  trolley: { run: true, text: 'Вагонетки! Замани толпу на светящуюся ветку и успей сойти с рельсов. Рычаг у стрелки переводит состав на другой путь: просто коснись его' },
  joust: { run: true, text: 'Призрачный турнир! Садись на коня у синего флага и скачи навстречу рыцарю вдоль своей стороны барьера. Стоишь на месте, и копьё достанется тебе. Два удара, и рыцарь выбит из седла, а конь ещё десять секунд твой' },
  carousel: { run: true, text: 'Карусель на льду! Упрись в жердь у самого столба и бегай по кругу: сани на другом конце сметут толпу. Чем ближе к столбу, тем быстрее. После шести кругов сани сорвутся и сметут всех вокруг' },
  snowman: { run: true, text: 'Снежный ком! Иди прямо на него и кати перед собой: он растёт и гасит выстрелы. Оставь его в покое, и он встанет снеговиком. Чем больше ком, тем сильнее снеговик' },
  drake: { run: true, text: 'Драконье яйцо! Подбери его и постой у лавы или горящей земли: там оно греется впятеро быстрее. Пока несёшь его, огонь на земле жжёт тебя вдвое слабее' },
  anvnail: { run: true, text: 'Молот вбил тебя в пепел, как гвоздь! Держи стик: туда и выскочишь, через головы врагов. Рывок выдернет раньше' },
  anvil: { run: true, text: 'Небесная кузня! Молот бьёт по твоей тени. Встань у наковальни, а когда тень замрёт, отбеги. Четыре удара, пока железо горячо, и сундук твой' },
  samovar: { run: true, text: 'Самовар косарей! Пробеги по пяти шишкам вокруг: каждая сама летит в трубу. Закипит и восемь секунд будет хлестать врагов паром и сбивать их выстрелы, а потом подойди и выпей чаю' },
  seesaw: { run: true, text: 'Доска через бревно! Враги сбегаются посидеть на нижнем конце и тебя не трогают. Когда их наберётся побольше, прыгни на верхний: все полетят в небо и свалятся на головы остальным' },
  rick: { run: true, text: 'Скирда! Враги вязнут в сене. Ударь по ней пару раз, и она вспыхнет: огонь перекинется на всех вокруг, а горящие пучки полетят в тех, кто подальше' },
  plough: { run: true, text: 'Призрачная соха! Возьмись за неё: 12 секунд она пашет за тобой борозду. Обойди толпу и пересеки борозду: кольцо вспыхнет и сожжёт всех внутри' },
  pendulum: { run: true, text: 'Маятник! Секира качается поперёк твоего пути. Перебегай черту, когда она у края, или проскочи рывком, а толпа за тобой пусть лезет под лезвие' },
  gate:   { run: true, text: 'Ворота заставы! Пробеги в них, и следом из земли бросится мёртвый караул со щитами: оружие его почти не берёт. Стой за воротами, и решётка рухнет прямо на погоню. Стена держит пешую толпу и чужие стрелы, а твоё оружие бьёт поверх неё' },
  altar:  { run: true, text: 'Постой на алтаре и дай обет: победи сколько велено, пока не вышло время, и получишь сундук' },
  choice: { panel: true, text: 'Слотов 4 под оружие и 4 под предметы. Подпись внизу карточки подскажет, как оружие переродится. Не нравятся карточки? Переброс сдаст новые, Изгнание уберёт одну до конца забега' },
  chest:  { panel: true, text: 'Эволюция: оружие на максимуме + предмет из подписи. Тогда сундук предложит перерождение' },
  shrine: { panel: true, text: 'Золото остаётся с тобой. Потрать его в Святилище или на нового героя' },
};
const TIP_LOWHP = 0.35;  // share of max HP that triggers the low-health tip

// Achievements: each pays its gold once (ids kept in sr_meta.ach). Done when the run value
// `stat` (see runStats in core.js) reaches `goal`; checked during the run and when it ends.
// Поручения дня: three goals a day, one of each tier (0 easy, 1 middling, 2 hard), each to be reached in a single run.
// `by` is the run value it is measured in (questValue in core.js); goals are [goal, tier, text].
// Two more kinds come from what the player has: 5 minutes on a map other than the forest, or with a hero other than the Wanderer.
const QUESTS = {
  kills:    { icon: 'iSkull', by: 'kills', goals: [[1500, 0, 'Победи 1\u00a0500 врагов за забег'], [3000, 1, 'Победи 3\u00a0000 врагов за забег'], [5000, 2, 'Победи 5\u00a0000 врагов за забег']] },
  survive:  { icon: 'iTome', by: 't', goals: [[300, 0, 'Продержись 5 минут'], [480, 1, 'Продержись 8 минут'], [600, 2, 'Продержись 10 минут']] },
  level:    { icon: 'iBook', by: 'level', goals: [[20, 0, 'Дойди до 20 уровня'], [30, 1, 'Дойди до 30 уровня'], [40, 2, 'Дойди до 40 уровня']] },
  guardian: { icon: 'iMight', by: 'bossKills', goals: [[1, 0, 'Победи стража'], [2, 1, 'Победи двух стражей за забег'], [3, 2, 'Победи трёх стражей за забег']] },
  evolve:   { icon: 'iEclipse', by: 'evolutions', goals: [[1, 1, 'Создай эволюцию оружия'], [2, 2, 'Создай две эволюции за забег']] },
  skeleton: { icon: 'iSkull', by: 'beast', type: 'skeleton', goals: [[200, 0, 'Победи 200 скелетов за забег'], [400, 1, 'Победи 400 скелетов за забег']] },
  wraith:   { icon: 'iSkull', by: 'beast', type: 'wraith', goals: [[200, 0, 'Победи 200 духов за забег'], [400, 1, 'Победи 400 духов за забег']] },
  troll:    { icon: 'iSkull', by: 'beast', type: 'troll', goals: [[40, 1, 'Победи 40 троллей за забег'], [100, 2, 'Победи 100 троллей за забег']] },
  gold:     { icon: 'iCoin', by: 'gold', goals: [[100, 0, 'Собери 100 золота за забег'], [200, 1, 'Собери 200 золота за забег'], [400, 2, 'Собери 400 золота за забег']] },
  clean:    { icon: 'iArmor', by: 'clean', goals: [[90, 1, 'Полторы минуты без единой раны'], [150, 2, 'Две с половиной минуты без единой раны']] },
  trader:   { icon: 'iDice', by: 'traderBuys', goals: [[1, 0, 'Купи что-нибудь у торговца']] },
  vow:      { icon: 'iSeal', by: 'vows', goals: [[1, 1, 'Исполни обет алтаря']] },
  shard:    { icon: 'starshard', by: 'shards', goals: [[1, 0, 'Подбери звёздный осколок'], [2, 1, 'Подбери два звёздных осколка за забег']] },
  lantern:  { icon: 'lantern', by: 'props', goals: [[5, 0, 'Разбей 5 фонарей за забег'], [10, 1, 'Разбей 10 фонарей за забег'], [15, 2, 'Разбей 15 фонарей за забег']] },
  dodge:    { icon: 'hex', by: 'dodges', goals: [[5, 0, 'Уйди от 5 выстрелов за забег'], [20, 1, 'Уйди от 20 выстрелов за забег']] },
  gifts:    { icon: 'chestOpen', by: 'eliteKinds', goals: [[2, 0, 'Победи элиту с двумя разными дарами за забег'], [3, 1, 'Победи элиту с тремя разными дарами за забег'], [4, 2, 'Победи элиту с четырьмя разными дарами за забег']] },
  map:      { icon: 'iDaily', by: 'map', goals: [] },
  hero:     { icon: 'iLaurel', by: 'hero', goals: [] },
};

// `maps` / `chal`: the goal can be had only on these maps / in this trial (the pinned goal says so and marks them in «В бой»)
const ACHIEVEMENTS = {
  survive5:  { name: 'Пять минут',       text: 'Продержись 5 минут',                     stat: 't',          goal: 300,  gold: 40 },
  boss:      { name: 'Страж пал',        text: 'Победи стража',                          stat: 'bossKills',  goal: 1,    gold: 40 },
  evolve:    { name: 'Перерождение',     text: 'Эволюционируй оружие',                   stat: 'evolutions', goal: 1,    gold: 50 },
  rich:      { name: 'Тугой кошель',     text: 'Собери 100 золота за забег',             stat: 'gold',       goal: 100,  gold: 50 },
  nohit:     { name: 'Неуловимый',       text: 'Первые 3 минуты без единой раны',        stat: 'cleanT',     goal: 180,  gold: 60 },
  kills1000: { name: 'Тысяча',           text: 'Победи 1000 врагов за забег',            stat: 'kills',      goal: 1000, gold: 60 },
  level30:   { name: 'Закалённый',       text: 'Достигни 30 уровня',                     stat: 'level',      goal: 30,   gold: 60 },
  survive10: { name: 'Полночь',          text: 'Продержись 10 минут',                    stat: 't',          goal: 600,  gold: 80 },
  night20:   { name: 'Неспящий',         text: 'В Вечной ночи продержись до 20:00',      stat: 'night',      goal: 1200, gold: 150 },
  evolve2:   { name: 'Две легенды',      text: 'Две эволюции за один забег',             stat: 'evolutions', goal: 2,    gold: 120 },
  armory4:   { name: 'Оружейник',        text: 'Открой в Оружейной 4 эволюции',          stat: 'evoKinds',   goal: 4,    gold: 200 },
  kills5000: { name: 'Жнец',             text: 'Победи 5000 врагов за забег',            stat: 'kills',      goal: 5000, gold: 120 },
  win:       { name: 'Рассвет',          text: 'Победи Владыку сумерек',                 stat: 'won',        goal: 1,    gold: 150 },
  winPass:   { name: 'Хозяин перевала',  text: 'Победи Владыку на Снежном перевале',     stat: 'wonPass',    goal: 1,    gold: 200, maps: ['pass'] },
  winAsh:    { name: 'Хозяин пустоши',   text: 'Победи Владыку на Пепельной пустоши',    stat: 'wonAsh',     goal: 1,    gold: 250, maps: ['ash'] },
  winMarsh:  { name: 'Хозяин топи',      text: 'Победи Владыку в Туманной топи',         stat: 'wonMarsh',   goal: 1,    gold: 300, maps: ['marsh'] },
  allHeroes: { name: 'Мастер на все руки', text: 'Победи Владыку каждым героем',          stat: 'heroesWon',  goal: Object.keys(HEROES).length, gold: 400 },
  trader:    { name: 'Щедрый гость',     text: 'Купи у торговца 3 товара за один забег',  stat: 'traderBuys', goal: 3,    gold: 100 },
  winRuins:  { name: 'Хозяин заставы',   text: 'Победи Владыку на Павшей заставе',       stat: 'wonRuins',   goal: 1,    gold: 350, maps: ['ruins'] },
  winMines:  { name: 'Хозяин копей',     text: 'Победи Владыку в Хрустальных копях',     stat: 'wonMines',   goal: 1,    gold: 400, maps: ['mines'] },
  winDunes:  { name: 'Хозяин песков',    text: 'Победи Владыку в Поющих песках',          stat: 'wonDunes',   goal: 1,    gold: 450, maps: ['dunes'] },
  winField:  { name: 'Хозяин нивы',      text: 'Победи Владыку на Закатной ниве',         stat: 'wonField',   goal: 1,    gold: 480, maps: ['field'] },
  daily3:    { name: 'Завсегдатай',      text: 'Сыграй вызов дня три дня подряд',        stat: 'streak',     goal: 3,    gold: 100 },
  trial:     { name: 'Испытанный',       text: 'Победи Владыку с двумя испытаниями',     stat: 'wonTrials',  goal: 2,    gold: 250 },
  wonDark:   { name: 'Свет во тьме',     text: 'Победи Владыку в испытании «Безлунье»',  stat: 'wonDark',    goal: 1,    gold: 200, chal: 'dark' },
  wonLone:   { name: 'Одним клинком',    text: 'Победи Владыку в испытании «Аскет»',     stat: 'wonLone',    goal: 1,    gold: 250, chal: 'lone' },
  wonPowder: { name: 'Сапёр',            text: 'Победи Владыку в испытании «Пороховая ночь»', stat: 'wonPowder', goal: 1, gold: 200, chal: 'powder' },
  wonMelt:   { name: 'Ни крошки',        text: 'Победи Владыку в испытании «Тающие кристаллы»', stat: 'wonMelt', goal: 1, gold: 250, chal: 'melt' },
  wonIce:    { name: 'Конькобежец',      text: 'Победи Владыку в испытании «Гололёд»', stat: 'wonIce', goal: 1, gold: 200, chal: 'ice' },
  wonHeels:  { name: 'Быстрее тени',     text: 'Победи Владыку в испытании «Тень по пятам»', stat: 'wonHeels', goal: 1, gold: 200, chal: 'heels' },
  wonHunger: { name: 'Пир победителя',   text: 'Победи Владыку в испытании «Голодный край»', stat: 'wonHunger', goal: 1, gold: 200, chal: 'hunger' },
  wonFate:   { name: 'Баловень судьбы',  text: 'Победи Владыку в испытании «Жребий»', stat: 'wonFate', goal: 1, gold: 200, chal: 'fate' },
  wonClosing: { name: 'Хозяин круга',    text: 'Победи Владыку в испытании «Тесный круг»', stat: 'wonClosing', goal: 1, gold: 200, chal: 'closing' },
  wonMoon:   { name: 'Под кровавой луной', text: 'Победи Владыку в испытании «Кровавая луна»', stat: 'wonMoon', goal: 1, gold: 200, chal: 'moon' },
  wonSeasoned: { name: 'Гроза матёрых', text: 'Победи Владыку в испытании «Матёрые»', stat: 'wonSeasoned', goal: 1, gold: 200, chal: 'seasoned' },
  wonRestless: { name: 'Упокоитель', text: 'Победи Владыку в испытании «Неупокоенные»', stat: 'wonRestless', goal: 1, gold: 200, chal: 'restless' },
  wonSnares: { name: 'Лёгкая поступь', text: 'Победи Владыку в испытании «Забытые капканы»', stat: 'wonSnares', goal: 1, gold: 200, chal: 'snares' },
  wonPouch:  { name: 'Крепкая спина',  text: 'Победи Владыку в испытании «Тяжёлая сума»', stat: 'wonPouch', goal: 1, gold: 200, chal: 'pouch' },
  wonShy:    { name: 'Догонялки',     text: 'Победи Владыку в испытании «Пугливые кристаллы»', stat: 'wonShy', goal: 1, gold: 200 },
  wonStare:  { name: 'Морская фигура', text: 'Победи Владыку в испытании «Око сумрака»', stat: 'wonStare', goal: 1, gold: 200, chal: 'stare' },
  wonBelt:   { name: 'Затяни пояс', text: 'Победи Владыку в испытании «Дырявый пояс»', stat: 'wonBelt', goal: 1, gold: 200, chal: 'belt' },
  wonGiant:  { name: 'Колыбельная', text: 'Победи Владыку в испытании «Спящий великан»', stat: 'wonGiant', goal: 1, gold: 200, chal: 'giant' },
  wonOdd:    { name: 'Сорвать банк', text: 'Победи Владыку в испытании «Чёт и нечет»', stat: 'wonOdd', goal: 1, gold: 200, chal: 'odd' },
  wonGrief:  { name: 'Горе не беда', text: 'Победи Владыку в испытании «Горе верёвочкой»', stat: 'wonGrief', goal: 1, gold: 200, chal: 'grief' },
  wonPnk:    { name: 'Мягкое место', text: 'Победи Владыку в испытании «Займи пенёк»', stat: 'wonPnk', goal: 1, gold: 200, chal: 'pnk' },
  wonWrm:    { name: 'Тёплое местечко', text: 'Победи Владыку в испытании «Холодно — горячо»', stat: 'wonWrm', goal: 1, gold: 200, chal: 'wrm' },
  wonKnt:    { name: 'Эй, ухнем!', text: 'Победи Владыку в испытании «Кто кого перетянет»', stat: 'wonKnt', goal: 1, gold: 200, chal: 'knt' },
  wonCuf:    { name: 'Лёгкая рука', text: 'Победи Владыку в испытании «Цу-е-фа»', stat: 'wonCuf', goal: 1, gold: 200, chal: 'cuf' },
  wonHedge:  { name: 'Без путеводной нити', text: 'Победи Владыку в испытании «Живая изгородь»', stat: 'wonHedge', goal: 1, gold: 200, chal: 'hedge' },
  wonVault:  { name: 'Прыг да мимо', text: 'Победи Владыку в испытании «Чехарда»', stat: 'wonVault', goal: 1, gold: 200, chal: 'vault' },
  wonSpud:   { name: 'Руки не обжёг', text: 'Победи Владыку в испытании «Горячая картошка»', stat: 'wonSpud', goal: 1, gold: 200, chal: 'spud' },
  wonChasm:  { name: 'Назад пути нет', text: 'Победи Владыку в испытании «Пропасть за спиной»', stat: 'wonChasm', goal: 1, gold: 200, chal: 'chasm' },
  wonApart:  { name: 'Душа на месте', text: 'Победи Владыку в испытании «Душа нараспашку»', stat: 'wonApart', goal: 1, gold: 200, chal: 'apart' },
  wonScars:  { name: 'Меченый',       text: 'Победи Владыку в испытании «Шрамы»', stat: 'wonScars', goal: 1, gold: 200, chal: 'scars' },
  magpie3:   { name: 'Ловец сорок',      text: 'Догони трёх сорок-воровок',              stat: 'magpies',    goal: 3,    gold: 120 },
  elites4:   { name: 'Гроза элиты',      text: 'Победи элиту с четырьмя разными дарами за один забег', stat: 'eliteKinds', goal: 4, gold: 150 },
  vows3:     { name: 'Верный слову',     text: 'Исполни три обета алтаря за один забег',  stat: 'vows',       goal: 3,    gold: 150 },
  trample:   { name: 'Под копытами',     text: 'Пусть сумеречное стадо растопчет 120 врагов за один набег', stat: 'herdBest', goal: 120, gold: 120, maps: ['forest'] },
  quietHour: { name: 'Тихий час', text: 'Усыпи одной зевотой 20 врагов', stat: 'yawnBest', goal: 20, gold: 120 },
  sevenLeague: { name: 'Семь вёрст не крюк', text: 'Сделай 10 шагов подряд по врагам в Сапогах-скороходах', stat: 'leagueBest', goal: 10, gold: 120 },
  bigPull: { name: 'Тянут-потянут', text: 'Вытяни репку, когда за неё держатся 8 врагов', stat: 'turBest', goal: 8, gold: 120 },
  truSneeze: { name: 'Будь здоров!', text: 'Чихни так, чтобы следом чихнули 80 врагов', stat: 'snzBest', goal: 80, gold: 120 },
  onPeel: { name: 'Рогатый кулак', text: 'Набери полный ухват 100 раз за один забег', stat: 'uhvFull', goal: 100, gold: 120 },
  groupPic: { name: 'Групповой портрет', text: 'Пусть на один снимок элиты-светописца попадут 15 врагов', stat: 'phoBest', goal: 15, gold: 120 },
  rodRow:  { name: 'Клёвое место', text: 'Вытяни удочкой 50 рыб подряд без единого срыва', stat: 'rodBest', goal: 50, gold: 120 },
  seaGame: { name: 'Отомри!', text: 'Толкни 10 морских фигур за одно море', stat: 'seaBest', goal: 10, gold: 120 },
  rider:   { name: 'Лихой наездник', text: 'Потопчи и отлягай 50 врагов за одну скачку', stat: 'uzdBest', goal: 50, gold: 120 },
  buffWon: { name: 'Кот, кот, на чём стоишь?', text: 'Выиграй в жмурки 12 раз за один забег: водящий ловит восьмерых и больше', stat: 'zhmWon', goal: 12, gold: 120 },
  allTagged: { name: 'Чур, я вожу!', text: 'Осаль всех малышей от одного молодильного яблока 5 раз за один забег', stat: 'molAll', goal: 5, gold: 120 },
  fromBlank: { name: 'С чистого листа', text: 'Чистый лист: собери самолётик, вертушку и журавлика 25 раз за один забег', stat: 'papSets', goal: 25, gold: 130 },
  butFirst: { name: 'Кроме первого', text: 'Поймай 20 блинов подряд за один забег; первый, что комом, не в счёт', stat: 'panBest', goal: 20, gold: 130 },
  shutOut: { name: 'Всухую', text: 'Выиграй 20 партий в крестики-нолики подряд за один забег', stat: 'oxoBest', goal: 20, gold: 120 },
  fineGrind: { name: 'Мелкий помол', text: 'Просей решето дочиста, хотя бы с пятью врагами, 120 раз за один забег', stat: 'rshClean', goal: 120, gold: 120 },
  rolledUp: { name: 'Раскатал губу', text: 'Намотай толстый рулет, от восьми врагов, 50 раз за один забег', stat: 'sklFull', goal: 50, gold: 120 },
  cuffed: { name: 'Битый небитого везёт', text: 'Рубаха наизнанку: получи 20 тумаков за один раз', stat: 'rubBest', goal: 20, gold: 120 },
  allWords: { name: 'Вся правда', text: 'Любит, не любит: замри на каждом из шести слов за один забег', stat: 'dsyKinds', goal: 6, gold: 120 },
  growing: { name: 'Растёт не по дням', text: 'Летал во сне: растопчи 50 врагов за один сон', stat: 'slmBest', goal: 50, gold: 120 },
  goldCage: { name: 'Золотая клетка', text: 'Орёл или решка: запри в одной клетке 40 врагов', stat: 'eglBest', goal: 40, gold: 120 },
  guestSwept: { name: 'Крошки со стола', text: 'Пусть гость смахнёт за один раз 45 врагов', stat: 'gstBest', goal: 45, gold: 120 },
  thirdCock: { name: 'До третьих петухов', text: 'Застань одной зарёй 150 врагов', stat: 'dwnBest', goal: 150, gold: 120 },
  wheelRoad: { name: 'Колесом дорога', text: 'Ударь врагов 100 раз крыльями одного журавлиного клина', stat: 'crnBest', goal: 100, gold: 120 },
  potStop: { name: 'Горшочек, не вари!', text: 'Втяни в один горшочек каши 20 врагов', stat: 'kasBest', goal: 20, gold: 120 },
  sumaPlay: { name: 'Сыгранная пара', text: 'Двое из сумы: сбей 50 врагов за один раз', stat: 'dvoBest', goal: 50, gold: 120 },
  oneBlow: { name: 'Одним махом', text: 'Мухобойка: расплющи одним ударом 12 врагов', stat: 'muhBest', goal: 12, gold: 120 },
  pikeWill: { name: 'По щучьему веленью', text: 'Емелина печь: за одну поездку подомни 40 врагов', stat: 'emlBest', goal: 40, gold: 120 },
  needleEnd: { name: 'На конце иглы', text: 'Кощеев ларец: сломай иглу, на которой смерть сразу 20 врагов', stat: 'kosBest', goal: 20, gold: 120 },
  allAlike: { name: 'Все равны, как на подбор', text: 'Тридцать три богатыря: сбей 80 врагов одним отрядом', stat: 'btrBest', goal: 80, gold: 120 },
  milkRun: { name: 'Реки молочные', text: 'Унеси одной молочной рекой 30 врагов', stat: 'mlkBest', goal: 30, gold: 120 },
  appleRoll: { name: 'Катись, яблочко', text: 'Сбей одним яблоком на блюдечке 30 врагов', stat: 'sauBest', goal: 30, gold: 120 },
  bigFeast: { name: 'Пир на весь мир', text: 'Накорми досыта 20 врагов за одной скатертью-самобранкой', stat: 'clothBest', goal: 20, gold: 120 },
  noLook: { name: 'Без оглядки', text: 'Оплети 25 врагов одним цветком папоротника', stat: 'fernBest', goal: 25, gold: 120 },
  firebird: { name: 'Жар-птица', text: 'Собери 40 зрителей на одни потешные огни', stat: 'salBest', goal: 40, gold: 120 },
  bigSwing: { name: 'Богатырская сеча', text: 'Сруби 40 врагов одним мечом-кладенцом', stat: 'swordBest', goal: 40, gold: 120 },
  bigCatch: { name: 'Богатый улов', text: 'Удержи в неводе сразу 25 врагов', stat: 'seineBest', goal: 25, gold: 120 },
  mortarDrop: { name: 'Мягкой посадки',  text: 'Рухни в летучей ступе сразу на 25 врагов', stat: 'mortarBest', goal: 25, gold: 120 },
  helmBowl: { name: 'Кегли',            text: 'Сбей 10 врагов одним шлемом ржавого латника', stat: 'helmBest', goal: 10, gold: 120, maps: ['ruins'] },
  caveCrush: { name: 'Под завалом',      text: 'Пусть обвал задавит 20 врагов разом',     stat: 'caveBest',   goal: 20,   gold: 120, maps: ['mines'] },
  gasBlast:  { name: 'Гремучая смесь',   text: 'Пусть один взрыв газа унесёт 12 врагов',  stat: 'gasBest',    goal: 12,   gold: 120, maps: ['mines'] },
  organFull: { name: 'Абсолютный слух',  text: 'Доиграй за один забег три мелодии Хрустального органа, не упустив ни ноты', stat: 'organFull', goal: 3, gold: 150, maps: ['mines'] },
  veinHeart: { name: 'Старатель',        text: 'Выработай до сердца три самоцветные жилы за один забег', stat: 'veinDone', goal: 3, gold: 120, maps: ['mines'] },
  fairyRings: { name: 'Хоровод',       text: 'Разбуди три ведьминых круга за один забег', stat: 'fairies', goal: 3, gold: 150, maps: ['forest'] },
  wildfire:  { name: 'Лесной пал',       text: 'Пусть одна сухая гроза сожжёт 70 врагов', stat: 'thunderBest', goal: 70, gold: 120, maps: ['forest'] },
  watchHeld:  { name: 'Неугасимый',    text: 'Отстой сторожевой костёр три раза за один забег', stat: 'watchHeld', goal: 3, gold: 150, maps: ['ruins'] },
  murkGhost: { name: 'Призрак в тумане', text: 'Пусть в одном болотном мороке 250 врагов разом потеряют тебя из виду', stat: 'murkBest', goal: 250, gold: 120, maps: ['marsh'] },
  sunwheel:  { name: 'Выше сосен', text: 'Дважды за забег сделай на качелях «солнышко»', stat: 'kchSuns', goal: 2, gold: 150, maps: ['forest'] },
  singer:    { name: 'Душа хоровода', text: 'Дважды за забег спой «Каравай» без ошибки', stat: 'krvFull', goal: 2, gold: 150, maps: ['field'] },
  switchman: { name: 'Проблема вагонетки', text: 'Сбей одним составом вагонеток 15 врагов', stat: 'trlBest', goal: 15, gold: 150, maps: ['mines'] },
  noFear:    { name: 'Без страха и упрёка', text: 'Выиграй три призрачных турнира за один забег', stat: 'jstWon', goal: 3, gold: 150, maps: ['ruins'] },
  sledRide:  { name: 'С ветерком', text: 'Собей 80 врагов одной каруселью на льду', stat: 'krsBest', goal: 80, gold: 150, maps: ['pass'] },
  riddles:   { name: 'Хранитель ответов', text: 'Отгадай девять загадок каменного сфинкса за один забег', stat: 'sphRight', goal: 9, gold: 150, maps: ['dunes'] },
  swanBest:  { name: 'Лебединый танец', text: 'За один танец Царевны-лягушки собей лебедями 100 врагов', stat: 'swnBest', goal: 100, gold: 150, maps: ['marsh'] },
  dewBloom:  { name: 'Цветовод',        text: 'Четырежды накорми росянку досыта за один забег', stat: 'dewBlooms', goal: 4, gold: 150, maps: ['marsh'] },
  snowmen:   { name: 'Снежных дел мастер', text: 'Слепи трёх снеговиков в полный рост за один забег', stat: 'smanBig', goal: 3, gold: 150, maps: ['pass'] },
  drakes:    { name: 'Драконья нянька', text: 'Высиди трёх дракончиков за один забег', stat: 'drakeHatched', goal: 3, gold: 150, maps: ['ash'] },
  anvilKeys: { name: 'Куй железо',      text: 'Откуй в небесной кузне два ключа за один забег', stat: 'anvDone', goal: 2, gold: 150, maps: ['ash'] },
  gooseRun:  { name: 'Гусиный переполох', text: 'Спугни гусей так, чтобы за один раз они сшибли 15 врагов', stat: 'gooseBest', goal: 15, gold: 150, maps: ['field'] },
  samTea:    { name: 'Чаепитие',        text: 'Трижды выпей чаю из самовара косарей за один забег', stat: 'samTeas', goal: 3, gold: 150, maps: ['field'] },
  sawSky:    { name: 'Выше ржи',        text: 'Подбрось с доски восьмерых одним прыжком', stat: 'sawBest', goal: 8, gold: 150, maps: ['field'] },
  wispChains: { name: 'За огоньком',   text: 'Пройди за болотными огнями до конца три раза за один забег', stat: 'wispChains', goal: 3, gold: 150, maps: ['marsh'] },
  funnelFeast: { name: 'Пасть пустыни', text: 'Пусть воронка проглотит 50 врагов разом', stat: 'funnelBest', goal: 50,   gold: 150, maps: ['dunes'] },
  sailRam:    { name: 'Лихой кормчий', text: 'Протарань песчаной ладьёй 30 врагов за одну поездку', stat: 'sailBest', goal: 30, gold: 150, maps: ['dunes'] },
  rugRide:   { name: 'Чужой ковёр',      text: 'Трижды за забег прокатись на сбитом шальном ковре', stat: 'rugRides', goal: 3, gold: 150, maps: ['dunes'] },
  starfall:  { name: 'Звездопад',        text: 'Подбери три звёздных осколка за один забег', stat: 'shards', goal: 3, gold: 150 },
  rainDry:   { name: 'Сухим из огня',    text: 'Переживи огненный дождь без единого попадания', stat: 'rainsDry', goal: 1, gold: 120, maps: ['ash'] },
  // the other maps' own events: beat a crowd while the bell tolls, keep out of the swelling mire, catch the crystals in the wind
  alarmReap: { name: 'Под набат',        text: 'Победи 250 врагов за один набат',          stat: 'alarmBest',  goal: 250,  gold: 150, maps: ['ruins'] },
  tideDry:   { name: 'Сухие ноги',       text: 'Переживи за один забег три прилива и ни разу не ступи в трясину, пока прилив идёт', stat: 'tidesDry', goal: 3, gold: 150, maps: ['marsh'] },
  stoveFull: { name: 'Сыта по горло', text: 'Перекорми за один забег трёх Печей-погорелиц, чтобы лопнули', stat: 'stoveFull', goal: 3, gold: 150, maps: ['ash'] },
  lodeVain: { name: 'Сборщик металла', text: 'Подбери у Железняков всё железо: пусть за один забег трое прогудят впустую', stat: 'lodVain', goal: 3, gold: 150, maps: ['mines'] },
  mimeBall: { name: 'Белый танец', text: 'Води Передразниц сквозь толпу: пусть за один забег четыре разобьются о врагов', stat: 'mimeBroke', goal: 4, gold: 150, maps: ['mines'] },
  hosePilot: { name: 'Напор что надо', text: 'Сбей 15 врагов за один полёт Костяного пожарного на шланге', stat: 'hosBest', goal: 15, gold: 150, maps: ['ash'] },
  freeSkate: { name: 'Произвольная программа', text: 'Утопи 12 врагов одной льдиной Горностая-фигуриста', stat: 'ermBest', goal: 12, gold: 150, maps: ['pass'] },
  hillKing: { name: 'Царь горы', text: 'Столкни с горки Раков-свистунов: 25 за один забег', stat: 'rakShoved', goal: 25, gold: 150, maps: ['marsh'] },
  laceTorn: { name: 'Рваное кружево', text: 'Порви нитки Кружевниц: 30 за один забег', stat: 'lacCut', goal: 30, gold: 150, maps: ['ruins'] },
  castleMate: { name: 'Шах и мат', text: 'Подставь толпу под Каменную туру: пусть за один рывок она раздавит 8 врагов', stat: 'castleBest', goal: 8, gold: 150, maps: ['ruins'] },
  gateBite:  { name: 'Не прищеми хвост', text: 'Придави решёткой крепостных ворот 8 врагов разом', stat: 'gateBest', goal: 8, gold: 150, maps: ['ruins'] },
  flaxTales: { name: 'Сказ про лён', text: 'Доскажи Полуднице про лён пять раз за один забег', stat: 'flxDone', goal: 5, gold: 150, maps: ['field'] },
  firstAid: { name: 'Первая помощь', text: 'Размотай четырёх мумий за один забег', stat: 'mumBared', goal: 4, gold: 150, maps: ['dunes'] },
  genieRubs: { name: 'Слушаю и повинуюсь', text: 'Потри три лампы с джинном за один забег', stat: 'jinRubs', goal: 3, gold: 150, maps: ['dunes'] },
  knifeRow:  { name: 'Нож сквозь строй', text: 'Выдерни нож Волкодлака так, чтобы на лету он достал 8 врагов', stat: 'vlkBest', goal: 8, gold: 150, maps: ['forest'] },
  hutFace:   { name: 'Ко мне передом',   text: 'Уговори сесть пять избушек за один забег', stat: 'hutSat', goal: 5, gold: 150, maps: ['forest'] },
  duneSong:  { name: 'Голос песков',     text: 'Открой под барханами два сундука за один забег', stat: 'bkhRich', goal: 2, gold: 150, maps: ['dunes'] },
  avalDry:   { name: 'Под скалой',       text: 'Переживи за один забег три лавины и ни разу не попади под снег', stat: 'avalDry', goal: 3, gold: 150, maps: ['pass'] },
  windGems:  { name: 'По ветру',         text: 'Подбери 300 кристаллов опыта за одну метель', stat: 'windBest', goal: 300,  gold: 120, maps: ['pass'] },
  // the new foes' own lessons: shake the ticks off with a dash, step off a vulture's lane, keep out of the sentry's light
  shookTicks: { name: 'Отряхнулся',      text: 'Стряхни рывком 8 клещей за один забег',   stat: 'shook',      goal: 8,    gold: 100, maps: ['forest', 'field'] },
  untouched: { name: 'Песчаный вихрь',   text: 'В Поющих песках продержись 10 минут, и пусть ни один гриф тебя не заденет', stat: 'untouched', goal: 600, gold: 150, maps: ['dunes'] },
  // Колючий ёж: bites and quills alike (forest bot: 2 runs of 32 reach 10:00 without a hedgehog wound)
  unpricked: { name: 'Ежовые рукавицы',  text: 'В Сумеречном лесу продержись 10 минут, и пусть ни один колючий ёж тебя не ранит', stat: 'unpricked', goal: 600, gold: 120, maps: ['forest'] },
  quiet:     { name: 'Тише тени',        text: 'На Павшей заставе продержись 10 минут, не дав дозорному дотрубить', stat: 'quiet', goal: 600, gold: 120, maps: ['ruins'] },
  // chop a многоног from the head down (cut in two, it is not whole); let a singing head's song go by you
  headFirst: { name: 'С головы',         text: 'Изруби за один забег 30 жильных многоногов с головы до хвоста (разрубленные надвое не в счёт)', stat: 'chainsClean', goal: 30, gold: 120, maps: ['mines'] },
  offKey:    { name: 'Мимо нот',         text: 'Пусть 10 песен поющих ликов пройдут мимо тебя за один забег', stat: 'songsMissed', goal: 10, gold: 150, maps: ['dunes'] },
  // a shot that flies just past the hero (CONFIG.graze): goal from bots, 32 runs each on forest and mines: a bot that never
  // dodges makes ~20 a run and 150 in 3 of 64; one that steps aside ~40, 150 in 11 of 64 (late runs, the Lord's rings)
  windEars:  { name: 'Ветер в ушах',     text: 'Уйди от 150 выстрелов за один забег: пусть пролетят впритирку и мимо', stat: 'dodges', goal: 150, gold: 120 },
  // Ветряной оберег: shots it blew away in one run (forest bot: ~450 a run with it from the first second, ~420 when picked up)
  calm:      { name: 'Штиль',            text: 'Сдуй Ветряным оберегом 400 вражеских выстрелов за один забег', stat: 'blown', goal: 400, gold: 150 },
  bestiary:  { name: 'Знаток',           text: 'Открой всех врагов в бестиарии',         stat: 'beasts',     goal: Object.keys(ENEMIES).length, gold: 200 },
  // the bestiary's two other sections over all runs: each map's own event (one a map) and every elite gift
  witness:   { name: 'Очевидец',         text: 'Открой в бестиарии все события карт и все дары элиты', stat: 'witnessed', goal: MAP_EVENT_FLAGS.reduce((n, f) => n + Object.values(MAPS).filter(m => m[f]).length, 0) + Object.keys(CONFIG.elite.traits).length, gold: 200 },
};

// Challenges: optional run modifiers for experienced players. Each adds `gold` to the run's gold
// multiplier. They open after a win or a run of `CHALLENGE_UNLOCK` seconds.
const CHALLENGES = {
  horde:  { name: 'Орда',             text: 'Врагов в полтора раза больше',      gold: 0.3, mods: { spawnMul: 1.5 } },
  swift:  { name: 'Быстрые тени',     text: 'Враги на 20% быстрее',              gold: 0.5, mods: { enemySpeed: 1.2 } },
  glass:  { name: 'Стеклянная пушка', text: 'Здоровья вдвое меньше, урон +25%',  gold: 0.4, mods: { hpMul: 0.5, might: 0.25 } },
  famine: { name: 'Без зелий',        text: 'С врагов не падают зелья',          gold: 0.2, mods: { potions: 0 } },
  // `dark`: night from the first minute (only the light pools show the field); `weapons`: weapon slots at most,
  // `passives`: extra item slots. One weapon alone is harsh on a blind pick (bot: 12 wins of 96 even with +30%),
  // but a player who takes the evolution key early wins nearly as often as with four (57 vs 69, `mix --smart`)
  dark:   { name: 'Безлунье',         text: 'Ночь с первой минуты',              gold: 0.25, mods: { dark: 1 } },
  lone:   { name: 'Аскет',            text: 'Одно оружие, зато урон +30% и пятый предмет', gold: 0.35, mods: { weapons: 1, passives: 1, might: 0.3 } },
  // `powder`: that share of fallen foes leave a lit charge that goes off CONFIG.powder.fuse s later (not guardians)
  powder: { name: 'Пороховая ночь',   text: 'Каждый четвёртый враг взрывается после смерти', gold: 0.3, mods: { powder: 0.25 } },
  // `gemLife`: a crystal of experience left on the ground melts away after this many seconds (not one already flying
  // to the hero). A more frequent elite was tried first: its chests made the run easier (76–80 wins of 96 against 72)
  melt:   { name: 'Тающие кристаллы', text: 'Кристаллы тают через 10 секунд', gold: 0.4, mods: { gemLife: 10 } },
  // `grip`: the ground is ice; the hero's speed eases toward the stick at this rate a second (1 − e^(−grip·t)), so he
  // stops and turns with a slide, and a dash carries on as a skid; `gripGo`, the rate while he only speeds up along his
  // way (from a stand too), so a start is not sluggish. Foes keep their footing
  ice:    { name: 'Гололёд',          text: 'Лёд под ногами: героя заносит', gold: 0.3, mods: { grip: 2.5, gripGo: 6 } },
  // `heels`: the hero's shadow follows his path that many seconds behind and hurts him when they meet (CONFIG.heels)
  heels:  { name: 'Тень по пятам',    text: 'Тень идёт по твоим следам: не стой на месте', gold: 0.35, mods: { heels: 3 } },
  // `hunger`: fullness melts and only fallen foes feed it; empty, the hero starves (CONFIG.hunger)
  hunger: { name: 'Голодный край',    text: 'Сытость тает: корми героя победами', gold: 0.35, mods: { hunger: 1 } },
  // `fate`: no choosing on a level-up or a chest: a frame runs over the cards and stops on the one the run drew when
  // they were dealt (an evolution, if one is among them). Rerolls and banishes have nothing to work on. The blind bot
  // takes the first card anyway, so it plays the same either way: the trial is only as hard as a build left to chance
  fate:   { name: 'Жребий',           text: 'Карточку выбирает жребий, а не ты', gold: 0.3, mods: { fate: 1 } },
  // `closing`: the dusk closes in a ring round the spot where the run began, step by step; outside it burns (CONFIG.closing)
  closing: { name: 'Тесный круг',     text: 'Сумрак смыкается кольцом: за ним жжёт', gold: 0.3, mods: { closing: 1 } },
  // `moon`: a blood moon rises for a while every minute or so: the foes run faster and bite harder, the crystals are worth more (CONFIG.moon)
  moon:   { name: 'Кровавая луна',    text: 'Раз в минуту восходит луна: враги злее, опыта больше', gold: 0.3, mods: { moon: 1 } },
  // `seasoned`: a foe that lives on grows stronger, rank by rank (CONFIG.seasoned)
  seasoned: { name: 'Матёрые',        text: 'Кто из врагов долго жив, тот крепче и быстрее', gold: 0.3, mods: { seasoned: 1 } },
  // `restless`: some of the fallen climb out of the ground once more, as pale shades (CONFIG.restless)
  restless: { name: 'Неупокоенные', text: 'Каждый третий павший враг встаёт снова', gold: 0.3, mods: { restless: 1 } },
  // `snares`: old traps lie all over the field; they catch the hero and the foes alike (CONFIG.snares)
  snares: { name: 'Забытые капканы', text: 'Повсюду лежат старые капканы: смотри под ноги', gold: 0.3, mods: { snares: 1 } },
  // `pouch`: the crystals toward the next level weigh the hero down, up to CONFIG.pouch.slow of his pace at a full bar
  pouch:  { name: 'Тяжёлая сума',     text: 'Кристаллы тянут суму: ближе к уровню шаг тяжелее', gold: 0.3, mods: { pouch: 1 } },
  // `scars`: every wound takes CONFIG.scars.share of itself off the greatest health too, until the next level
  scars:  { name: 'Шрамы',            text: 'Раны оставляют шрамы: до нового уровня здоровья меньше', gold: 0.25, mods: { scars: 1 } },
  // `shy`: the crystals on the ground run from the hero (CONFIG.shy)
  shy:    { name: 'Пугливые кристаллы', text: 'Кристаллы отрастили ножки и убегают от тебя', gold: 0.25, mods: { shy: 1 } },
  // `stare`: now and then an eye opens on the ground round the hero; while it looks he must stand still (CONFIG.stare)
  stare:  { name: 'Око сумрака',      text: 'Открылось Око: замри, пока оно тебя ищет', gold: 0.3, mods: { stare: 1 } },
  // `belt`: now and then one of his weapons falls from the hero's belt and lies on the ground till he picks it up (CONFIG.belt)
  belt:   { name: 'Дырявый пояс',     text: 'Оружие выпадает из-за пояса: вернись и подбери', gold: 0.3, mods: { belt: 1 } },
  // `giant`: a giant sleeps under the field and stirs now and then: the ground leans and all roll down it (CONFIG.giant)
  giant:  { name: 'Спящий великан',   text: 'Великан ворочается, и враги катятся по лощине: уйди с дороги', gold: 0.2, mods: { giant: 1 } },
  // `odd`: the field is a chequered board; two dice tell which tiles burn next, the suns or the moons (CONFIG.odd)
  odd:    { name: 'Чёт и нечет',      text: 'Поле в клетку: кости решают, какие клетки сгорят', gold: 0.3, mods: { odd: 1 } },
  // `apart`: now and then his soul flies out and walks as his reflection in a line on the ground; he gathers its sparks with it (CONFIG.apart)
  apart:  { name: 'Душа нараспашку',  text: 'Душа ходит зеркально: собери ею искры и верни её', gold: 0.3, mods: { apart: 1 } },
  // `grief`: Горе is tied to him by a rope and hauls itself on to his neck, unless he runs a ring and whirls it off (CONFIG.grief)
  grief:  { name: 'Горе верёвочкой',  text: 'Горе лезет на шею по верёвке: беги кругом и раскрути его', gold: 0.25, mods: { grief: 1 } },
  // `chasm`: the crust is thin, and where he has run the ground falls in behind him (CONFIG.chasm)
  chasm:  { name: 'Пропасть за спиной', text: 'Земля проваливается за тобой: назад ни шагу', gold: 0.25, mods: { chasm: 1 } },
  // `spud`: a hot potato is thrown to the hero; it bursts in the hands of whoever has it (CONFIG.spud)
  spud:   { name: 'Горячая картошка', text: 'Отдай картошку врагу, пока не лопнула', gold: 0.35, mods: { spud: 1 } },
  // `pnk`: musical chairs with tree stumps, game after game (CONFIG.pnk)
  pnk:    { name: 'Займи пенёк', text: 'Музыка стихла, садись! Пеньков на всех не хватит', gold: 0.3, mods: { pnk: 1 } },
  // `wrm`: a hidden stone to be found by warmth, search after search (CONFIG.wrm)
  wrm:    { name: 'Холодно — горячо', text: 'Ищи жар-камень: холодно, теплее… горячо!', gold: 0.3, mods: { wrm: 1 } },
  // `knt`: tug of war with a gang of foes over a puddle, bout after bout (CONFIG.knt)
  knt:    { name: 'Кто кого перетянет', text: 'Канат через лужу: тяни в такт и перетяни ватагу', gold: 0.3, mods: { knt: 1 } },
  // `cuf`: stone, scissors, paper with the whole crowd, round after round (CONFIG.cuf)
  cuf:    { name: 'Цу-е-фа',          text: 'Камень, ножницы, бумага: ломай слабых, беги от сильных', gold: 0.3, mods: { cuf: 1 } },
  // `hedge`: a maze of hedges springs up round the hero over and over (CONFIG.hedge)
  hedge:  { name: 'Живая изгородь',   text: 'Вокруг вырастает лабиринт: выйди, пока он не сомкнулся', gold: 0.35, mods: { hedge: 1 } },
  // `vault`: foes play leapfrog: a row of them leaps straight at the hero (CONFIG.vault)
  vault:  { name: 'Чехарда',          text: 'Враги скачут чехардой: пропусти их мимо себя', gold: 0.35, mods: { vault: 1 } },
};
const CHALLENGE_UNLOCK = 600;
