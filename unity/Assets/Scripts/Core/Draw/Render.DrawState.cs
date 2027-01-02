// render.js draw(s, joy, focusY, dim), split: what its body declared at the top level and shares between its parts is
// kept here (static fields), the parts are Render.Draw1/DrawActor/Draw2/DrawFx/Draw3.cs. The virtual joystick is
// the front end's (Unity UI), not drawn here.
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    // what render.js lays on the actors it sorts with the foes: the hero, props and the things drawn among them
    public sealed partial class Foe
    {
        internal Foe charmS, veinS, gyreS, rickS, dwS;
        internal Drake eggS;   // Драконье яйцо
        internal Sman smanS;   // Снеговик
        internal bool uzdU;   // Уздечка: the mount under the hero
        internal Rug rugS;   // Шальной ковёр, tame
        internal Foe rugFlat;   // …and one spread on the ground
        internal bool apartS;   // «Душа нараспашку»: the soul
        internal bool griefS;   // «Горе верёвочкой»
        internal int oddF, oddJ, oddI; internal double oddUp;   // «Чёт и нечет»: a lane of fire: which kind + 1, the row of tiles, its half; how high
        internal Doors doorS; internal int doorI;   // Элита-привратница: one of her two doors
        internal double hdgS = double.NaN, hdgK; internal bool hdgFlat, hdgBall, hdgLamp;   // «Живая изгородь»: a length of hedge (across, or upright) or a corner: how high it stands, which it is, a lantern on it
        internal ThbGame thbS; internal int thbI;   // Элита-напёрсточница: one of her thimbles
        internal Husk huskS;   // Элита-матрёшка: an empty shell of hers
        internal ClewRun clewC;   // Клубок-путеводник: the ball
        internal MitRun mitM;   // Рукавичка
        internal CombWood combC; internal double combI;   // Гребень Яги: a tree of that wood
        internal Vanka vankaS;   // Ванька-встанька
        internal Samovar samS;   // Самовар
        internal JinLamp jinS;   // Джинн: his lamp
        internal Flax flxS;   // Полудница, while she is no foe
        internal VlkKnife vlkS, vlkB;   // Волкодлак: his stump, and he himself while he lies
        internal string emlK; internal EmlPail emlB;   // Емелина печь: the stove, the quilt, a pail (which), the sledge
        internal string kosA;   // Кощеев ларец: the casket or the hare
        internal BtrMan btrK; internal bool btrD, btrC; internal int btrJ, btrM; internal double btrSd;   // Тридцать три богатыря: one of the men, the old man, a piece of the wave (which, of how many, how far to the side)
        internal DvoLad dvoL; internal int dvoK;   // Двое из сумы: one of the two lads, which
        internal Foe hosE; internal bool hosU;   // Костяной пожарный: his barrel, and the swelling behind the hero's foot
        internal KchSwing kchS; internal int kchP;   // Качели: the far trestle (0), the plank (1), the near one (2)
        internal KrvRound krvS;   // Каравай: the loaf
        internal Trolley trlS; internal int trlK; internal double trlF;   // Вагонетки: which piece: -1 the lever, 0 and on the carts, 9 the loose one; how far beyond the points
        internal Joust jstS; internal int jstK;   // Призрачный турнир: which piece: 0 the barrier, 1 and 2 the flags, 3 his horse, 4 the knight
        internal Krs krsS; internal int krsK;   // Карусель на льду: which piece: 0 the post, 1–7 the pole, 8 the sledge, 9 its near side
        internal Sphinx sphS;   // Каменный сфинкс
        internal Swn swnS, swnA;   // Царевна-лягушка: she, and the arrow in the ground
        internal Anvil anvS;   // Небесная кузня
        internal Seesaw sawS;   // Подкидная доска
        internal Organ orgS; internal int orgK;   // Хрустальный орган: a pipe of it
        internal Gate gateS;   // Ворота заставы
        internal Hut hutS;   // Избушка на курьих ножках
        internal Sundew dewS, dewH;   // Росянка: its leaves, and its head over the crowd
        internal bool divG;   // Птичница: her wonder goose
        internal bool hatS;   // Шапка-невидимка: his likeness where they last saw him
        internal Camel camelS;   // Призрачный караван
        internal Mound mound;
        internal Stake stakeK, stakeRope, next;   // Частокол: a stake, and the rope from it to the next one
        internal bool altarStone, moon;
        internal Trader peddler;
        internal Captive captive;
        internal Belt beltS;
        internal Mirage mirageD;
        internal Seine seineS;
        internal Sword swordS;   // Меч-кладенец
        internal Pile pileP;   // Просыпанная соль
        internal League leagueK;   // Сапоги-скороходы, by themselves
        internal KasPot kasP;   // Горшочек каши
        internal Saucer sauA;   // Яблочко на блюдечке
        internal Turnip turB;   // Репка
        internal Weapon uhvW;   // Ухват: the fork he holds
        internal UhvOven uhvO;   // Садись на лопату: the stove
        internal OxoBoard oxoB; internal Weapon oxoW;   // Крестики-нолики: the board whose rival it is, its weapon
        internal RshSieve rshP; internal Weapon rshO; internal RshWon rshV;   // Решето: a sieve, whose it is; a wonder
        internal SklPin sklP; internal Weapon sklW;   // Скалка: a pin, whose it is
        internal SklCut sklC;   // Яблочный рулет: a slice
        internal BowArrow bowA;   // Верная стрела: one that stands in the ground
        internal GrdFig grdF; internal int grdK;   // Городки: a figure that stands, the gilded one
        internal DomSlab domP; internal DomRow domR; internal int domK;   // Каменное домино: a slab, its row, the crystal one
        internal Eagle eglC0, eglB; internal int eglJ;   // Орёл или решка: the coin, a bar of the cage (which)
        internal Guest gstK;   // Упала вилка: the fork or the spoon where it stands
        internal DepPost depP;   // Присядем на дорожку
        internal Cloth clothK;   // Скатерть-самобранка: the roll, the knot
        internal FernPot fernP;   // Цвет папоротника
        internal SalRocket salS;   // Потешные огни
        internal Fork forkS;   // Распутье
        internal Watch watchF;
        internal Sail sailB;
        internal Mill millS;
        internal Helm helmF;
        internal Plough ploughP;
        internal Pendulum pendB;
        internal Wisps wispL;
        internal WeaponPet pet;
        internal HerdDeer stag;
        internal AvalCrag crag;
        internal Heel heel;
        internal WeaponBall ball;
        internal Quilt quilt;   // Лоскутница: a quilt
        internal Glass glass;   // Зеркальщица: a mirror
        internal bool besom;   // Помело: a.w's broom number a.i
        internal Weapon w;
        internal Shot idol;
    }

    public static partial class Render
    {
        // render.js module level (outside createRenderer)
        // Элита-вожак: the last second before it calls its kin shows (rings closing in), so there is time to strike it first
        const double LEADER_TELL = 1;
        // edge arrows to finds left off screen: the arrow's colour per pickup kind
        static readonly double[] LENS_AT = { 17, 4 }, LENS_WALK = { 16, 5 };
        static readonly (double, double)[] SKATE_TIPS = { (-10, -8.4), (-10, 8.4), (-13.4, -7), (-13.4, 7) };   // Водомерка: its leg tips in the push frame, from the sprite's middle (facing right)
        static readonly double[] SKATE_DOTS = { 0.42, 0.28, 0.16 };   // and the dots ahead of it, fading
        static readonly double[] BELLOWS_TIP = { 24, 15.5 };   // Горнодув: the nozzle's mouth in his set sprite (26 wide), facing right
        static readonly double[][] PACK_AT = { new double[] { 14.6, 13.4 }, new double[] { 22.2, 13.4 }, new double[] { 18.4, 7.6 }, new double[] { 10.8, 17 }, new double[] { 26, 17 } };   // Призрачный караван: where the bundles sit on a camel   // Солнцелов: the middle of his lens in his sprites (sprites.js)
        static readonly JsMap<string> FIND_ARROW = new JsMap<string> { { "starshard", "#ffffff" }, { "chest", "#ffcf5a" },
            { "magnet", "#7cc4ff" }, { "scroll", "#a9d2ff" }, { "freeze", "#c8f0ff" }, { "drum", "#ffb04a" }, { "flies", "#dcff8a" },
            { "ward", "#ff7a64" }, { "league", "#ff8a70" }, { "saucer", "#bcd2ff" }, { "kasha", "#ffe6a4" }, { "milk", "#ffd0dc" }, { "suma", "#ffd08a" }, { "knights", "#7ad8ff" }, { "koschei", "#7affc4" }, { "emelya", "#ffb45a" }, { "swatter", "#9af07a" }, { "cloth", "#ffd8cc" }, { "turnip", "#ffe07a" }, { "fern", "#ff8a4a" }, { "salute", "#ffb0d8" }, { "sword", "#8cf0e0" }, { "seine", "#ffe2a0" }, { "mortar", "#9ff58c" }, { "mirage", "#e0a8ff" }, { "key", "#d0844a" }, { "chalk", "#f2eedf" } };
        const double DRUM_BEAT = 0.4;   // Боевой барабан: the beat its glow throbs to, s (150 a minute)
        const double MELT_WARN = 3;   // Тающие кристаллы: seconds of fading before a crystal melts
        // low on health: potions on the field throb rose and the nearest one off screen gets an arrow ahead of every other find
        const string POTION_ARROW = "#ff6f8e";
        static bool wantsPotion(Game s) => !s.over && s.hero.hp < s.hero.maxHp * TIP_LOWHP;
        // sprites.js: Фонарь душ flame colours (Негасимый фонарь burns a deeper blue)
        static readonly string[] SOUL_FL = { "#2c6fb0", "#5fb4f0", "#a8e6ff", "#ffffff" };
        static readonly string[] SOUL_FIRE = { "#2a3cc8", "#4f7dff", "#9cc4ff", "#f4f8ff" };
        // Перекати-поле: the dry stems (sprites.js TUMBLE_C) and Суховей's sun-bleached ones, for the thorns it falls apart into
        static readonly string[] TUMBLE_C = { "#3a2610", "#6e4c22", "#a27838", "#d0a458", "#f0d48c" }, TUMBLE_PALE = { "#4a3c22", "#86724a", "#b8a272", "#dccaa0", "#fff0c8" };
        // sprites.js: where a mimic's eyes open on each lamp sprite (only the eyes are read here)
        static readonly JsMap<double[][]> MIMIC_FACE = new JsMap<double[][]> {
            { "lantern", new[] { new[] { 4.5, 6 }, new[] { 8.5, 6.0 } } },
            { "icelamp", new[] { new[] { 5, 9.5 }, new[] { 8, 9.5 } } },
            { "brazier", new[] { new[] { 5, 10.5 }, new[] { 9, 10.5 } } },
            { "bogLamp", new[] { new[] { 9.5, 9 }, new[] { 12.5, 9.0 } } },
            { "censer", new[] { new[] { 5.5, 13.5 }, new[] { 9.5, 13.5 } } } };
        // Пчелиный рой: each bee's last few places on screen
        static readonly Dictionary<WeaponMote, List<double[]>> moteTrail = new Dictionary<WeaponMote, List<double[]>>();

        sealed class SeenHero { public double fr, sx, sy; public bool blink; }

        static Hero h;
        static double now, fdt, sx0, sy0, camX, camY, focusY = 0.5, dim;
        static double X0(double x) => Round(x * PPU) - camX;
        static double Y0(double y) => Round(y * PPU) - camY;
        static readonly Func<double, double> X = X0, Y = Y0;
        static Ground G;
        static readonly List<double> glowSpots = new List<double>();
        static Altar al;
        static double melt;
        static bool thirsty;
        static SeenHero seenHero;
        static readonly List<Foe> actors = new List<Foe>();
        static readonly Foe heroActor = new Foe();   // the hero's place among the actors
        static bool frozen, lampsOn, onRug, aloft;   // aloft: he flies in the mortar, over everyone's heads
        static string propSpr;

        // one frame of the run: the field, everyone on it, the effects, the night and the arrows at the edges.
        // focusY: where the hero stands on the screen, from the top; dim: the screen darkened under a menu
        public static void draw(Game s, double focusY = 0.5, double dim = 0)
        {
            Render.focusY = focusY; Render.dim = dim;
            drawFloor(s); drawPrints(s); drawMarks1(s); drawMarks2(s); drawMarks3(s);
            drawActors(s);
            drawLanes(s); drawShots(s); drawNight(s); drawOver(s);
            drawEffects(s);
            drawSky(s); drawEdges(s);
        }
    }
}
