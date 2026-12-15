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
        string pickMap = "forest", pickHero = "wanderer";

        // Настройки that matter so far (sr_opts in the HTML version)
        sealed class Opts { public string joy = "follow"; public int joySize = 1; public bool shake = true, flash = true, nums = true, life = true; public double zoom = 0; }
        readonly Opts opts = new Opts();
        static readonly double[] JOY_R = { 36, 46, 58 };

        readonly AppInput input = new AppInput();
        FieldView field;
        PanelSettings panelSettings;
        VisualElement root, overlay, panelBox, panel;   // panelBox carries the panel's classes (.panel.menu, .panel.omen…)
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
            applyOpts();
            Fit();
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
            field = new FieldView(root);
            BuildHud();
            // #overlay: the dark veil over the field with the panel in the middle; a tall panel scrolls
            overlay = new VisualElement { name = "overlay" };
            var scroll = new ScrollView(ScrollViewMode.Vertical) { name = "overlayScroll" };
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
            if (Screen.width == screenW && Screen.height == screenH) return;
            screenW = Screen.width; screenH = Screen.height;
            dpr = PixelRatio();
            panelSettings.scale = (float)dpr;
            Render.Resize(screenW, screenH, dpr);
        }

        void applyOpts()
        {
            input.setMode(opts.joy, JOY_R[opts.joySize]);
            pushRenderOpts();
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
            PanelKeys();
            if (mode == "play")
            {
                acc += dt * fallScale(dt);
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
                if (game.over) { mode = "dying"; dyingT = 0; input.reset(); }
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
            if (game != null && mode != "play" && mode != "menu" && game.omens != null && game.omens.Contains("rush"))
                game.rushHoldTo = game.t + CONFIG.omen.rush.hold;   // Разбег: a card or the pause is no stop
            bannerTick();
            var shown = mode == "menu" ? demo : game;
            Render.draw(shown, mode == "menu" ? 0.3 : 0.5, mode == "over" ? (game.won && !game.endless ? 0.4 : 1) : dim);
            field.Show(dpr);
            field.ShowJoy(mode == "play" ? input.joy : null);
        }

        // the app goes to the background (a call, the home button): the run waits on the pause panel, as the HTML
        // version does on visibilitychange; a lost focus lets go of the keys and the stick
        void OnApplicationPause(bool paused) { if (paused && mode == "play") showPause(); }
        void OnApplicationFocus(bool focus) { if (!focus) input.reset(); }

        // how hard the screen shakes at an event (Настройки: Тряска экрана)
        static readonly Dictionary<string, double> SHAKE = new Dictionary<string, double>
        {
            ["shackle"] = 1, ["shacksnap"] = 0.8, ["saphit"] = 1.5, ["saptrip"] = 0.5, ["gyrehit"] = 1.2, ["conehit"] = 1.2,
            ["charmbreak"] = 1.5, ["thunderbolt"] = 2.5, ["thunderhit"] = 1.2, ["cacheopen"] = 2, ["blasthit"] = 1.2, ["roped"] = 1,
            ["geyserblow"] = 0.8, ["geyserland"] = 1.2, ["moonrise"] = 1.5, ["millthud"] = 1.5, ["millkickbig"] = 0.8, ["millbreak"] = 1.2,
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

        void startGame()
        {
            game = createGame(null, new GameOpts { hero = pickHero, map = pickMap, challenges = new List<string>() });
            input.reset();
            acc = 0; burstT = -1; fallT = -1; guardE = null;
            shownBuild = -1; slotSeen = null; streakShown = 0; hudTop = -1; hudBand = "";
            Show(streakEl, false); Show(banner, false); covers = new List<Box>(); pushRenderOpts();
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
            panelKeys.Clear();
            overlay.style.display = DisplayStyle.Flex;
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

        void showMenu()
        {
            mode = "menu";
            game = null;
            showHud(false);
            openPanel("menu");
            panel.Add(Text("title", "Сумеречный рубеж"));
            panel.Add(Text("sub", "Перенос на Unity: проверочная сборка"));
            var go = Btn("btn", "В бой", startGame);
            panel.Add(go);
            panel.Add(Btn("btn ghost", "Карта: " + MAPS[pickMap].name, () => { pickMap = NextKey(MAPS.Keys, pickMap); showMenu(); }));
            panel.Add(Btn("btn ghost", "Герой: " + HEROES[pickHero].name, () => { pickHero = NextKey(HEROES.Keys, pickHero); showMenu(); }));
            panelKeys[KeyCode.Return] = go;
        }
        static string NextKey(IEnumerable<string> keys, string cur)
        {
            var list = new List<string>(keys);
            int i = list.IndexOf(cur);
            return list[(i + 1) % list.Count];
        }

        void showPause()
        {
            mode = "pause";
            input.reset();
            openPanel("pause");
            panel.Add(Text("h2", "Пауза"));
            panel.Add(Text("sub", fmt(game.t) + " · уровень " + JsNum.ToString(game.level) + " · врагов " + JsNum.ToString(game.kills)));
            var back = Btn("btn", "Продолжить", resume);
            panel.Add(back);
            panel.Add(Btn("btn ghost warn", "Завершить забег", endRunNow));
            panelKeys[KeyCode.Return] = back;
        }
        void resume() { closePanel(); mode = "play"; }
        void endRunNow()
        {
            if (game == null || game.over) return;
            game.over = true; game.ended = true;
            input.reset();
            showGameOver();
        }

        void showGameOver()
        {
            mode = "over";
            bool won = game.won;
            openPanel("over");
            var h = Text("h2", won ? (game.endless ? "Вечная ночь" : "Победа!") : "Пал");
            if (!won) h.AddToClassList("dead");
            panel.Add(h);
            panel.Add(Text("sub", "Время " + fmt(game.t) + " · уровень " + JsNum.ToString(game.level) + " · врагов " + JsNum.ToString(game.kills)
                + " · золото <color=#ffd54a>" + JsNum.ToString(game.gold) + "</color>"));
            var again = Btn("btn", "Ещё раз", startGame);
            panel.Add(again);
            panel.Add(Btn("btn ghost", "В меню", showMenu));
            panelKeys[KeyCode.Return] = again;
        }
    }
}
