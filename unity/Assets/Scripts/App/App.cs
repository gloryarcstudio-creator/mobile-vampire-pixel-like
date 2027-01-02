// main.js: the loop, the modes and the panels over the field.
// Step 3a of the port: a run starts from a plain menu (map and hero), the field, the joystick and the keyboard work,
// and the level, chest, omen and trader cards, the pause and the end of a run show. The real menu (heroes, maps, the
// shrine, the bestiary), the HUD, the saves and the sounds come next.
using System;
using System.Collections.Generic;
using Twilight.Core;
using UnityEngine;
using UnityEngine.UIElements;
using static Twilight.Core.Config;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;
using static Twilight.App.Ui;
using Box = Twilight.Core.Box;
using SimInput = Twilight.Core.Input;

namespace Twilight.App
{
    public sealed partial class App : MonoBehaviour
    {
        const double STEP = 1.0 / 60;
        string mode = "menu";   // menu | play | choice | shop | pause | dying | over
        Game game, demo;
        double acc, burstT = -1, dyingT;
        bool dashReq;

        // Настройки that matter so far (sr_opts in the HTML version)
        public sealed class Opts { public string joy = "follow"; public double joySize = 1; public bool shake = true, flash = true, nums = true, life = true, dashLeft; public double zoom = 0; }
        Opts opts = new Opts();
        static readonly double[] JOY_R = { 36, 46, 58 };

        readonly AppInput input = new AppInput();
        FieldView field;
        PanelSettings panelSettings;
        VisualElement root, overlay, panelBox, panel;   // panelBox carries the panel's classes (.panel.menu, .panel.omen…)
        ScrollView overlayScroll;
        VisualElement overlayBar;   // a screen's bottom bar that stays in sight while the panel scrolls (.gobar)
        double dpr = 1;
        int screenW, screenH;
        // keys a panel answers (1–4 take a card, R rerolls, Esc leaves…), set when it opens
        readonly Dictionary<KeyCode, VisualElement> panelKeys = new Dictionary<KeyCode, VisualElement>();

        void Awake()
        {
            Application.targetFrameRate = 60;
            Screen.sleepTimeout = SleepTimeout.NeverSleep;
            SpriteBank.Load(Resources.Load<TextAsset>("Art/sprites").bytes);
            Render.Init();
            Render.clock = () => Time.realtimeSinceStartupAsDouble * 1000;
            BuildUi();
            input.Attach(field.element);
            input.onPause = () => { if (mode == "play") showPause(); else if (mode == "pause") resume(); };
            loadOpts();
            applyOpts();
            sfx.Load();
            sfx.unlock();
            Fit();
            loadMeta();
            demo = makeDemo();
            showMenu();
        }

        void BuildUi()
        {
            panelSettings = ScriptableObject.CreateInstance<PanelSettings>();
            panelSettings.scaleMode = PanelScaleMode.ConstantPixelSize;
            panelSettings.themeStyleSheet = Resources.Load<ThemeStyleSheet>("UI/Theme");
            var go = new GameObject("UI");
            go.SetActive(false);
            go.transform.SetParent(transform, false);
            var doc = go.AddComponent<UIDocument>();
            doc.panelSettings = panelSettings;
            go.SetActive(true);
            root = doc.rootVisualElement;
            root.styleSheets.Add(Resources.Load<StyleSheet>("UI/App"));
            root.AddToClassList("app");
            root.RegisterCallback<PointerDownEvent>(_ => navOff(), TrickleDown.TrickleDown);   // a touch or a click hides the frame
            field = new FieldView(root);
            BuildHud();
            BuildToast();
            BuildTip();
            BuildIntro();
            // #overlay: the dark veil over the field with the panel in the middle; a tall panel scrolls
            overlay = new VisualElement { name = "overlay" };
            var scroll = overlayScroll = new ScrollView(ScrollViewMode.Vertical) { name = "overlayScroll" };
            scroll.verticalScrollerVisibility = ScrollerVisibility.Hidden;
            scroll.horizontalScrollerVisibility = ScrollerVisibility.Hidden;
            // the pixel frame of .panel (box-shadow insets in the HTML version) as nested borders: dark, gold, dark
            panelBox = new VisualElement { name = "panelbox" };
            var gold = new VisualElement();
            gold.AddToClassList("panelgold");
            panel = new VisualElement { name = "panel" };
            gold.Add(panel);
            panelBox.Add(gold);
            scroll.Add(panelBox);
            overlay.Add(scroll);
            overlayBar = new VisualElement { name = "overlayBar" };
            overlay.Add(overlayBar);
            root.Add(overlay);
            overlay.style.display = DisplayStyle.None;
        }

        // devicePixelRatio: CSS pixels are 1/160 inch on a phone (as Android's dp) and 1/96 inch on a computer
        static double PixelRatio()
        {
            double dpi = Screen.dpi;
            if (!(dpi > 0)) return 1;
            return Math.Max(1, Math.Min(4, dpi / (Application.isMobilePlatform ? 160 : 96)));
        }

        // the screen changed size (or this is the first frame): the field and the panel follow
        void Fit()
        {
            // a phone turned from one side to the other keeps its size but moves its notch
            if (Screen.width == screenW && Screen.height == screenH && Screen.safeArea == safeRect) return;
            screenW = Screen.width; screenH = Screen.height;
            dpr = PixelRatio();
            panelSettings.scale = (float)dpr;
            Render.Resize(screenW, screenH, dpr);
            // the CSS media queries as classes on the root, in panel pixels (CSS pixels of the HTML version):
            // .wide and .xwide a landscape screen of 760 and 1100 px (a PC), .land a phone turned sideways (500 px tall
            // or less), .land-n and .land-s narrower ones (700 and 600 px wide)
            double w = screenW / dpr, h = screenH / dpr;
            bool landscape = w > h;
            string was = layoutKey;
            land = landscape && h <= 500; wide = landscape && w >= 760; xwide = landscape && w >= 1100;
            root.EnableInClassList("land", land);
            root.EnableInClassList("land-n", land && w <= 700);
            root.EnableInClassList("land-s", land && w <= 600);
            root.EnableInClassList("wide", wide);
            root.EnableInClassList("xwide", xwide);
            layoutKey = (land ? "l" : "") + (wide ? "w" : "") + (xwide ? "x" : "");
            ApplySafeArea();
            if (was != null && was != layoutKey && overlay.style.display != DisplayStyle.None) onRelayout?.Invoke();   // a screen whose parts stand differently: drawn anew
        }
        bool land, wide, xwide;
        string layoutKey;
        Action onRelayout;   // set by a screen that builds its parts by the layout (the pause, the run setup); openPanel clears it

        void applyOpts()
        {
            input.setMode(opts.joy, JOY_R[(int)opts.joySize]);
            pushRenderOpts();
            dash.element.EnableInClassList("left", opts.dashLeft);
            if (screenW > 0) ApplySafeArea();   // the dash button's inset is on the side it stands
        }

        // the run behind the menu: the hero wanders about with three weapons, no guardians, no swarms
        static Game makeDemo()
        {
            var d = createGame(12345, new GameOpts { god = true });
            d.weapons.Clear();
            applyUpgrade(d, new Choice { kind = "weapon", id = "bolt", level = 1 });
            applyUpgrade(d, new Choice { kind = "weapon", id = "orbit", level = 1 });
            applyUpgrade(d, new Choice { kind = "weapon", id = "aura", level = 1 });
            d.t = 150;   // skip ahead so several enemy types appear
            d.nextSwarm = 1e9; d.nextBoss = 1e9;
            for (int i = 0; i < 300; i++) stepGame(d, STEP, demoInput(d));
            return d;
        }
        static SimInput demoInput(Game d) => new SimInput { x = JsMath.Cos(d.t * 0.5) * 0.6, y = JsMath.Sin(d.t * 0.7) * 0.4 };

        static string fmt(double t)
        {
            t = Math.Floor(t);
            return Math.Floor(t / 60).ToString("00") + ":" + (t % 60).ToString("00");
        }

        void Update()
        {
            Fit();
            double dt = Math.Min(0.1, Time.unscaledDeltaTime);
            double dim = 0;
            input.PollKeys();
            if (!NavKeys()) PanelKeys();
            padTick(dt);
            if (nav.on) navCheck();
            if (mode == "play")
            {
                acc += dt * fallScale(dt);
                { input.get(out var mx, out var my); updateTips(dt, mx, my); }
                if ((achT -= dt) <= 0) { achT = 0.5; checkAch(true); aimHud(); checkNewBeasts(); checkNewArms(); checkMastery(); }
                if ((saveT -= dt) <= 0) { saveT = 15; persistRun(); }
                if (input.takeDash()) dashReq = true;
                while (acc >= STEP)
                {
                    input.get(out var x, out var y);
                    stepGame(game, STEP, new SimInput { x = x, y = y, dash = dashReq });
                    dashReq = false;
                    acc -= STEP;
                    if (game.over) { acc = 0; break; }
                }
                handleEvents();
                updateHud();
                guardSteps(dt);
                heartbeat(dt);
                if (game.over) { mode = "dying"; dyingT = 0; input.reset(); dropSavedRun(); }
                else if (game.shop != null) showShop();
                else if (T(game.pendingLevels) || T(game.pendingChests))
                {
                    // let the level-up shockwave play out briefly before the cards appear
                    if (burstT < 0) burstT = game.kitTurn ? 0.75 : 0.35;   // Походный мешок: the pack pops open over his head first
                    if (fallT < 0) burstT -= dt;
                    if (burstT <= 0)
                    {
                        burstT = -1;
                        bool fresh = game.offer == null;
                        int i = plainOffer(game);   // only coins and bread on the cards: taken at once, no pause
                        if (i >= 0) { takeOffer(game, i); handleEvents(); } else showChoice(fresh);
                    }
                }
                else if (game.omenOffer != null)   // Знамения: the sky flashes, then the three omens
                {
                    if (burstT < 0) burstT = 0.6;
                    burstT -= dt;
                    if (burstT <= 0) { burstT = -1; showOmen(); }
                }
            }
            else if (mode == "dying")
            {
                dyingT += dt;
                fxSystem(game, dt * 0.5);
                handleEvents();
                dim = Math.Min(1, dyingT / 1.4) * (game.won && !game.endless ? 0.4 : 1);
                if (dyingT > 1.4) showGameOver();
            }
            else if (mode == "menu")
            {
                stepGame(demo, Math.Min(dt, 0.05), demoInput(demo));
                demo.events.Clear();
            }
            if (game != null && mode != "play" && mode != "menu" && game.omens != null && (game.omens.Contains("rush") || game.omens.Contains("depart")))
                game.rushHoldTo = game.t + CONFIG.omen.rush.hold;   // Разбег: a card or the pause is no stop (and no rest before a journey: Присядем на дорожку)
            bannerTick();
            toastTick();
            tipTick();
            introTick();
            if (mode == "menu" && title != null) title.Tick();
            var shown = mode == "menu" ? demo : game;
            Render.draw(shown, mode == "menu" ? 0.3 : 0.5, mode == "over" ? (game.won && !game.endless ? 0.4 : 1) : dim);
            field.Show(dpr);
            field.ShowJoy(mode == "play" ? input.joy : null);
            syncAmb();
        }

        // the app goes to the background (a call, the home button): the run waits on the pause panel, as the HTML
        // version does on visibilitychange; a lost focus lets go of the keys and the stick
        void OnApplicationPause(bool paused)
        {
            hidden = paused;
            if (paused)
            {
                if (mode == "play") showPause(); else persistRun();
                saveMeta();
            }
            sfx.pauseMusic(paused || mode == "pause");
            syncAmb();
        }
        bool hidden;
        void OnApplicationQuit() { persistRun(); }
        void OnApplicationFocus(bool focus) { if (!focus) input.reset(); }

        // how hard the screen shakes at an event (Настройки: Тряска экрана)
        static readonly Dictionary<string, double> SHAKE = new Dictionary<string, double>
        {
            ["domring"] = 0.3, ["domboom"] = 0.9, ["domfall0"] = 0.12, ["domfall3"] = 0.12, ["domfall6"] = 0.14, ["domglass0"] = 0.12, ["domglass4"] = 0.14, ["depsit"] = 0.25, ["deppost0"] = 0.2, ["deppost1"] = 0.22, ["deppost2"] = 0.24, ["deppost3"] = 0.26, ["deppost4"] = 0.35, ["depback"] = 0.3,
            ["rubcuff0"] = 0.1, ["rubcuff1"] = 0.1, ["rubcuff2"] = 0.1, ["rubshake"] = 0.55, ["rubown"] = 0.45, ["anvnail"] = 0.4, ["anvpop"] = 0.2, ["muhslap0"] = 0.22, ["muhslap1"] = 0.22, ["muhslap2"] = 0.22, ["muhbig"] = 0.6, ["muhown"] = 0.45, ["muhbreak"] = 0.25, ["emltake"] = 0.2, ["emlbump"] = 0.35, ["emlend"] = 0.5, ["hostear"] = 0.35, ["hosplop"] = 0.3, ["hossting"] = 0.15, ["mumswad"] = 0.4, ["mumbare"] = 0.25, ["mumtaut"] = 0.2, ["ermtip"] = 0.5, ["ermtrip"] = 0.3, ["ermsoak"] = 0.4, ["ermbowl"] = 0.15, ["ermshut"] = 0.2, ["rakwhistle2"] = 0.3, ["rakwhistle1"] = 0.2, ["rakwhistle0"] = 0.15, ["rakshove"] = 0.35, ["rakmine0"] = 0.25, ["rakmine1"] = 0.25, ["rakmine2"] = 0.35, ["rakhit"] = 0.4, ["lachit"] = 0.35, ["lactangle"] = 0.3, ["lacfall"] = 0.3, ["lodcast"] = 0.35, ["lodhit"] = 0.3, ["snzboo"] = 0.5, ["snzelite"] = 0.25, ["snzboss"] = 0.7, ["dsyword1"] = 0.4, ["dsyhug"] = 0.5, ["dsygrab"] = 0.2, ["slmstep0"] = 0.3, ["slmstep1"] = 0.3, ["eglstoop0"] = 0.2, ["eglstoop1"] = 0.2, ["eglslam"] = 0.45, ["eglclash"] = 0.35, ["gstfork"] = 0.4, ["gstspoon"] = 0.45, ["gstknife"] = 0.4, ["gstsweep"] = 0.2, ["gstbye"] = 0.35, ["kosland"] = 0.35, ["kossplat"] = 0.15, ["kossnap"] = 0.6, ["btrtake"] = 0.45, ["btrring"] = 0.2, ["btrwave"] = 0.6, ["btrsurf"] = 0.35, ["dvoburst"] = 0.5, ["dvoend"] = 0.3, ["dvobeat"] = 0.08, ["mlkbutter"] = 0.4, ["mlkdrop"] = 0.12, ["kasboom0"] = 0.4, ["kasboom1"] = 0.7, ["flxreap"] = 0.5, ["flxwrath"] = 0.6, ["flxslash"] = 0.2, ["shirttear"] = 0.4, ["kchhit2"] = 0.15, ["kchbonk"] = 0.3, ["kchland0"] = 0.35, ["kchland1"] = 0.7, ["kchfell"] = 0.3, ["krvhit0"] = 0.35, ["krvhit1"] = 0.2, ["krvhit2"] = 0.35, ["krvhit3"] = 0.15, ["krvfling"] = 0.6, ["trlup"] = 0.2, ["trlwarn"] = 0.15, ["trlgo"] = 0.3, ["trlouch"] = 0.7, ["trlsmash"] = 0.45, ["trlspill"] = 0.35, ["jsthit0"] = 0.5, ["jsthit1"] = 0.8, ["jstouch"] = 0.6, ["jstup"] = 0.2, ["krsburst"] = 0.7, ["krsfly"] = 0.25, ["krsup"] = 0.25, ["sphup"] = 0.25, ["sphslam"] = 0.7, ["sphcrumble"] = 0.3, ["swnturn"] = 0.45, ["stlfall"] = 1, ["stlkick"] = 0.45, ["stlstep0"] = 0.15, ["stlstep1"] = 0.15, ["thbdrop"] = 0.7, ["thbwin"] = 0.6, ["thbhit0"] = 0.3, ["thbhit1"] = 0.3, ["thbhit2"] = 0.3, ["thbmiss"] = 0.6, ["mitput"] = 0.25, ["mitward"] = 0.3, ["mitlast"] = 0.35, ["mithit0"] = 0.12, ["mithit1"] = 0.12, ["mithit2"] = 0.15, ["mitburst"] = 0.8, ["turpop"] = 0.35, ["turland"] = 0.9, ["turgrown"] = 0.2, ["anvup"] = 0.5, ["anvhit0"] = 0.5, ["anvhit1"] = 0.7, ["anvclang0"] = 0.8, ["anvclang1"] = 0.9, ["anvclang2"] = 1, ["anvclang3"] = 1.3, ["anvthx"] = 0.6, ["sawup"] = 0.4, ["sawtap"] = 0.2, ["sawthrow0"] = 0.45, ["sawthrow1"] = 0.7, ["sawthrow2"] = 1, ["sawrich"] = 0.5, ["grfspin1"] = 0.6, ["grfspin0"] = 0.3, ["grfup"] = 0.5, ["vltheap"] = 0.6, ["pnksit0"] = 0.4, ["pnksit1"] = 0.5, ["pnkking"] = 0.9, ["pnkearly"] = 0.3, ["pnklose"] = 0.5, ["wrmfind"] = 0.8, ["wrmfreeze"] = 0.5, ["kntheave0"] = 0.15, ["kntheave1"] = 0.2, ["kntheave2"] = 0.25, ["kntheave3"] = 0.3, ["kntwave"] = 0.7, ["kntflop"] = 0.6, ["cufflick"] = 0.8, ["cufouch"] = 0.7, ["hdgprick"] = 0.7, ["hdgouch"] = 0.8, ["hdggrow"] = 0.25, ["hdgtear"] = 0.15, ["vltouch"] = 0.7, ["spdboom"] = 0.6, ["spdouch"] = 1.0, ["spdmiss"] = 0.15, ["chmfirst"] = 0.5, ["chmfall"] = 0.6, ["chmland"] = 0.2, ["mntpull"] = 0.6, ["mntfall2"] = 0.5, ["blnkick"] = 0.4, ["blnbang"] = 1, ["clewcatch"] = 0.3, ["clewhit0"] = 0.15, ["clewhit1"] = 0.15, ["clewhit2"] = 0.2, ["combgrow"] = 0.4, ["combfall"] = 1.1, ["goatbutt0"] = 0.25, ["goatbutt1"] = 0.5, ["goatbig"] = 0.6, ["goatland"] = 0.12, ["goatstamp"] = 0.9, ["clackman1"] = 0.2, ["clackman2"] = 0.5, ["clackbear1"] = 0.25, ["clackbear2"] = 0.6, ["kubarwake"] = 1.2, ["chinawhole"] = 1, ["chinabreak6"] = 0.3, ["chinabreak7"] = 0.4, ["lgseven"] = 1.8, ["lgstep3"] = 0.3, ["lgstep4"] = 0.4, ["lgstep5"] = 0.5, ["clothshake"] = 1.3, ["clothtie"] = 0.3, ["mimebreak"] = 0.9, ["mimebump"] = 1.1, ["mimeburst"] = 0.7, ["doorslam"] = 1.1, ["lapout"] = 1, ["lapback0"] = 0.3, ["lapback1"] = 0.5, ["doorknock2"] = 0.2, ["beadsnap"] = 0.5, ["talebite"] = 0.4, ["talebonk"] = 0.5, ["pilestart"] = 0.5, ["pilekick"] = 0.8, ["pileend"] = 0.6, ["pileendbig"] = 1.6, ["fernpot"] = 0.8, ["fernbig"] = 1.4, ["castlehop"] = 0.25, ["castlerun"] = 0.6, ["castlecrush"] = 0.45, ["castlejam"] = 1.2, ["castlecrack"] = 2.4, ["castlehit"] = 1.4,
            ["brsflat"] = 0.7, ["brsgone"] = 0.5, ["brswipe2"] = 0.2, ["skplash"] = 0.8, ["skpbeat0"] = 0.12, ["skpbeat1"] = 0.12, ["phoflash"] = 0.15, ["phoself"] = 0.3, ["gspcharge"] = 0.3, ["gspred"] = 0.2, ["wepwail"] = 0.7, ["wepfun"] = 0.45, ["wepskid"] = 0.15, ["rodland0"] = 0.12, ["rodland1"] = 0.13, ["rodland2"] = 0.14, ["rodland3"] = 0.15, ["rodland4"] = 0.16, ["rodland5"] = 0.17, ["rodland6"] = 0.18, ["rodland7"] = 0.2, ["seawave0"] = 0.12, ["seawave1"] = 0.16, ["seawave2"] = 0.22, ["seaall"] = 0.15, ["uzdkick"] = 0.35, ["uzdon2"] = 0.25, ["uzdfall"] = 0.2, ["zhmbump"] = 0.35, ["zhmwin"] = 0.25, ["molburst"] = 0.3, ["molall"] = 0.3, ["pytpay"] = 0.3, ["divring"] = 0.12, ["divpop3"] = 0.1, ["divpop6"] = 0.14, ["divpop9"] = 0.18, ["scpbump3"] = 0.08, ["scpbump4"] = 0.12, ["scpbump5"] = 0.16, ["scpdone"] = 0.15, ["lshstep1"] = 0.1, ["lshstep2"] = 0.22, ["lshup3"] = 0.3, ["lshhoot"] = 0.25, ["crkdrop"] = 0.2, ["crkburst0"] = 0.25, ["crkburst1"] = 0.5, ["crkburst2"] = 0.8, ["kolbig"] = 0.3, ["kolclang"] = 0.7, ["kolstrike"] = 0.6, ["kolroll"] = 0.2, ["pavhoof"] = 0.55, ["bynchain"] = 0.4, ["bowgold"] = 0.3, ["bowloose1"] = 0.15, ["grdhard0"] = 0.45, ["grdhard1"] = 0.45, ["grdhard2"] = 0.45, ["grdhard3"] = 0.45, ["grdhard4"] = 0.45, ["grdstamp"] = 0.35, ["papsink"] = 0.12, ["panslap1"] = 0.16, ["pansunny"] = 0.7, ["oxoline"] = 0.4, ["oxobig"] = 0.7, ["oxox2"] = 0.1, ["oxox3"] = 0.12, ["oxox4"] = 0.14, ["rshstar"] = 0.35, ["rshland"] = 0.15, ["rshown2"] = 0.12, ["rshown3"] = 0.18, ["rshown4"] = 0.22, ["sklon1"] = 0.3, ["sklon0"] = 0.12, ["sklcut1"] = 0.3, ["sklcut0"] = 0.2, ["uhvland1"] = 0.3, ["uhvfling1"] = 0.12, ["uhvoven"] = 0.3, ["uhvshut"] = 0.15, ["uhvblow0"] = 0.4, ["uhvblow1"] = 0.5, ["dwnflood"] = 0.35, ["crnroad"] = 0.8, ["sauclang"] = 0.6, ["jinout"] = 0.3, ["jinclap"] = 0.7, ["jinsmite"] = 0.9,
            ["vlkstab"] = 0.2, ["vlkspring"] = 0.2, ["vlkbite"] = 0.5, ["vlkpull"] = 0.3, ["vlkdown"] = 0.7, ["stoveburst"] = 1.7, ["stovebite"] = 1, ["stoveshut"] = 0.4, ["orgup"] = 0.6, ["orggold"] = 0.8, ["orgfull"] = 1.6, ["orgfall"] = 0.7, ["gateslam"] = 1.5, ["gateshut"] = 0.8, ["gatestand"] = 0.6, ["gatefall"] = 1.6, ["gatebreach"] = 1.4,
            ["hutstep"] = 0.45, ["hutkick"] = 0.5, ["hutsit"] = 2.6,
            ["apthome"] = 0.8, ["aptout"] = 0.4, ["aptbite"] = 0.4,
            ["oddburn0"] = 0.7, ["oddburn1"] = 0.7, ["oddhit"] = 0.8,
            ["giantup"] = 0.8, ["giantset"] = 0.6, ["giantlean"] = 1.6, ["giantbump"] = 1, ["giantthud"] = 2.6,
            ["matopen0"] = 0.5, ["matopen1"] = 0.4, ["matopen2"] = 0.35, ["mattread"] = 0.6, ["matburst"] = 0.35,
            ["zodflare"] = 0.5, ["zodflarebig"] = 1.2, ["swordspin"] = 0.4, ["swordfull"] = 0.8, ["swordstick"] = 1.4, ["seineland"] = 0.6, ["seineburst"] = 1.2, ["seineburstbig"] = 2.8, ["taborfall"] = 1, ["mortarland"] = 3.5, ["dewbite"] = 1.5, ["dewbloom"] = 1, ["samboil"] = 1.2, ["drakehatch"] = 2, ["helmkick"] = 0.6, ["dwfall"] = 2.5, ["ploughringbig"] = 1, ["molebite"] = 1.2, ["leopardhit"] = 1.5, ["lochit"] = 1.8, ["packbite"] = 1.5, ["packcrash"] = 1, ["shaftout"] = 1.2, ["shaftfall"] = 0.8,
            ["rugland"] = 0.8, ["rugthud"] = 0.6, ["rugend"] = 1.4, ["cometwhip"] = 0.8, ["salburst0"] = 0.5, ["salburst1"] = 0.5, ["salburst2"] = 0.5, ["salbird"] = 0.9, ["goosescare"] = 0.8, ["goosehit"] = 0.3, ["goosebite"] = 0.8, ["bkhslide0"] = 0.5, ["bkhslide1"] = 0.5, ["bkhslide2"] = 0.6, ["bkhslide3"] = 0.6, ["bkhslide4"] = 0.7, ["bkhsong"] = 2, ["bkhsing"] = 1.4, ["bkhup"] = 0.8, ["smanstick"] = 1.2, ["smanstand"] = 1.4, ["starehit"] = 2, ["stareturn"] = 1.6, ["swapland"] = 1.4, ["hurlland"] = 1, ["shackle"] = 1, ["shacksnap"] = 0.8, ["saphit"] = 1.5, ["saptrip"] = 0.5, ["gyrehit"] = 1.2, ["conehit"] = 1.2,
            ["charmbreak"] = 1.5, ["thunderbolt"] = 2.5, ["thunderhit"] = 1.2, ["cacheopen"] = 2, ["blasthit"] = 1.2, ["roped"] = 1,
            ["geyserblow"] = 0.8, ["geyserland"] = 1.2, ["moonrise"] = 1.5, ["rewindbreak"] = 0.8, ["pendthud"] = 1.5, ["pendhurt"] = 2, ["millthud"] = 1.5, ["millkickbig"] = 0.8, ["millbreak"] = 1.2,
            ["dam"] = 1.2, ["thickfull"] = 1.5, ["numbed"] = 1, ["rambig"] = 1.5, ["ram"] = 0.6, ["sailend"] = 1.5, ["sailboard"] = 1,
            ["whirlhit"] = 2, ["watchheld"] = 2, ["gasboom"] = 2.5, ["gashit"] = 2, ["gasboomfar"] = 0.6, ["boulderland"] = 2.5,
            ["boulderhit"] = 2, ["blowhit"] = 1.5, ["wispdone"] = 2, ["ringhit"] = 2, ["ringwave"] = 0.6, ["riftcrack"] = 1,
            ["riftopen"] = 3, ["rifthit"] = 2, ["mucked"] = 2, ["heelhit"] = 1.5, ["avalanche"] = 1, ["avalgo"] = 2.5, ["avalhit"] = 4,
            ["wellburst"] = 1, ["shieldbreak"] = 1, ["songcut"] = 2, ["snared"] = 2, ["erupt"] = 3, ["snowhit"] = 3, ["hooked"] = 2,
            ["mimic"] = 2, ["hammer"] = 1.5, ["runeburst"] = 0.8, ["herdgo"] = 3, ["meteornear"] = 3, ["caveup"] = 1.5, ["cavein"] = 7,
            ["funnel"] = 2, ["caveinfar"] = 3, ["gemburst"] = 1.5, ["slam"] = 6, ["vow"] = 3, ["vowkept"] = 4, ["burst"] = 3,
            ["wardbreak"] = 2, ["scroll"] = 4, ["drum"] = 2, ["finale"] = 6, ["lordcome"] = 5, ["revenge"] = 1, ["enrage"] = 5,
            ["guardrage"] = 4, ["powder"] = 1, ["lordrise"] = 5, ["lordrush"] = 3, ["lordwave"] = 4, ["lordstep"] = 3, ["victory"] = 8,
            ["thiefdown"] = 3, ["lorddown"] = 8, ["lordback"] = 6, ["endless"] = 4, ["dusk"] = 3, ["revive"] = 6, ["hurt"] = 3, ["boss"] = 5,
            ["bossdown"] = 8, ["gameover"] = 6, ["swarm"] = 2, ["evolve"] = 6, ["elitedown"] = 4
        };

        // o and seed: a Вызов дня setup; without them, the menu's choice
        void startGame() => startGame(null, null);
        void startGame(GameOpts o, double? seed)
        {
            sfx.unlock();
            abandonSavedRun();
            if (o == null) o = new GameOpts { hero = meta.hero, map = meta.map, challenges = challengesOpen() ? new List<string>(meta.chal) : new List<string>() };
            o.meta = meta.levels;
            o.look = lookOn(o.hero) ? "alt" : null;
            game = createGame(seed, o);
            achRun = new List<string>(); questRun = new List<Quest>(); seenBeasts = new HashSet<string>();
            sfx.music(Sfx.MapMusic(game.mapId, "run")); sfx.pauseMusic(false);
            achT = 0; saveT = 15;
            input.reset();
            acc = 0; burstT = -1; fallT = -1; guardE = null;
            resetAim(); shownBuild = -1; slotSeen = null; streakShown = 0; hudTop = -1; hudBand = "";
            Show(streakEl, false); Show(banner, false); covers = new List<Box>(); pushRenderOpts();
            resetTips();
            wantTip("move", 0.5);
            showIntro(game);
            closePanel();
            showHud(true);
            mode = "play";
        }

        // ---------- panels ----------
        void openPanel(string cls)
        {
            panel.Clear();
            panelBox.ClearClassList();
            panelBox.AddToClassList("panel");
            AddClasses(panelBox, cls);
            panelCls = cls ?? "";
            onRelayout = null;
            if (nav.el != null) { nav.el.RemoveFromClassList("navf"); nav.el = null; }   // navCheck finds it again on the new panel
            overlay.ClearClassList();
            overlayBar.Clear();
            overlayBar.style.display = DisplayStyle.None;
            panelKeys.Clear();
            overlay.style.display = DisplayStyle.Flex;
            overlayScroll.scrollOffset = Vector2.zero;   // a new screen starts at its top
        }
        // the bottom bar of a screen (В бой: «Назад» and «Играть»), outside the scrolling panel
        void ShowBar(params VisualElement[] kids)
        {
            overlayBar.Clear();
            foreach (var k in kids) overlayBar.Add(k);
            if (kids.Length > 0) kids[kids.Length - 1].AddToClassList("last");   // USS has no :last-child
            overlayBar.style.display = DisplayStyle.Flex;
            overlay.AddToClassList("barred");
        }
        void closePanel()
        {
            overlay.style.display = DisplayStyle.None;
            panel.Clear();
            panelKeys.Clear();
        }
        // a key presses the panel's button, as a finger would (a disabled one does not answer)
        void PanelKeys()
        {
            if (overlay.style.display == DisplayStyle.None || panelKeys.Count == 0) return;
            foreach (var kv in panelKeys)
            {
                if (!AppInput.Pressed(kv.Key)) continue;
                if (kv.Value.enabledInHierarchy) Press(kv.Value);
                return;
            }
        }

        // a long first run can open several maps at once: one line for all of them, not a line each
        static string newMapsLine(List<string> ids)
        {
            if (ids == null || ids.Count == 0) return null;
            var names = ids.ConvertAll(id => MAPS[id].name);
            string list = names.Count > 1 ? string.Join(", ", names.GetRange(0, names.Count - 1)) + " и " + names[names.Count - 1] : names[0];
            return (names.Count > 1 ? "Открыты новые карты" : "Открыта новая карта") + ": " + list + "!";
        }
        static readonly Dictionary<string, string> REC_SHORT = new Dictionary<string, string>
        {
            ["k"] = "враги за забег", ["lv"] = "уровень", ["g"] = "золото за забег", ["td"] = "урон одного оружия", ["n"] = "Вечная ночь", ["st"] = "серия",
        };
        static string fmtNum(double n) => JsMath.Round(n).ToString("#,0", System.Globalization.CultureInfo.InvariantCulture).Replace(",", "\u00a0");
        static string foeWord(double n) { double a = n % 10, b = n % 100; return a == 1 && b != 11 ? "враг" : a >= 2 && a <= 4 && (b < 12 || b > 14) ? "врага" : "врагов"; }
        static string dayWord(double n) { double a = n % 10, b = n % 100; return a == 1 && b != 11 ? "день" : a >= 2 && a <= 4 && (b < 12 || b > 14) ? "дня" : "дней"; }
        static string timesWord(double n) => n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "раза" : "раз";

        // the run's results; banks it the first time (main.js showGameOver). The damage list, the wounds and the course
        // chart come with the other screens
        void showGameOver()
        {
            mode = "over";
            sfx.music(game.won && game.hero.hp > 0 ? "dawn" : "fallen");   // Рассвет after a win or a night ended by choice, Павший after a fall
            bool night = game.endless, won = game.won && !night;   // a fresh victory, or a fall in Вечная ночь
            bool rec = game.t > best;
            bankRun();
            openPanel("over");
            if (won) { panel.Add(Text("h2", "Рубеж выстоял!")); panel.Add(Text("sub", "Владыка сумерек повержен, " + (MAPS[game.mapId].dawn ?? "светает") + ".")); }
            else if (night)
            {
                var h = Text("h2", game.ended ? "Ночь позади" : "Ночь взяла своё");
                if (!game.ended) h.AddToClassList("dead");
                panel.Add(h);
                panel.Add(Text("sub", "Вечная ночь: " + fmt(game.t - game.endlessFrom) + " после победы"
                    + (T(game.lordsDown) ? " · Владыка пал ещё " + JsNum.ToString(game.lordsDown) + " " + timesWord(game.lordsDown) : "")));
            }
            else if (game.ended) { panel.Add(Text("h2", "Забег окончен")); panel.Add(Text("sub", "Золото и находки забега засчитаны")); }
            else { var h = Text("h2", "Ты пал"); h.AddToClassList("dead"); panel.Add(h); }

            VisualElement Stat(bool isRec, string value, string label)
            {
                var d = Div(isRec ? "rec" : null, Text("v", value), Text("l", label));
                return d;
            }
            // two columns on a wide screen (.osplit): the numbers, the damage and the wounds left; the course and the rest right
            var o1 = Div("o1"); var o2 = Div("o2");
            panel.Add(Div("osplit", o1, o2));
            var col = o1;
            col.Add(Div("stats",
                Stat(!won && (rec || night && nightRec), fmt(game.t), won ? "победа" : night && nightRec ? "рекорд ночи" : rec ? "новый рекорд" : "продержался"),
                Stat(recNew.Contains("lv"), JsNum.ToString(game.level), recNew.Contains("lv") ? "рекорд уровня" : "уровень"),
                Stat(recNew.Contains("k"), JsNum.ToString(game.kills), recNew.Contains("k") ? "рекорд врагов" : "побеждено")));
            double mul = runGoldMul(game);
            col.Add(Div("purse", Pic(icon("iCoin")), Text(null, "+<b>" + JsNum.ToString(earned) + "</b> золота"
                + (mul != 1 ? " (×" + mul.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture) + ")" : "") + " · всего " + JsNum.ToString(meta.gold))));
            if (game.streakBest >= CONFIG.streak.show)
                col.Add(Div("dline", Pic(icon("iStreak")), Text(null, "Лучшая серия: " + fmtNum(game.streakBest) + " " + foeWord(game.streakBest) + " подряд")));
            if (game.daily != null)
                col.Add(Div("dline", Pic(icon("iDaily")), Text(null, "Вызов дня: " + (dailyRec ? "рекорд дня" : "лучшее сегодня " + fmt(meta.daily.best))
                    + " · серия " + JsNum.ToString(meta.daily.streak) + " " + dayWord(meta.daily.streak))));
            if (won) col.Add(Text("wins", "Побед: " + JsNum.ToString(meta.wins)));
            if (newLook)
                col.Add(Div("newlook", Pic(icon(HEROES[game.heroId].sprite + "Alt", 3, 4)),
                    Text(null, "<b>Облик победителя</b>\n" + HEROES[game.heroId].name + " может выйти в бой в новых цветах: выбери облик в списке героев")));
            var dmg = damageList(); col.Add(dmg); GrowBars(dmg.Q(className: "dmg"));
            var hurt = hurtList(!won && !game.ended);
            if (hurt != null) { col.Add(hurt); GrowBars(hurt.Q(className: "dmg")); }
            col = o2;
            var course = courseChart(game, true);
            if (course != null) col.Add(course);
            var ml = newMapsLine(newMaps);
            if (ml != null) col.Add(Text("ptip new", ml));
            if (recNew.Count > 0)
                col.Add(Div("ptip new recs", Pic(icon("iTrophy")), Text(null, (recNew.Count > 1 ? "Новые рекорды" : "Новый рекорд") + ": "
                    + string.Join(", ", recNew.ConvertAll(k => REC_SHORT[k])) + ". Все рекорды в Летописи")));
            if (questRun.Count > 0)
            {
                int n = questRun.FindAll(q => q != null).Count; double g = 0;
                foreach (var q in questRun) g += q != null ? CONFIG.quests.gold[(int)q.tier] : CONFIG.quests.bonus;
                col.Add(Text("ptip new", (n == 1 ? "Выполнено поручение дня" : "Выполнено поручений дня: " + n) + " · +" + JsNum.ToString(g) + " золота"
                    + (questRun.Contains(null) ? ", все три выполнены" : "")));
            }
            if (mastNew.Count > 0)
            {
                var bestR = new JsMap<double>();
                foreach (var m in mastNew) if (!(bestR[m.id] >= m.rank)) bestR[m.id] = m.rank;   // two ranks at once: name the higher
                double top = 0, g = 0; var parts = new List<string>();
                foreach (var kv in bestR) { top = Math.Max(top, kv.Value); parts.Add("«" + WEAPONS[kv.Key].name + "» — " + mastName(kv.Value)); }
                foreach (var m in mastNew) g += m.gold;
                col.Add(Div("ptip new mast", Pic(icon(MAST_ICON[(int)top])), Text(null, "Мастерство оружия: " + string.Join(", ", parts) + " · +" + JsNum.ToString(g) + " золота")));
            }
            if (achRun.Count > 0)
            {
                double g = 0; foreach (var id in achRun) g += ACHIEVEMENTS[id].gold;
                col.Add(Text("ptip new", "Достижения: " + string.Join(", ", achRun.ConvertAll(id => ACHIEVEMENTS[id].name)) + " · +" + JsNum.ToString(g) + " золота"));
            }
            var ar = aimEnd(); if (ar != null) col.Add(ar);
            if (meta.gold > 0) { var st = panelTip("shrine"); if (st != null) col.Add(st); }
            if (won)
            {
                col.Add(Btn("btn night", stayForNight, Pic(icon("iEclipse")), Text(null, "Остаться в ночи")));
                col.Add(Text("ntip", "Враги не кончатся и крепнут с каждой минутой, Владыка будет возвращаться. Золото за победу уже в кошельке"
                    + (meta.nightBest > 0 ? ". Рекорд ночи " + fmt(meta.nightBest) : "")));
            }
            var again = Btn("btn", "Ещё раз", () => { if (game.daily != null) startDaily(); else startGame(); });
            o2.Add(again);
            var shrine2 = Btn("btn ghost", () => showShrine(showGameOver), Text(null, "Святилище"));
            if (canShop()) shrine2.Add(Dot());
            o2.Add(Div("row2", shrine2, Btn("btn ghost", "В меню", () => { demo = makeDemo(); showMenu(); })));
            panelKeys[KeyCode.Return] = again;
        }
    }
}
