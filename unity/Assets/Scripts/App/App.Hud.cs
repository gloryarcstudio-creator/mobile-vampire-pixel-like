// main.js: the HUD over a run (#hud in index.template.html) and updateHud — the experience bar and level, the weapon and
// item slots, the clock with the night's strength and the record chase under it, the foes and gold counts, the pause
// button, the guardian's, the vow's and the map event's bars, the kill streak, the banner, and the dash button.
// Not yet: the coins flying into the purse, the pop and flash animations (CSS keyframes).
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

namespace Twilight.App
{
    public sealed partial class App
    {
        VisualElement hud, xpFill, xpTip, slots, bossbar, bossFill, bossCutA, bossCutB, vowbar, vowFill, vowTime, evbar, evWrap, evFill, streakEl, streakFill, banner;
        Label lvl, timer, nightk, chase, kills, gold, bossName, vowText, evText, streakN, streakL, bannerText;
        DashView dash;

        void BuildHud()
        {
            hud = Div(null);
            hud.name = "hud";
            hud.pickingMode = PickingMode.Ignore;
            // the experience bar: a gold rim (box-shadow in CSS), the dark bar, the blue fill with its bright tip, the level
            xpFill = Div(null); xpFill.name = "xpfill";
            xpTip = Div(null); xpTip.name = "xptip";
            xpFill.Add(xpTip);
            lvl = Text(null, "Ур. 1"); lvl.name = "lvl";
            var xp = Div("xp", xpFill, lvl); xp.name = "xpbox";
            hud.Add(Div("xprim", xp));
            // the bar: slots on the left, the clock in the middle, the counts and the pause on the right
            slots = Div(null); slots.name = "slots";
            timer = Text(null, "00:00"); timer.name = "timer";
            nightk = Text(null, ""); nightk.name = "nightk";
            chase = Text(null, ""); chase.name = "chase";
            kills = Text(null, "0"); kills.name = "kills";
            gold = Text(null, "0"); gold.name = "gold";
            var pauseBtn = Btn(null, () => { if (mode == "play") showPause(); }, Text(null, "II"));
            pauseBtn.name = "pauseBtn";
            var counts = Div("counts", Div("kills", Pic(icon("iSkull")), kills), Div("kills", Pic(icon("iCoin")), gold));
            hud.Add(Div("bar", slots, Div("mid", timer, nightk, chase), Div("right", counts, pauseBtn)));
            // the guardian's bar (cut where its rage begins, or where the Lord's stages change)
            bossName = Text(null, ""); bossFill = Div("fill");
            bossCutA = Div("cut"); bossCutB = Div("cut");
            bossbar = Div(null, bossName, Div("rim", Div("in", bossFill, bossCutA, bossCutB))); bossbar.name = "bossbar";
            hud.Add(bossbar);
            // Алтарь обета: kills so far / needed, and a thin gold line of the time left
            vowText = Text(null, "Обет"); vowFill = Div("fill"); vowTime = Div("time");
            vowbar = Div(null, vowText, Div("rim", Div("in", vowFill, vowTime))); vowbar.name = "vowbar";
            hud.Add(vowbar);
            // a map event that runs for a while: its name, the seconds left, a line draining to its end
            evText = Text(null, ""); evFill = Div("fill");
            evWrap = Div("rim", Div("in", evFill));
            evbar = Div(null, evText, evWrap); evbar.name = "evbar";
            hud.Add(evbar);
            // Серия: the count of foes in a row at the right edge, a line draining to the pause that would end it
            streakN = Text("n", "0"); streakL = Text("l", "серия"); streakFill = Div("fill");
            streakEl = Div(null, streakN, streakL, Div("line", streakFill)); streakEl.name = "streak";
            hud.Add(streakEl);
            BuildAim();
            bannerText = Text(null, "");
            banner = Div(null, bannerText); banner.name = "banner";
            hud.Add(banner);
            foreach (var e in new[] { bossbar, vowbar, evbar, streakEl, aimEl, banner }) e.style.display = DisplayStyle.None;
            SetIgnore(hud);
            pauseBtn.pickingMode = PickingMode.Position;
            root.Add(hud);
            dash = new DashView(root, icon("iHaste"), () => { if (mode == "play") input.pressDash(); });
            hud.style.display = DisplayStyle.None;
            dash.element.style.display = DisplayStyle.None;
        }
        static void SetIgnore(VisualElement e)
        {
            e.pickingMode = PickingMode.Ignore;
            foreach (var k in e.Children()) SetIgnore(k);
        }
        void showHud(bool on)
        {
            hud.style.display = on ? DisplayStyle.Flex : DisplayStyle.None;
            dash.element.style.display = on ? DisplayStyle.Flex : DisplayStyle.None;
        }
        static void Show(VisualElement e, bool on) => e.style.display = on ? DisplayStyle.Flex : DisplayStyle.None;
        static bool Shown(VisualElement e) => e.style.display != DisplayStyle.None;
        static string Pct(double k) => (k * 100).ToString("0.0", System.Globalization.CultureInfo.InvariantCulture);
        static void Width(VisualElement e, double k) => e.style.width = Length.Percent((float)Math.Max(0, Math.Min(100, k * 100)));

        double xpGlintAt = -1e9, shownBuild = -1;
        Dictionary<string, double> slotSeen;   // each slot's level when the row was last drawn (null: draw it plain)
        string nightShown = "", chaseShown = "", clockMode = "", hudBand = "";
        double streakShown, streakEndAt;
        static double Now() => Time.realtimeSinceStartupAsDouble * 1000;   // performance.now()

        void updateHud()
        {
            var g = game;
            double xpk = g.xp / g.xpNext;
            Width(xpFill, xpk);
            // a picked crystal lights the bar's leading edge for a moment (three steps, like the pixels)
            xpTip.style.opacity = (float)(Math.Max(0, Math.Ceiling((1 - (Now() - xpGlintAt) / 260) * 3)) / 3);
            xpFill.parent.EnableInClassList("near", xpk >= 0.85 && !T(g.pendingLevels));
            xpFill.parent.EnableInClassList("drain", g.t - g.leechAt < 0.1);   // Элита-пиявка drinks from it: the bar runs crimson
            lvl.text = "Ур. " + JsNum.ToString(g.level);
            timer.text = fmt(g.t);
            lordClock(g);
            // Ночь крепнет: how much tougher the foes come than at the win, under the clock
            string nk = g.nightMin > 0 ? "Ночь ×" + nightMul(g, "hp").ToString("0.0", System.Globalization.CultureInfo.InvariantCulture).Replace('.', '.') : "";
            if (nk != nightShown) { nightShown = nk; nightk.text = nk; Show(nightk, nk != ""); }
            chaseTick(g);
            kills.text = g.kills < 1e5 ? JsNum.ToString(g.kills) : JsNum.ToString(Math.Floor(g.kills / 1000)) + "к";   // a deep night's six digits shrink to «123к»
            streakHud(g);
            gold.text = JsNum.ToString(g.gold);
            if (g.buildVersion != shownBuild) drawSlots(g);
            dash.Update(g);
            bossHud(g);
            vowHud(g);
            evHud(g);
            // the edge arrows (boss, finds, a shot from off screen) stop below these rows and keep off the dash button
            string band = Shown(bossbar) + "|" + Shown(vowbar) + "|" + Shown(evbar) + "|" + nightShown + "|" + chaseShown + "|" + shownBuild + "|" + screenW + "x" + screenH + "|" + safeRect + "|" + opts.dashLeft;
            if (band != hudBand || hudTop < 0)
            {
                var bar = hud.Q(className: "bar");
                if (bar != null && !float.IsNaN(bar.worldBound.yMax) && bar.worldBound.height > 0)
                {
                    hudBand = band;
                    double top = bar.worldBound.yMax;
                    foreach (var e in new[] { bossbar, vowbar, evbar }) if (Shown(e)) top = Math.Max(top, e.worldBound.yMax);
                    streakEl.style.top = aimEl.style.top = (float)(top - hud.worldBound.yMin + 8);
                    hudTop = Math.Ceiling(top);
                    var d = dash.element.worldBound;
                    dashBox = new Box { left = d.xMin, right = d.xMax, top = d.yMin, bottom = d.yMax };
                    coverMark();   // a row shown under the banner pushes it down: the arrows step down too (and it passes the options on)
                }
            }
        }

        // the slots answer a pick: a levelled one or a new one; top level is a gold chip, an evolved weapon a violet one,
        // and a weapon a chest would evolve now glows violet
        void drawSlots(Game g)
        {
            shownBuild = g.buildVersion;
            var was = slotSeen;
            var seen = slotSeen = new Dictionary<string, double>();
            var ready = new HashSet<string>();
            foreach (var e in getEvolutions(g)) ready.Add(e.from);
            slots.Clear();
            void slot(string key, string ic, double lv, double max, string cls)
            {
                seen[key] = lv;
                string k = cls + (lv >= max ? " max" : "") + (was != null && !was.ContainsKey(key) ? " new" : was != null && was[key] < lv ? " up" : "");
                var el = Div("slot" + k, Div("slotin", Pic(icon(ic))), Text("lv", JsNum.ToString(lv)));
                SetIgnore(el);
                slots.Add(el);
            }
            var off = g.belt?.w;   // «Дырявый пояс»: the slot of the weapon on the ground is empty, the rested one glows
            foreach (var w in armsOf(g))
            {
                var W = WEAPONS[w.id];
                slot("w:" + w.id, W.icon, w.level, T(W.max) ? W.max : 99, w == off ? " off" : (W.evolved ? " evo" : ready.Contains(w.id) ? " ready" : "") + (w.eagerT > 0 ? " eager" : ""));
            }
            foreach (var id in g.passives.Keys)
                slot("p:" + id, PASSIVES[id].icon, g.passives[id], T(PASSIVES[id].max) ? PASSIVES[id].max : 99, " p");
        }

        void bossHud(Game g)
        {
            var b = g.boss;
            bool lord = b != null && ENEMIES[b.type].final;
            Show(bossbar, b != null);
            if (b == null) return;
            if (lord)
            {   // the Dusk Lord's bar is cut where his stages change
                var P = ENEMIES[b.type].lord.phases;
                bossCutA.style.left = Length.Percent((float)(P[0] * 100)); bossCutB.style.left = Length.Percent((float)(P[1] * 100));
                Show(bossCutB, true);
            }
            else
            {   // a guardian's bar is cut where its rage begins
                bossCutA.style.left = Length.Percent((float)(CONFIG.guardRage.at * 100));
                Show(bossCutB, false);
            }
            bossbar.EnableInClassList("lord", lord);
            bossbar.EnableInClassList("s3", lord && b.stage == 3);
            bossbar.EnableInClassList("guard", !lord);
            bossbar.EnableInClassList("rage", !lord && b.rage);
            bossName.text = ENEMIES[b.type].name + (b.rage && !lord ? " в ярости" : "");
            Width(bossFill, Math.Max(0, b.hp / b.maxHp));
        }

        void vowHud(Game g)
        {
            var v = g.vow;   // Алтарь обета
            Show(vowbar, v != null);
            if (v == null) return;
            vowText.text = "Обет " + JsNum.ToString(Math.Min(v.got, v.need)) + "/" + JsNum.ToString(v.need) + " · " + JsNum.ToString(Math.Ceiling(v.t)) + " с";
            Width(vowFill, Math.Min(1, v.got / v.need));
            Width(vowTime, Math.Max(0, v.t / v.time));
            vowbar.EnableInClassList("late", v.t < 6);
        }

        // the colours of the event bars (#evbar.tide … in the CSS: --ev)
        static readonly Dictionary<string, string> EV_COL = new Dictionary<string, string>
        {
            ["sneeze"] = "#a8f0e4", ["sneeze all"] = "#8affb0", ["inside"] = "#8ac4f4", ["inside hot"] = "#ff6a7a", ["daisy"] = "#ffd23e", ["daisy hot"] = "#ff6a8a", ["slumber"] = "#b8a8ff", ["slumber hot"] = "#ffe08a", ["eagle"] = "#fff3b4", ["eagle hot"] = "#ffce52", ["eagle tail"] = "#9fd0ff", ["guest"] = "#cfe0ff", ["guest hot"] = "#ffce52", ["guest cake"] = "#ffb36a", ["dawn"] = "#ff9a5a", ["dawn on"] = "#ffe27a", ["crane"] = "#ffe08a", ["crane wheel"] = "#cfe4ff", ["swatter"] = "#8ae06a", ["swatter few"] = "#b8b09a", ["swatter hot"] = "#ff5a4a", ["emelya"] = "#ffb45a", ["emelya few"] = "#c8a89a", ["emelya ready"] = "#ff6a2a", ["koschei"] = "#6af0b4", ["koschei few"] = "#ff8a6a", ["koschei ready"] = "#ffffff", ["knights"] = "#8adcff", ["knights few"] = "#ff8a6a", ["knights ready"] = "#ffffff", ["suma"] = "#ffd08a", ["suma ready"] = "#ff8a4a", ["milk"] = "#ffc4d2", ["milk ready"] = "#ffd95a", ["kasha"] = "#ffe0a0", ["kasha ready"] = "#8af0a0", ["kasha late"] = "#ff7a4a", ["saucer"] = "#a8c4ff", ["saucer ready"] = "#ff9a6a", ["gate"] = "#e8d8b0", ["organ"] = "#9fd8ff", ["seesaw"] = "#ffcf6a", ["swans"] = "#a8f0c0", ["swing"] = "#ffb02e", ["swing hot"] = "#ff6a4a", ["karavay"] = "#f0b04a", ["karavay hot"] = "#ff6a4a", ["trolley"] = "#ffc24a", ["trolley hot"] = "#ff7a5a", ["joust"] = "#8fc4ff", ["joust hot"] = "#ff8a6a", ["carousel"] = "#ffd070", ["carousel hot"] = "#ff7a5a", ["sphinx"] = "#ffe0a0", ["sphinx yes"] = "#7ff0d8", ["sphinx no"] = "#ff7a5a", ["anvil"] = "#ff9a4a", ["anvil key"] = "#ffd45a", ["organ full"] = "#ffd76a", ["china"] = "#a8e8a0", ["depart"] = "#e8c890", ["depart back"] = "#ff7a5a", ["league"] = "#ffb08a", ["league big"] = "#ffe08a", ["league solo"] = "#d8b8a0", ["turnip"] = "#f4d060", ["turnip ready"] = "#b8f06a", ["cloth"] = "#ffc8b8", ["cloth tie"] = "#ff8a7a", ["fern"] = "#8be06a", ["fern bad"] = "#ff5a5a", ["mantle"] = "#ff8a9c", ["salute"] = "#ffb0d8", ["salute bird"] = "#ffb03a", ["sword"] = "#8cf0e0", ["seine"] = "#ffe2a0", ["mortar"] = "#9ff58c", ["snowman"] = "#dff0ff", ["tide"] = "#8fd0c0", ["blizzard"] = "#bfe6ff", ["alarm"] = "#ff9a6a", ["watch"] = "#ffc04a", ["sail"] = "#ffe08a", ["barkhan"] = "#ffd488", ["hut"] = "#ffc86a", ["plough"] = "#cddcff", ["longshade"] = "#ffa860", ["rick"] = "#ffb84a", ["sundew"] = "#ff8aa4", ["samovar"] = "#ffc85a", ["drake"] = "#6fe8d8", ["deadtree"] = "#c8b89a",
            ["mill"] = "#d8ccb4", ["pendulum"] = "#e0705a", ["geyser"] = "#cfe8f2", ["hotspring"] = "#6fe0d6", ["vein"] = "#b89cff", ["shaft"] = "#ffd27a", ["caravan"] = "#9fe8d8", ["closing"] = "#c88cff",
            ["pnk"] = "#e8bc70", ["pnk sit"] = "#fff27a", ["pnk win"] = "#8aff7a", ["pnk out"] = "#a8b8f0", ["wrm"] = "#ffe27a", ["wrm b0"] = "#9ac4ff", ["wrm b1"] = "#c4ecff", ["wrm b2"] = "#ffe27a", ["wrm b3"] = "#ff9a3a", ["wrm b4"] = "#ff5a3a", ["knt"] = "#8ad0ff", ["knt hot"] = "#ff8a5a", ["cuf"] = "#ffe07a", ["cuf hot"] = "#ff7a5a", ["hedge"] = "#9fe07a", ["hedge hot"] = "#ff7a5a", ["fork"] = "#c8d0f0", ["fork might"] = "#ff8a6a", ["fork mend"] = "#7fe08a", ["belt"] = "#e0b07a", ["grief"] = "#9ab4d0", ["grief near"] = "#ffd45a", ["grief up"] = "#ff8a7a", ["apart"] = "#a8e4ff", ["apart all"] = "#ffd45a", ["apart cold"] = "#ff8a9a", ["apart lack"] = "#ff8a9a", ["odd"] = "#f2eedf", ["odd sun"] = "#ffc23c", ["odd moon"] = "#8ab4ff", ["giant"] = "#b8e07a", ["giant set"] = "#ffd54a", ["giant lean"] = "#ff8a4a", ["belt lost"] = "#ff9a6a", ["belt eager"] = "#ffe08a", ["vault"] = "#ffe08a", ["vault hot"] = "#ff8a4a", ["spud"] = "#ffc26a", ["spud hot"] = "#ff7a3a", ["stare"] = "#c9a0ff", ["stare look"] = "#ffcf5a", ["stare seen"] = "#ff7a6a", ["moon"] = "#ff5a6a", ["cache"] = "#ffd54a", ["chalk"] = "#f2eedf", ["rain"] = "#ffb347",
        };
        sealed class EvRow { public string id, name; public double end, dur; public EvRow(string i, string n, double e, double d) { id = i; name = n; end = e; dur = d; } }
        string evShown = "";

        void evHud(Game g)
        {
            var C = CONFIG;
            EvRow ev = (stareHud(g) ?? spudHud(g) ?? vaultHud(g) ?? hedgeHud(g) ?? kntHud(g) ?? wrmHud(g) ?? pnkHud(g) ?? cufHud(g) ?? oddHud(g) ?? apartHud(g, false) ?? giantHud(g) ?? beltHud(g, false)) is EvRow eye ? eye   // «Дырявый пояс» after it; «Око сумрака»: first of all, it is short
                : Sim.inMortar(g) ? new EvRow("mortar", "Ступа", g.hero.fly.end, C.props.mortar.t)   // Летучая ступа: how long he is up yet
                : g.fern != null ? fernBar(g)
                : g.league != null ? leagueBar(g)   // Сапоги-скороходы
                : Sim.muhOn(g) ? muhBar(g)   // Мухобойка
                : g.eml != null && g.eml.st != "end" ? emlBar(g)   // Емелина печь
                : g.kos != null && g.kos.st != "snap" && g.kos.st != "dug" ? kosBar(g)   // Кощеев ларец
                : g.btr != null && g.btr.st != "wave" ? btrBar(g)   // Тридцать три богатыря
                : g.dvo != null && g.dvo.st != "gone" ? dvoBar(g)   // Двое из сумы
                : g.mlks.Exists(k => k.st != "dry") ? mlkBar(g)   // Крынка молока
                : g.kas.Exists(k => k.st == "boil") ? kasBar(g)   // Горшочек каши
                : g.kasMight > 0 ? kasMightBar(g)
                : g.sau != null ? sauBar(g)   // Яблочко на блюдечке
                : g.turnip != null && (g.turnip.st == "grow" || g.turnip.st == "row") ? turnipBar(g)   // Репка
                : g.cloth != null ? clothBar(g)   // Скатерть-самобранка
                : g.mntT > 0 ? new EvRow("mantle", "В мантии", g.t + g.mntT, C.elite.traits["mantle"].wear)   // Элита в мантии: hers, and now his
                : g.salute != null ? new EvRow("salute", $"Ракеты · {g.salute.left}", g.t + C.props.salute.t - g.salute.t, C.props.salute.t)   // Потешные огни: how many he has yet to set
                : g.salRows.Count > 0 ? saluteBar(g)
                : g.sword != null && (g.sword.st == "up" || g.sword.st == "hold") ? new EvRow("sword", $"Меч · {g.sword.kills}", g.t + C.props.sword.t - (g.sword.st == "hold" ? g.sword.t : 0), C.props.sword.t)   // Меч-кладенец: how many it has felled, how long he holds it yet
                : g.seine != null ? new EvRow("seine", $"Невод · {g.seine.n}", g.seine.st == "drag" ? g.t - g.seine.t + C.props.seine.t : g.seine.st == "cast" ? g.t + C.props.seine.t : g.t, C.props.seine.t)   // Невод: how many it holds, how long before it bursts
                : g.tideOn ? new EvRow("tide", "Прилив", g.tideEnd, C.tide.dur)
                : g.windOn ? new EvRow("blizzard", "Метель", g.windEnd, C.blizzard.dur)
                : g.alarmOn ? new EvRow("alarm", "Набат", g.alarmEnd, C.alarm.dur)
                : g.raining ? new EvRow("rain", "Огненный дождь", g.rainEnd, C.meteor.dur)
                : g.watch != null && g.watch.end == null ? new EvRow("watch", "Костёр", g.t - g.watch.t + C.watch.hold, C.watch.hold)
                : g.organ != null && g.organ.st != "fall" ? organBar(g)   // Хрустальный орган
                : g.gate != null && g.gate.st == "stand" ? new EvRow("gate", g.gate.gs == "arm" || g.gate.gs == "drop" ? "Жди: сейчас рухнет" : g.gate.runs != 0 ? "Ворота · " + JsNum.ToString(g.gate.got) + (g.gate.rich ? "" : "/" + JsNum.ToString(C.gate.need)) : "Беги сквозь ворота", g.t - g.gate.stT + C.gate.life, C.gate.life)   // Ворота заставы: foes crushed, how long it stands yet
                : g.mill != null ? new EvRow("mill", "Жернов", g.t - g.mill.t + C.mill.life, C.mill.life)   // Жернов: how long before it cracks
                : g.pend != null && g.pend.t >= C.pendulum.warn ? new EvRow("pendulum", "Маятник", g.t - g.pend.t + C.pendulum.warn + C.pendulum.life, C.pendulum.life)   // Маятник: how long it swings yet
                : g.geysers != null && g.geysers.Count > 0 ? new EvRow("geyser", "Гейзеры", g.t - g.geysers[0].t + C.geyser.life, C.geyser.life)
                : g.spring != null ? new EvRow("hotspring", "Источник", g.t - g.spring.t + C.hotspring.life, C.hotspring.life)
                : g.vein != null && g.vein.end == null ? new EvRow("vein", "Жила " + JsNum.ToString(g.vein.left) + "/" + JsNum.ToString(C.vein.n), g.t - g.vein.t + C.vein.life, C.vein.life)
                : g.shaft != null && !g.shaft.end ? new EvRow("shaft", "Штольня " + JsNum.ToString(C.shaft.trips - g.shaft.trips) + "/" + JsNum.ToString(C.shaft.trips), g.t - g.shaft.t + C.shaft.life, C.shaft.life)   // Старая штольня: runs left, how long before it falls in
                : g.caravan != null && !g.caravan.end ? new EvRow("caravan", "Караван " + JsNum.ToString(g.caravan.total - g.caravan.knocked) + "/" + JsNum.ToString(g.caravan.total), g.t - g.caravan.t + g.caravan.D / C.caravan.speed, g.caravan.D / C.caravan.speed)   // Призрачный караван: bundles still on, how long before it is gone
                : g.dw != null && g.dw.st != "gone" ? (g.dw.st == "log" ? new EvRow("deadtree", "Ствол лежит", g.t - g.dw.stT + C.deadwood.log, C.deadwood.log) : new EvRow("deadtree", g.dw.st == "stand" ? "Сухостой " + JsNum.ToString(g.dw.hits) + "/" + JsNum.ToString(C.deadwood.hits) : "Сухостой падает", g.t - g.dw.t + C.deadwood.life, C.deadwood.life))   // Сухостой: blows so far and how long before it sinks back; how long the trunk lies
                : g.kch != null && (g.kch.st != "gone" || g.kch.now > 0) ? kchHud(g)   // Качели: how high it goes yet
                : g.krv != null && (g.krv.st != "gone" || g.krv.eaten) ? krvHud(g)   // Каравай: the line that is sung
                : g.trl != null && g.trl.st != "gone" ? trlHud(g)   // Вагонетки: which train, which branch
                : g.jst != null && (g.jst.st != "gone" || g.jst.won + g.jst.lost > 0 && g.jst.won < CONFIG.joust.score) ? jstHud(g)   // Призрачный турнир: whose passes
                : g.krs != null && (g.krs.st != "gone" || g.krs.laps >= CONFIG.carousel.laps) ? krsHud(g)   // Карусель на льду: which turn it is
                : g.sph != null && g.sph.st != "gone" ? sphHud(g)   // Каменный сфинкс: the riddle, how long he may think
                : g.swn != null && g.swn.st != "gone" ? swnHud(g)   // Царевна-лягушка: what to do next, how long she waits, how many the swans have struck
                : g.sundew != null && !T(g.sundew.end) ? new EvRow("sundew", "Росянка " + JsNum.ToString(g.sundew.ate) + "/" + JsNum.ToString(C.sundew.need), g.t - g.sundew.t + C.sundew.life, C.sundew.life)   // Росянка: foes it has had, how long before it withers
                : g.hut != null && g.hut.st != "go" && g.hut.st != "up" ? (g.hut.st == "come" ? new EvRow("hut", "Избушка идёт", g.t - g.hut.stT + C.hut.from / C.hut.pace, C.hut.from / C.hut.pace)
                    : g.hut.st == "stand" ? new EvRow("hut", "Избушка · пирожков " + JsNum.ToString(Sim.hutPies(g.hut)), g.t - g.hut.stT + C.hut.stand, C.hut.stand) : new EvRow("hut", "Пирожки готовы", g.t + (g.hut.st == "down" ? C.hut.sit : Math.Max(0, C.hut.sit - g.hut.stT)), C.hut.sit))   // Избушка на курьих ножках: how soon it is here, pies in its oven and how long it stands, how long it sits
                : g.bkh != null && g.bkh.st == "up" ? new EvRow("barkhan", "Бархан · " + JsNum.ToString(Math.Min(g.bkh.got, C.barkhan.need)) + "/" + JsNum.ToString(C.barkhan.need), g.t - g.bkh.t + C.barkhan.rise + C.barkhan.life, C.barkhan.life)   // Бархан: how many foes it has buried of those it needs, how long it stands
                : g.sman != null && (g.sman.st == "man" || g.sman.st == "up" || g.sman.st == "ball" && g.sman.run > 0 && (g.sman.q >= C.snowman.least || g.sman.idle < C.snowman.leave)) ? (g.sman.st == "man" ? new EvRow("snowman", "Снеговик · " + JsNum.ToString(g.sman.hits), g.t - g.sman.stT + smanK(C.snowman.dur, g.sman.q), smanK(C.snowman.dur, g.sman.q))
                    : g.sman.st == "up" || g.sman.q >= C.snowman.least && g.sman.idle > 0.4 ? new EvRow("snowman", "Снеговик встаёт", g.t + (g.sman.st == "up" ? C.snowman.up - g.sman.stT : C.snowman.leave + C.snowman.up - g.sman.idle), C.snowman.leave + C.snowman.up)
                    : new EvRow("snowman", "Снежный ком · " + JsNum.ToString(System.Math.Floor(g.sman.q * 100)) + "%", g.t + g.sman.q, 1))   // Снеговик: foes he has hit, how long he stays; how soon the ball left alone stands up; how big it is
                : g.anv != null && g.anv.st != "gone" ? (g.anv.st == "up" ? new EvRow("anvil", "Куй железо · " + JsNum.ToString(g.anv.step) + "/" + JsNum.ToString(C.anvil.need), g.t - g.anv.t + C.anvil.rise + C.anvil.hot, C.anvil.hot)   // Небесная кузня: blows on the iron, how long it stays hot
                    : new EvRow("anvil key", "Ключ готов", g.t + Math.Max(0, g.anv.left * C.anvil.quick - g.anv.bt), C.anvil.thanks * C.anvil.quick))
                : g.drake != null && g.drake.st != "gone" && g.drake.st != "lost" ? (g.drake.st == "egg" ? new EvRow("drake", "Драконье яйцо", g.t - g.drake.t + C.drake.life, C.drake.life)
                    : g.drake.st == "fly" ? new EvRow("drake", "Дракончик · " + JsNum.ToString(g.drake.hits), g.t - g.drake.stT + C.drake.dur, C.drake.dur) : new EvRow("drake", g.drake.fires > 0 ? "Яйцо греется у огня" : "Яйцо греется", g.t + System.Math.Max(0, C.drake.need - g.drake.heat), C.drake.need))   // Драконье яйцо: how long it lies yet; how long till it hatches in his hands alone; foes burnt, how long the dragon stays
                : g.samovar != null && g.samovar.st != "gone" ? (g.samovar.st == "cold" ? new EvRow("samovar", "Самовар · шишек " + JsNum.ToString(g.samovar.fed) + "/" + JsNum.ToString(C.samovar.cones), g.t - g.samovar.t + C.samovar.life, C.samovar.life)
                    : g.samovar.st == "tea" ? new EvRow("samovar", "Чай готов", g.t - g.samovar.stT + C.samovar.tea, C.samovar.tea)
                    : new EvRow("samovar", "Самовар кипит · " + JsNum.ToString(g.samovar.hits), g.t - g.samovar.stT + (g.samovar.st == "boil" ? C.samovar.boil : C.samovar.boil + C.samovar.whistle), C.samovar.boil + (g.samovar.st == "boil" ? 0 : C.samovar.whistle)))   // Самовар: cones it has had, how long before it goes cold; foes scalded; how long the tea stays hot
                : g.rick != null && !T(g.rick.end) ? (g.rick.lit ? new EvRow("rick", "Скирда горит · " + JsNum.ToString(g.rick.@set), g.t - g.rick.litT + C.rick.burn, C.rick.burn) : new EvRow("rick", "Скирда", g.t - g.rick.t + C.rick.life, C.rick.life))   // Скирда: how long it stands, or how long it burns and how many it set alight
                : g.lshade != null && !g.lshade.end ? new EvRow("longshade", "Долгая тень · " + JsNum.ToString(g.lshade.held), g.t - g.lshade.t + C.longshade.dur, C.longshade.dur)   // Долгая тень: how long the sun stays on the rim, walkers held
                : g.plough != null && g.plough.end == null ? (g.plough.held ? new EvRow("plough", "Соха · колец " + JsNum.ToString(g.plough.rings), g.t - g.plough.ht + C.plough.dur, C.plough.dur) : new EvRow("plough", "Соха ждёт", g.t - g.plough.t + C.plough.wait, C.plough.wait))   // Обережная борозда: how long it waits, how long it ploughs yet
                : g.saw != null && g.saw.st == "up" ? new EvRow("seesaw", "Подброшено " + JsNum.ToString(Math.Min(g.saw.thrown, C.seesaw.need)) + "/" + JsNum.ToString(C.seesaw.need), g.t - g.saw.t + C.seesaw.rise + C.seesaw.life, C.seesaw.life)   // Подкидная доска: foes thrown of those it needs, how long it holds together
                : g.sail != null && g.sail.end == null ? (g.sail.ride ? new EvRow("sail", "Ладья", g.t - g.sail.rt + C.sail.ride, C.sail.ride) : new EvRow("sail", "Ладья ждёт", g.t - g.sail.t + C.sail.wait, C.sail.wait))
                : g.chalk != null ? new EvRow("chalk", "Меловой круг", g.t + g.chalk.t, C.props.chalk.t)   // Обережный мел: how long the circle holds yet
                : g.cache != null ? new EvRow("cache", "Тайник", g.t + g.cache.t, C.props.key.t)   // Ржавый ключ: how long the cache waits yet
                : g.sman != null && g.sman.st == "ball" ? new EvRow("snowman", "Снежный ком", g.t - g.sman.idle + C.snowman.life, C.snowman.life)   // Снеговик: a ball nobody rolls: how long it lies yet; gives way to all the rest
                : moonHud(g) ?? closeHud(g) ?? forkHud(g) ?? (g.chinaGlow > 0 ? chinaBar(g) : null) ?? (g.rub != null ? insideBar(g) : null) ?? (g.daisy != null ? daisyBar(g) : null) ?? (g.slumber != null ? slumberBar(g) : null) ?? (g.eagle != null ? eagleBar(g) : null) ?? (g.guest != null ? guestBar(g) : null) ?? (g.rooster != null ? dawnBar(g) : null) ?? (g.crane != null ? craneBar(g) : null) ?? (g.sneeze != null ? sneezeBar(g) : null) ?? (g.depart != null ? departBar(g) : null) ?? beltHud(g, true) ?? apartHud(g, true) ?? griefHud(g);   // Распутье, last of all
            Show(evbar, ev != null);
            if (ev == null) return;
            double left = Math.Max(0, ev.end - g.t);
            evText.text = double.IsNaN(ev.end) || ev.name.EndsWith("%") ? ev.name : ev.name + " · " + JsNum.ToString(Math.Ceiling(left)) + " с";
            if (ev.id != evShown)
            {
                evShown = ev.id;
                var col = Col(EV_COL.TryGetValue(ev.id, out var c) ? c : EV_COL["tide"]);
                evText.style.color = col;
                evFill.style.backgroundColor = col; evWrap.style.borderTopColor = col; evWrap.style.borderBottomColor = col; evWrap.style.borderLeftColor = col; evWrap.style.borderRightColor = col;
            }
            Width(evFill, double.IsNaN(ev.end) ? 1 : Math.Min(1, left / ev.dur));
        }
        static Color Col(string hex) => ColorUtility.TryParseHtmlString(hex, out var c) ? c : Color.white;

        // Испытание «Тесный круг»: how soon the dusk closes in, how long it is closing yet
        static readonly JsMap<string> SPH_Q = new JsMap<string> { ["most"] = "Кого сразил больше?", ["least"] = "Кого сразил меньше?", ["tough"] = "Кто крепче всех?", ["quick"] = "Кто быстрее всех?", ["bite"] = "Кто бьёт больнее?" };
        static EvRow kchHud(Game g)   // Качели: how high it goes yet
        {
            var C = Config.CONFIG.swing; var S = g.kch;
            if (S.st == "up" || S.st == "wait") return new EvRow("swing", "Взойди на качели", g.t + (S.st == "up" ? C.life : C.life - S.t), C.life);
            if (S.st == "ride") return S.top ? new EvRow("swing hot", "Ещё мах!", g.t + C.most - S.rt, C.most) : new EvRow("swing", "Размах: " + JsNum.ToString(S.q) + " из " + JsNum.ToString(C.need), g.t + C.most - S.rt, C.most);
            return new EvRow("swing hot", S.st == "sun" ? "Солнышко!" : "Ударов: " + JsNum.ToString(S.now), g.t + 1, 1);
        }
        static readonly string[] KRV_LINE = { "Вышины: беги!", "Нижины: замри!", "Ширины: беги к ним!", "Ужины: к хлебу!" };
        static EvRow krvHud(Game g)   // Каравай: which line is sung and what to do
        {
            var C = Config.CONFIG.karavay; var R = g.krv; int k = (int)R.order[(int)R.i];
            if (R.st == "up" || R.st == "wait") return new EvRow("karavay", "Подойди к караваю", g.t + (R.st == "up" ? C.life : C.life - R.t), C.life);
            if (R.st == "call") return new EvRow("karavay", "Берутся за руки", g.t + C.call - R.t, C.call);
            if (R.st == "pick") return new EvRow("karavay hot", "Кого хочешь, выбирай!", g.t + C.pick - R.t, C.pick);
            if (R.st == "song") return R.t < C.cue ? new EvRow("karavay hot", KRV_LINE[k], g.t + C.cue - R.t, C.cue) : new EvRow("karavay", R.ok ? "В лад!" : "Не в лад", g.t + 1, 1);
            return new EvRow("karavay", "В лад: " + JsNum.ToString(R.got) + " из 4", g.t + 1, 1);
        }
        static EvRow trlHud(Game g)   // Вагонетки: which train, which branch, how many it has struck
        {
            var C = Config.CONFIG.trolley; var M = g.trl; string way = M.side < 0 ? "левой" : "правой";
            if (M.st == "up") return new EvRow("trolley", "Вагонетки!", g.t - M.stT + C.rise, C.rise);
            if (M.st == "calm") return new EvRow("trolley", "Состав " + JsNum.ToString(M.k + 1) + " из " + JsNum.ToString(C.trains), g.t - M.stT + C.calm + C.warn, C.calm + C.warn);
            if (M.st == "warn") return new EvRow("trolley hot", "Едет по " + way + " ветке!", g.t - M.stT + C.warn, C.calm + C.warn);
            if (M.st == "go") return new EvRow("trolley hot", M.now > 0 ? "Сбито врагов: " + JsNum.ToString(M.now) : "Едет по " + way + " ветке!", g.t + 1, 1);
            return new EvRow("trolley", M.sum > 0 ? "Руда высыпалась!" : "Вагонетка отцепилась!", g.t + 1, 1);
        }
        static EvRow jstHud(Game g)   // Призрачный турнир: what to do, whose passes
        {
            var C = Config.CONFIG.joust; var M = g.jst; string n = " " + JsNum.ToString(M.won) + ":" + JsNum.ToString(M.lost);
            if (M.st == "up") return new EvRow("joust", "Призрачный турнир!", g.t - M.stT + C.rise, C.rise);
            if (M.st == "call") return new EvRow("joust", "Садись на коня", M.till, C.wait);
            if (M.st == "win") return new EvRow("joust", "Конь твой: топчи!", M.till, M.lost > 0 ? C.keep : C.clean);
            if (M.st == "gone") return new EvRow("joust hot", M.lost >= C.score ? "Рыцарь победил" : "Конь ускакал", g.t + 1, 1);
            if (M.st == "turn") return new EvRow("joust", "К другому флагу" + n, g.t + 1, 1);
            if (M.st == "run" && M.met) return new EvRow(M.last > 0 ? "joust" : "joust hot", (M.last > 0 ? "Удар!" : M.last < 0 ? "Копьё в тебя!" : "Мимо!") + n, g.t + 1, 1);
            return new EvRow("joust hot", "Скачи навстречу" + n, g.t + 1, 1);
        }
        static EvRow krsHud(Game g)   // Карусель на льду: what to do, which turn it is; how many the sledge has struck
        {
            var C = Config.CONFIG.carousel; var k = g.krs;
            if (k.st == "up") return new EvRow("carousel", "Карусель на льду!", g.t - k.stT + C.rise, C.rise);
            if (k.st == "stand") return new EvRow("carousel", k.touch < 0 ? "Беги, толкай жердь" : "Карусель: круг " + JsNum.ToString(k.laps + 1) + "/" + JsNum.ToString(C.laps), k.till, C.life);
            if (k.st == "loose") return new EvRow("carousel hot", "Сани срываются!", g.t + 1, 1);
            return new EvRow("carousel", "Сани сбили " + JsNum.ToString(k.got), g.t + 1, 1);
        }
        static EvRow sphHud(Game g)
        {
            var C = Config.CONFIG.sphinx; var k = g.sph;
            if (k.st == "ask") return new EvRow("sphinx", SPH_Q[k.q], g.t - k.stT + C.think, C.think);
            if (k.st == "yes") return new EvRow("sphinx yes", "Верно! " + JsNum.ToString(k.got) + "/" + JsNum.ToString(C.riddles), g.t - k.stT + C.nod, C.nod);
            if (k.st == "no") return new EvRow("sphinx no", "Неверно! Берегись", g.t - k.stT + C.paw.warn, C.paw.warn);
            return new EvRow("sphinx", k.st == "bow" ? "Сфинкс доволен" : "Сфинкс встаёт", g.t - k.stT + (k.st == "bow" ? C.bow : C.rise), k.st == "bow" ? C.bow : C.rise);
        }
        static EvRow swnHud(Game g)
        {
            var C = Config.CONFIG.swans; var k = g.swn;
            if (k.st == "sit") return new EvRow("swans", k.has ? "Отнеси стрелу лягушке" : k.down ? "Подбери стрелу" : "Летит стрела", g.t - k.t + C.rise + C.life, C.life);
            double all = C.beat * C.waves + C.bow, left = k.st == "turn" ? all : k.st == "dance" ? all - k.stT : C.bow - k.stT;
            return new EvRow("swans", "Лебеди сбили " + JsNum.ToString(k.hits) + "/" + JsNum.ToString(C.need), g.t + left, all);
        }
        static EvRow closeHud(Game g)
        {
            if (!(g.closeR > 0)) return null;
            var N = closeRing(g.t).next;
            if (N == null) return null;
            return N.warn ? new EvRow("closing", "Сумрак сомкнётся", g.t + N.left, CONFIG.closing.warn) : new EvRow("closing", "Сумрак смыкается", g.t + N.left, CONFIG.closing.shrink);
        }
        // Посуда к счастью: how lucky he is, and for how long
        static EvRow sneezeBar(Game g)   // Чих к правде: how long till he sneezes, then how many foes have sneezed after him
        {
            var C = CONFIG.omen.sneeze; var k = g.sneeze;
            if (k.st == "itch") return new EvRow("sneeze", "Сейчас чихнёшь", g.t - k.t + C.itch, C.itch);
            return k.id > 0 && (k.live > 0 || k.st == "blow") ? new EvRow("sneeze all", $"Чихают · {k.n}", g.t + Math.Max(0, k.got - k.n) * C.itch / Math.Max(1, k.got), C.itch) : null;
        }

        static readonly string[] DSY_NAME = { "Любит", "Не любит", "Плюнет", "Поцелует", "К сердцу прижмёт", "К чёрту пошлёт" };
        static EvRow insideBar(Game g)   // Рубаха наизнанку: how long it is inside out yet, and the cuffs he has had
        {
            var C = CONFIG.omen.inside; var k = g.rub;
            if (k.st == "turn") return new EvRow("inside", "Быть битому!", g.t + JsMath.Max(0.05, C.turn - k.t), C.turn);
            if (k.st == "on") return new EvRow(k.n < C.due && k.t > C.on * 0.4 ? "inside hot" : "inside", k.n >= C.due ? "Тумаков: " + JsNum.ToString(k.n) : k.n > 0 ? "Тумаков: " + JsNum.ToString(k.n) + " из " + JsNum.ToString(C.due) : "Лезь под тумаки!", g.t + JsMath.Max(0.05, C.on - k.t), C.on);
            return null;
        }
        static EvRow daisyBar(Game g)   // Любит, не любит: the word that is up now, and how many petals are left
        {
            var C = CONFIG.omen.daisy; var k = g.daisy; int w = k.n > 0 ? (int)(k.n - 1) % 6 : -1;
            if (k.st == "grow" || k.st == "pick" && w < 0) return new EvRow("daisy", "Ромашка: беги и гадай", g.t + k.N, k.N);
            if (k.st == "pick") return new EvRow(w == 3 || w == 5 ? "daisy hot" : "daisy", $"{DSY_NAME[w]}? Замри!", g.t + k.N - k.n, k.N);
            if (k.st == "last") return new EvRow("daisy hot", $"Последний: {DSY_NAME[w].ToLowerInvariant()}", g.t + JsMath.Max(0.05, C.last - k.t), C.last);
            if (k.st == "hug") return new EvRow("daisy hot", "К сердцу прижмёт!", g.t + JsMath.Max(0.05, C.hug.t - k.t), C.hug.t);
            return null;
        }
        static EvRow slumberBar(Game g)   // Летал во сне: about to drop off; how many are under the way, and how long he will sleep; how many are trampled
        {
            var C = CONFIG.omen.slumber; var k = g.slumber;
            if (k.st == "yawn") return new EvRow("slumber", "Глаза слипаются…", g.t + JsMath.Max(0.05, C.yawn - k.t), C.yawn);
            if (k.st == "dream") return new EvRow("slumber", k.on > 0 ? $"Летишь · внизу {k.on}" : "Лети над врагами", g.t + C.t - k.t, C.t);
            if (k.st == "rise") return new EvRow("slumber hot", "Сон сбывается!", g.t + C.rise - k.t, C.rise);
            if (k.st == "walk") return new EvRow("slumber hot", $"Растоптано {k.n}", g.t + k.px.Count - k.gi, k.px.Count);
            return null;
        }
        static EvRow eagleBar(Game g)   // Орёл или решка: which side is up and for how long, how many stoops to go, how many are in the cage
        {
            var C = CONFIG.omen.eagle; var k = g.eagle;
            if (k.st == "drop") return new EvRow("eagle", "Монета падает", g.t + C.air - k.t, C.air);
            if (k.st == "spin")
            {
                bool side = Sim.eglSide(k, C) > 0; double P = C.side + C.flip, u = k.t % P, left = u < C.side ? C.side - u : C.side;
                return new EvRow(side ? "eagle tail" : "eagle hot", k.row > 0 && k.last == (side ? 1 : 0) ? $"{(side ? "Решка" : "Орёл")} · {k.row + 1}-й раз" : side ? "Сейчас решка" : "Сейчас орёл", g.t + left, C.side);
            }
            if (k.st == "bird") return new EvRow("eagle hot", $"Орёл бьёт · ещё {k.left}", g.t + k.left, JsMath.Round(C.bird.n * k.f));
            if (k.st == "fall") return new EvRow("eagle tail", "Клетка падает!", g.t + C.cage.fall - k.t, C.cage.fall);
            if (k.st == "rest") return null;
            int n = 0; foreach (var e in g.enemies) if (!e.dead && e.eglC == k.id) n++;
            double hold = C.cage.hold * (k.f < 1 ? C.weak : 1);
            return new EvRow("eagle hot", $"В клетке {n}", g.t + (k.st == "cage" ? hold - k.t : 0.1), hold);
        }
        static EvRow guestBar(Game g)   // Упала вилка: what hangs and how many are under it, whom it holds, the guest and what he has left
        {
            var C = CONFIG.omen.guest; var k = g.guest; string name = k.i == 0 ? "Вилка" : k.i == 1 ? "Ложка" : "Нож";
            if (k.st == "hang") { int n = Sim.gstUnder(g, k, C, 0).Count; return new EvRow(k.t < C.ready ? "guest" : "guest hot", k.t < C.ready ? $"{name} над полем" : n > 7 ? $"Стой! Под тенью {n}" : n > 2 ? $"Сбегаются: {n}" : "Веди тень к врагам", g.t + C.hang - k.t, C.hang); }
            if (k.st == "fall") return new EvRow("guest hot", $"{name} падает!", g.t + 1, 1);
            if (k.st == "lie" || k.st == "lift") return new EvRow("guest", $"{name} · попал{(k.i == 2 ? "" : "а")} в {k.hits}", g.t + (k.st == "lie" ? C.lie - k.t : 0) + C.lift, C.lie + C.lift);
            if (k.st == "come") return new EvRow("guest hot", "Гость идёт!", g.t + C.hand.wait - k.t, C.hand.wait);
            if (k.st == "sweep") return new EvRow("guest hot", $"Сметено {k.swept}", g.t + 1, 1);
            return k.cake != null ? new EvRow("guest cake", "Пряник от гостя", g.t + C.cake.t - k.cake.t, C.cake.t) : null;
        }
        static EvRow dawnBar(Game g)   // Третьи петухи: is he in the light, how long till the third crow, how many the flood has struck
        {
            var C = CONFIG.omen.rooster; var k = g.rooster; double all = C.rise + C.gap * 2;
            if (k.st == "crow") return new EvRow(k.on ? "dawn on" : "dawn", k.on ? $"На свету · крик {k.n}/3" : k.n > 0 ? "Беги на свет!" : "Скоро петух", g.t - k.t + all, all);
            return k.st == "flood" || k.st == "noon" ? new EvRow("dawn on", $"Заря · {k.hits}", g.t + 1, 1) : null;
        }
        static EvRow craneBar(Game g)   // Журавлиный клин: how long before they are gone, how long they wheel yet
        {
            var C = CONFIG.omen.crane; var k = g.crane; double far = (C.pass.from * 2 + 100) / C.pass.speed;
            if (k.st == "fly") return new EvRow("crane", "Летят журавли", g.t - k.t + far, far);
            return k.st == "wheel" ? new EvRow("crane wheel", $"Колесо · {k.n}", g.t - k.t + C.wheel.t + C.wheel.join, C.wheel.t + C.wheel.join) : null;
        }
        static EvRow departBar(Game g)   // Присядем на дорожку: how far along the road he is, then how long its milestones give him strength
        {
            var C = CONFIG.omen.depart; var k = g.depart;
            if (k.st == "go" && k.n < C.posts)
            {
                bool near = k.best - JsMath.Hypot(g.hero.x - k.x, g.hero.y - k.y) > C.back * 0.35;
                return new EvRow("depart" + (near ? " back" : ""), near ? "Не возвращайся!" : $"Верста {k.n} из {C.posts}", g.t - k.t + C.go, C.go);
            }
            return g.depGlow > 0 ? new EvRow("depart", $"Дорога +{JsMath.Round(g.depMight * 100)}%", g.t + g.depGlow, C.glow) : null;
        }
        static EvRow chinaBar(Game g) => new EvRow("china", $"Счастье +{JsMath.Round(g.chinaLuck * 100)}%", g.t + g.chinaGlow, CONFIG.omen.china.t);
        // Распутье: how long the sword's strength or the heart's weakness lasts, or the stone stands yet
        static EvRow forkHud(Game g)
        {
            var F = CONFIG.omen.fork; var k = g.fork;
            return g.forkMight > 0 ? new EvRow("fork might", "Дорога меча", g.t + g.forkMight, F.might.t) : g.forkWeak > 0 ? new EvRow("fork mend", "Удары слабее", g.t + g.forkWeak, F.mend.t)
                : k != null && k.got < 0 && k.t < F.life - F.sink ? new EvRow("fork", "Распутье", g.t - k.t + F.life - F.sink, F.life - F.sink) : null;
        }
        // Испытание «Дырявый пояс»: while a weapon works loose, lies on the ground (seconds till it comes home by itself) and,
        // last of all the rows (`rest`), how long the rested one strikes faster
        // Потешные огни: how many stare, of the dozen it takes for the Firebird; how long she flies
        static EvRow leagueBar(Game g)   // Сапоги-скороходы: how far the row has got, and how long they last
        {
            var C = CONFIG.props.league; var L = g.league; double n = L.row % C.seven; bool big = n == C.seven - 1;
            if (L.st == "solo") return new EvRow("league solo", "Сапоги бегут сами", g.t, 1);
            return new EvRow(big ? "league big" : "league", big ? "Семимильный шаг!" : $"Сапоги · шаг {n}/{C.seven}", g.t + L.left, C.t);
        }
        static EvRow kasBar(Game g)   // Горшочек каши: how long the one that boils longest has left; done, and in its last seconds, the row says so
        {
            var C = CONFIG.props.kasha; KasPot k = null; foreach (var o in g.kas) if (o.st == "boil" && (k == null || o.t > k.t)) k = o;
            double left = C.t - k.t; bool late = left < C.late, ripe = k.t >= C.t * C.ripe;
            return new EvRow(late ? "kasha late" : ripe ? "kasha ready" : "kasha", late ? "Сейчас убежит!" : ripe ? "Каша поспела" : "Горшочек варит", g.t + left, C.t);
        }
        static EvRow muhBar(Game g)   // Мухобойка: whose head the fly is after, how many were under the last blow, how long it goes yet
        {
            var P = g.muh; var C = CONFIG.props.swatter; bool held = P.bait && P.st == "sit" && P.t >= C.self - C.@lock;
            return new EvRow(held ? "swatter hot" : P.told ? "swatter few" : "swatter", held ? "Отскочи!" : P.bait ? "Муха на тебе, стой!" : P.n > 0 ? $"Под ударом: {(int)P.last}" : "Мухобойка", g.t + Math.Max(0, P.left), C.t);
        }
        static EvRow emlBar(Game g)   // Емелина печь: how many it has run over, how hot it is, how long it goes yet
        {
            var P = g.eml; var C = CONFIG.props.emelya; int W = C.wish.Length; double n = P.w < W ? C.wish[(int)P.w] : C.wish[W - 1] + C.next * (P.w - W + 1);
            return P.st == "rise" ? new EvRow("emelya", "Емелина печь", g.t + C.up - P.t, C.up) : new EvRow(P.hot ? "emelya ready" : P.told ? "emelya few" : "emelya", $"{(P.hot ? "Жарко! Дави" : "Дави толпу")} · {(int)P.n}/{(int)n}", g.t + C.t - P.t, C.t);
        }
        static EvRow kosBar(Game g)   // Кощеев ларец: what to do now, how many deaths are on the needle, how long there is for it
        {
            var D = g.kos; var C = CONFIG.props.koschei; int n = D.L.Count;
            return D.st == "chest" ? new EvRow("koschei", "Кощеев ларец", g.t + C.up - D.t, C.up) : D.st == "hare" ? new EvRow(D.t > C.hare.t - C.hare.late ? "koschei few" : "koschei", $"Лови зайца · {n}", g.t + C.hare.t - D.t, C.hare.t)
                : D.st == "duck" ? new EvRow("koschei", $"Беги под утку · {n}", g.t + C.duck.t - D.t, C.duck.t) : D.st == "egg" ? new EvRow("koschei ready", $"Лови яйцо · {n}", g.t + C.egg.fall - D.t, C.egg.fall)
                : D.st == "lie" ? new EvRow("koschei few", $"Подбери иглу · {n}", g.t + C.egg.lie - D.t, C.egg.lie) : new EvRow("koschei ready", $"Ломай иглу · {n}", g.t + C.bend - D.t, C.bend);
        }
        static EvRow btrBar(Game g)   // Тридцать три богатыря: how many of them are left, how long they march
        {
            var D = g.btr; var C = CONFIG.props.knights;
            return D.st == "end" ? new EvRow("knights ready", "Богатыри уходят волной", g.t + C.end - D.t, C.end) : new EvRow(D.L.Count + D.@out <= C.few ? "knights few" : "knights", $"Богатыри · {D.L.Count + D.@out}", g.t + C.t - D.t, C.t);
        }
        static EvRow dvoBar(Game g)   // Двое из сумы: how many this pair has struck, how long they play
        {
            var D = g.dvo; double w = CONFIG.props.suma.end.wind;
            return D.st == "end" ? new EvRow("suma ready", "Двое, в суму!", g.t + w - D.t, w) : new EvRow("suma", D.hit > 0 ? $"Двое из сумы · {D.hit}" : "Двое из сумы", g.t + D.T - (D.st == "play" ? D.t : 0), D.T);
        }
        static EvRow mlkBar(Game g)   // Крынка молока: how much is left in the jug; then how many the river has carried off and how long it runs; enough of them, and it is being churned
        {
            var C = CONFIG.props.milk; var k = g.mlks.Find(o => o.st == "pour"); if (k == null) foreach (var o in g.mlks) if (o.st != "dry" && (k == null || o.id > k.id)) k = o;
            bool full = k.n >= C.need;
            if (k.st == "pour") return new EvRow("milk", k.n > 0 ? $"Молоко льётся · {k.n}" : "Молоко льётся", g.t + (1 - k.L / k.len) * C.lay, C.lay);
            if (k.st == "butter") return new EvRow("milk ready", "Сбили масло!", g.t + C.butter.t - k.t, C.butter.t);
            return new EvRow(full ? "milk ready" : "milk", full ? $"Сбивается масло · {k.n}" : $"Молочная река · {k.n}/{C.need}", g.t + C.t - k.t, C.t);
        }
        static EvRow kasMightBar(Game g) => new EvRow("kasha ready", "Сила от каши", g.t + g.kasMight, CONFIG.props.kasha.strong);   // …and how long the strength lasts
        static EvRow sauBar(Game g)   // Яблочко на блюдечке: how many it has struck of those it takes to ripen; how long the saucer lasts
        {
            var C = CONFIG.props.saucer; var k = g.sau; double left = k.st == "bite" ? 0 : k.left;
            return new EvRow(k.ripe ? "saucer ready" : "saucer", k.ripe ? $"Наливное · {k.n}" : $"Яблочко · {k.n}/{C.need}", g.t + left, C.t);
        }
        static EvRow turnipBar(Game g)   // Репка: how many pull it, of those it takes; how long they have the strength for it
        {
            var C = CONFIG.props.turnip; var k = g.turnip; int n = k.row.Count;
            if (k.st == "grow") return new EvRow("turnip", "Репка растёт", g.t + C.grow - k.t, C.grow);
            return n >= C.need ? new EvRow("turnip ready", $"Берись за хвост! {n}", g.t + C.t - k.t, C.t) : new EvRow("turnip", $"Тянут репку · {n}/{C.need}", g.t + C.t - k.t, C.t);
        }
        static EvRow clothBar(Game g)   // Скатерть-самобранка: how much is laid, how many sit, how many have eaten their fill
        {
            var C = CONFIG.props.cloth; var k = g.cloth;
            if (k.st == "lay") return new EvRow("cloth", "Беги: скатерть стелется", g.t + C.lay * Math.Max(0, 1 - k.L / C.len), C.lay);
            if (k.st == "feast") return new EvRow("cloth", $"Гостей {k.seats.FindAll(S => S.e != 0).Count} · сыты {k.fed}/{C.need}", g.t + C.t - k.t, C.t);
            return new EvRow("cloth tie", $"В узле {k.got}", g.t, 1);
        }
        static EvRow organBar(Game g)   // Хрустальный орган: notes caught, how long the tune goes on yet
        {
            var C = CONFIG.organ; var o = g.organ; double len = o.tune.Count, dur = len * o.beat + (C.len - C.mouth) / C.speed;
            if (o.st == "coda") return new EvRow(o.full ? "organ full" : "organ", o.full ? "Ни одной мимо!" : $"Поймано {o.got} из {len}", g.t + C.coda - o.stT, C.coda);
            return new EvRow("organ", $"Лови ноты · {o.got}/{len}", g.t + dur - (o.st == "play" ? o.stT : 0), dur);
        }
        static EvRow fernBar(Game g)   // Цвет папоротника: how many the ferns have caught; looking back, the warning
        {
            var C = CONFIG.props.fern; var F = g.fern;
            return new EvRow(F.back > 0 ? "fern bad" : "fern", F.back > 0 ? "Не оглядывайся!" : F.n < C.need ? $"Папоротник {F.n}/{C.need}" : $"Папоротник · {F.n}", g.t + C.t - F.t, C.t);
        }
        static EvRow saluteBar(Game g)
        {
            var C = CONFIG.props.salute; var row = g.salRows.Find(r => r.lit) ?? g.salRows[0]; var last = row.pts[row.pts.Count - 1]; double all = last.d / C.cord + C.rise + C.fall;
            if (row.bird != null) return new EvRow("salute bird", "Жар-птица", g.t + (row.bird.end > 0 ? row.bird.end : C.bird.away + Math.Max(0, row.bird.i + 1) * C.gap / C.bird.speed), C.bird.away + C.n * C.gap / C.bird.speed);
            return new EvRow("salute", row.seen < C.need && row.pts.Count >= C.n ? $"Зрители {row.seen}/{C.need}" : $"Зрители · {row.seen}", g.t + Math.Max(0, last.t < 0 ? (last.d - row.at) / C.cord + C.rise + C.fall : C.rise + C.fall - last.t), all);
        }
        // Испытание «Горе верёвочкой»: the row, last of all: how long till it is on his neck; and while it sits there, how much of the ring is run
        static EvRow griefHud(Game g)
        {
            var w = g.grief; var C = CONFIG.grief;
            if (w == null || (w.st != "haul" && w.st != "neck")) return null;
            if (w.st == "neck") { double q = Math.Min(1, Math.Abs(w.acc) / Sim.griefNeed(w)); return new EvRow("grief up", $"Горе на шее, кружись: {Math.Floor(q * 100)}%", g.t + q, 1); }
            bool near = w.rope < C.rope * 0.5;
            return new EvRow(near ? "grief near" : "grief", near ? "Пробеги кругом!" : "Горе лезет к тебе", g.t + (w.rope - C.grab) * C.haul / C.rope, C.haul);
        }
        // Испытание «Душа нараспашку»: the row while the soul is out: the sparks it has, the seconds till he freezes; last of all the rows (`rest`), what
        // the sparks left behind cost him
        static EvRow apartHud(Game g, bool rest)
        {
            var w = g.apart; var C = CONFIG.apart;
            if (rest) return w == null && g.apartLack > 0 ? new EvRow("apart lack", $"Не хватает искр: {g.apartLack}", g.apartT, C.every) : null;
            if (w == null) return null;
            if (w.st == "open") return new EvRow("apart", "Душа рвётся на волю", g.t - w.t + C.open, C.open);
            return w.t > C.cold ? new EvRow("apart cold", "Холодно без души!", g.t, 1) : T(w.all) ? new EvRow("apart all", "Душа цела: к черте!", g.t - w.t + C.cold, C.cold) : new EvRow("apart", $"Искры души {w.got}/{C.n}", g.t - w.t + C.cold, C.cold);
        }
        // Испытание «Чёт и нечет»: the row while the dice tumble and till the lit tiles burn
        static EvRow oddHud(Game g)
        {
            var w = g.odd; var C = CONFIG.odd;
            if (w == null) return null;
            if (w.st == "roll") return new EvRow("odd", "Чёт или нечет?", g.t - w.t + C.roll, C.roll);
            string who = w.k != 0 ? "odd moon" : "odd sun"; bool second = w.warn == C.second;
            return w.st == "burn" ? new EvRow(who, w.k != 0 ? "Луны горят!" : "Солнца горят!", g.t - w.t + C.burn, C.burn)
                : new EvRow(who, w.more ? "Дубль! Прочь с солнц" : second ? "А теперь прочь с лун!" : w.k != 0 ? "Нечет! Прочь с луны" : "Чёт! Прочь с солнца", g.t - w.t + w.warn, w.warn);
        }
        // Испытание «Спящий великан»: the row while he stirs (seconds till the ground leans) and while all roll
        static EvRow giantHud(Game g)
        {
            var G = g.giant; var C = CONFIG.giant;
            if (G == null || G.st == "doze") return null;
            return G.st == "warn" ? new EvRow(G.set ? "giant set" : "giant", G.set ? "Отойди с лощины!" : "Великан ворочается", g.t - G.t + C.warn, C.warn) : new EvRow("giant lean", "Все катятся!", g.t - G.t + C.lean, C.lean);
        }
        static EvRow beltHud(Game g, bool rest)
        {
            var C = CONFIG.belt; var b = g.belt;
            if (rest) { double q = 0; foreach (var w in g.weapons) if (w.eagerT > q) q = w.eagerT; return q > 0 ? new EvRow("belt eager", "Бьёт чаще", g.t + q, C.eager) : null; }
            if (b == null || b.st == "home") return null;
            double wait = g.weapons.Count > 0 ? C.wait : C.alone;
            return b.st == "slip" ? new EvRow("belt", "Пояс расползается", g.t + Math.Max(0, C.slip - b.t), C.slip) : new EvRow("belt lost", "Подбери оружие", g.t + wait - (b.st == "lie" ? b.t : 0), wait);
        }
        // Испытание «Чехарда»: while a row of them is about: they line up, they come, they lie in a heap
        static readonly string[] CUF_NAMES = { "Камень! Лови ножницы", "Ножницы! Лови бумагу", "Бумага! Лови камни" };
        static readonly string[] WrmSay = { "Мороз", "Холодно", "Тепло", "Горячо", "Жарко" };
        static EvRow pnkHud(Game g)   // «Займи пенёк»: which round, and what to do
        {
            var R = g.pnk; var C = CONFIG.pnk; int n = C.N.Length;
            if (g.pnkCrown > g.t) return new EvRow("pnk win", "Король пеньков", g.pnkCrown, C.crown);
            if (R == null || R.st == "king") return null;
            if (R.st == "lost") return new EvRow("pnk out", "Лишний!", g.t + C.jeer - R.t, C.jeer);
            if (R.st == "rush") return new EvRow("pnk sit", "Садись!", g.t + C.rush - R.t, C.rush);
            if (R.st == "won") return new EvRow("pnk win", "Место за тобой", g.t + C.breath - R.t, C.breath);
            return new EvRow("pnk", $"Круг {(int)R.r + 1} из {n}: жди тишины", double.NaN, 0);   // how long the tune is, nobody knows
        }
        static EvRow wrmHud(Game g)   // «Холодно — горячо»: how warm it is, and how long he may look
        {
            var R = g.wrm; var C = CONFIG.wrm;
            if (g.wrmHot > g.t) return new EvRow("wrm b4", "Тепло с тобой", g.wrmHot, C.thaw);
            if (g.wrmIce > g.t) return new EvRow("wrm b0", "Замёрз", g.wrmIce, C.numb);
            if (R == null || R.st == "out" || R.st == "ice") return null;
            if (R.st == "hide") return new EvRow("wrm", "Жар-камень прячется", g.t + C.hide - R.t, C.hide);
            return new EvRow("wrm b" + (int)R.b, WrmSay[(int)R.b], g.t + C.time - R.t, C.time);
        }
        static EvRow kntHud(Game g)   // «Кто кого перетянет»: what to do now; how much of the ground is his
        {
            var R = g.knt; var C = CONFIG.knt;
            if (R == null) return null;
            double q = R.st == "won" || R.st == "lie" ? 1 : R.st == "lost" ? 0 : Math.Max(0, Math.Min(1, (R.A - C.pool - C.edge) / (2 * (C.half - C.pool - C.edge)))); bool cue = R.st == "cue" || R.st == "heave" && R.t < C.late;
            string say = R.st == "call" ? "Хватай канат!" : q == 1 ? "Перетянул!" : R.st == "lost" ? "Плюх! В луже" : cue ? "И-и-и… К луже!" : R.st == "sit" ? "Сели! Тяни!" : R.st == "heave" ? "Раз! Упирайся!" : "Тяни от лужи!";
            return new EvRow(cue || R.st == "heave" || R.st == "lost" ? "knt hot" : "knt", $"{say} {Math.Floor(q * 100 + 0.5)}%", g.t + q, 1);
        }
        static EvRow cufHud(Game g)   // «Цу-е-фа»
        {
            var M = g.cuf; var C = CONFIG.cuf;
            if (M == null) return null;
            if (M.st == "call") return new EvRow("cuf", "Цу-е-фа…", g.t - M.t + C.call, C.call);
            if (M.st == "play") { bool hot = M.t > C.play - C.warn; return new EvRow(hot ? "cuf hot" : "cuf", hot ? $"Скорее! Осталось {M.need - M.n}" : CUF_NAMES[(int)M.k], g.t - M.t + C.play, C.play); }
            return new EvRow(M.st == "win" ? "cuf" : "cuf hot", M.st == "win" ? "Щелбан толпе!" : "Щелбан тебе!", g.t - M.t + C.aim + C.gone, C.aim + C.gone);
        }
        static EvRow hedgeHud(Game g)   // «Живая изгородь»
        {
            var M = g.hdg; var C = CONFIG.hedge;
            if (M == null) return null;
            if (M.st == "up") { bool hot = M.t > C.stay - C.warn; return new EvRow(hot ? "hedge hot" : "hedge", hot ? "Изгородь смыкается!" : "Лабиринт! Ищи фонари", g.t - M.t + C.stay, C.stay); }
            if (M.st == "shut") return new EvRow("hedge hot", "Сомкнулась!", g.t + 1, 1);
            return M.t < C.snap + C.hold ? new EvRow("hedge", T(M.n) ? $"Захлопнулась! Внутри {M.n}" : "Выбрался!", g.t - M.t + C.snap + C.hold, C.snap + C.hold) : null;
        }
        static EvRow vaultHud(Game g)
        {
            var R = g.vlt; var C = CONFIG.vault;
            if (R == null) return null;
            if (R.st == "line") return new EvRow("vault", "Чехарда! Встают в ряд", g.t - R.t + C.line + C.set, C.line + C.set);
            if (R.st == "hop") return R.miss ? new EvRow("vault", "Проскочили мимо!", g.t + 1, 1) : new EvRow(R.@lock ? "vault hot" : "vault", R.@lock ? "В сторону!" : "Подпусти поближе", g.t + Math.Max(0.1, (C.leaps - R.n) * C.beat), C.leaps * C.beat);
            return R.st == "laugh" ? new EvRow("vault hot", "Попали! Смеются", g.t - R.t + C.laugh, C.laugh) : R.st == "fall" ? new EvRow("vault", "Проскочили мимо!", g.t + 1, 1) : new EvRow("vault", "Повалились: бей!", g.t - R.t + C.lie, C.lie);
        }
        // Испытание «Горячая картошка»: while it is about: how long till it bursts, and what to do with it
        static EvRow spudHud(Game g)
        {
            var P = g.spud; var C = CONFIG.spud;
            if (P == null) return null;
            if (P.st == "fly") return new EvRow("spud", "Лови картошку!", g.t - P.t + C.fall, C.fall);
            return P.st == "hands" ? new EvRow("spud hot", "Отдай картошку!", g.t + P.left, C.fuse) : P.st == "lob" ? new EvRow("spud hot", "Уворачивайся!", g.t + P.left, C.fuse) : new EvRow("spud", "Не дай её вернуть", g.t + P.left, C.fuse);
        }
        // Испытание «Око сумрака»: while the eye opens (seconds till it looks) and while it looks
        static EvRow stareHud(Game g)
        {
            var w = g.stare; var C = CONFIG.stare;
            if (w == null || w.st == "shut") return null;
            return w.st == "open" ? new EvRow("stare", "Око открывается", g.t - w.t + C.warn, C.warn) : new EvRow(w.seen ? "stare seen" : "stare look", w.seen ? "Око тебя видит!" : "Замри!", g.t - w.t + C.look, C.look);
        }
        // Испытание «Кровавая луна»: while the moon is up (seconds till it sets) or about to rise
        static EvRow moonHud(Game g)
        {
            if (!moonTrial(g)) return null;
            var P = moonPhase(g.t); var M = CONFIG.moon;
            return P.up ? new EvRow("moon", "Кровавая луна", P.start + M.dur, M.dur) : P.left <= M.warn ? new EvRow("moon", "Луна восходит", P.start, M.warn) : null;
        }

        // the last minute before the Lord: a banner as 14:00 strikes, the clock turns crimson
        Game clockG; double clockT;
        void lordClock(Game g)
        {
            double at = CONFIG.finale.at, left = at - g.t;
            if (clockG != g) { clockG = g; clockT = g.t; }
            if (!g.finale && clockT < at - 60 && g.t >= at - 60 && mode == "play") showBanner("Минута до Владыки сумерек", "boss");
            clockT = g.t;
            string m = g.finale || g.over || left > 60 ? "" : left <= 10 ? "last near" : "near";
            if (m != clockMode) { clockMode = m; timer.EnableInClassList("near", m != ""); timer.EnableInClassList("last", m == "last near"); }
        }

        // Погоня за рекордом: the record lines come with the saves (the records live in the progress, not yet ported)
        void chaseTick(Game g)
        {
            string txt = "";
            if (txt != chaseShown) { chaseShown = txt; chase.text = txt; Show(chase, txt != ""); }
            if (chaseShown == "") Show(chase, false);
        }

        static int streakTier(double n) => n >= 5000 ? 4 : n >= 1000 ? 3 : n >= 500 ? 2 : n >= 100 ? 1 : 0;
        void streakHud(Game g)
        {
            var K = CONFIG.streak;
            double n = g.streak >= K.show ? g.streak : 0;
            if (n > 0)
            {
                if (n != streakShown)
                {
                    if (!(streakShown > 0)) { streakEl.RemoveFromClassList("end"); streakEl.RemoveFromClassList("cut"); Show(streakEl, true); streakL.text = "серия"; }
                    streakShown = n;
                    streakN.text = n < 1e5 ? JsNum.ToString(n) : JsNum.ToString(Math.Floor(n / 1000)) + "к";
                    int t = streakTier(n);
                    for (int i = 1; i <= 4; i++) streakEl.EnableInClassList("t" + i, t == i);
                }
                Width(streakFill, Math.Max(0, 1 - (g.t - g.streakAt) / K.gap));
            }
            else if (streakShown > 0)
            {
                streakShown = 0; streakEndAt = Now(); Width(streakFill, 0);
                streakEl.AddToClassList(g.streakCut == "hurt" ? "cut" : "end");
                if (g.streakCut == "hurt") streakL.text = "оборвана";
            }
            else if (Shown(streakEl) && Now() - streakEndAt > 950) Show(streakEl, false);
        }

        // ---------- the banner ----------
        double bannerHideAt = -1, bannerHold, bannerShownAt;
        int bannerRank;
        string[] bannerWait;
        double bannerWaitAt = -1;
        static readonly Dictionary<string, int> BANNER_RANK = new Dictionary<string, int> { ["boss"] = 2, ["rec"] = 1, ["good"] = 1 };   // an alarm outranks good news, good news a plain word

        // a banner stays up at least 1.5 s before a lesser one takes its place; the lesser one waits (the latest of them)
        void showBanner(string text, string cls)
        {
            double now = Now();
            int rank = cls != null && BANNER_RANK.TryGetValue(cls, out var r) ? r : 0;
            if (Shown(banner) && now < bannerHold && rank < bannerRank)
            {
                bannerWait = new[] { text, cls }; bannerWaitAt = bannerHold;
                return;
            }
            bannerHold = now + 1500; bannerRank = rank;
            bannerText.text = text;
            banner.ClearClassList();
            AddClasses(banner, cls);
            Show(banner, true);
            bannerShownAt = now;
            bannerHideAt = now + 2600;
            coverMark();
        }
        // once a frame: the banner's fade in and out (bannerIn: 8% in, 85%–100% out over 2.6 s) and its end
        void bannerTick()
        {
            double now = Now();
            if (bannerWait != null && bannerWaitAt >= 0 && now >= bannerWaitAt)
            {
                var w = bannerWait; bannerWait = null; bannerWaitAt = -1;
                if (mode != "menu" && mode != "dying" && mode != "over") showBanner(w[0], w[1]);
            }
            if (!Shown(banner)) return;
            if (now >= bannerHideAt) { Show(banner, false); coverMark(); return; }
            double k = (now - bannerShownAt) / 2600;
            k = Math.Floor(k * 12) / 12;   // steps(12)
            float op = k < 0.08 ? (float)(k / 0.08) : k > 0.85 ? (float)(1 - (k - 0.85) / 0.15) : 1;
            banner.style.opacity = op;
            banner.style.translate = new Translate(0, k < 0.08 ? (float)(-8 * (1 - k / 0.08)) : 0);
        }

        // ---------- the renderer's options that come from the page ----------
        double hudTop = -1;
        Box dashBox;
        List<Box> covers = new List<Box>();
        void pushRenderOpts() =>
            Render.setOptions(new RenderOptions { flash = opts.flash, nums = opts.nums, life = opts.life, zoom = opts.zoom, hudTop = hudTop < 0 ? 0 : hudTop, dashBox = dashBox, covers = covers });
        // the edge arrows step down from under a banner while it shows (renderer opt.covers)
        void coverMark()
        {
            var list = new List<Box>();
            if (Shown(hud) && Shown(banner))
            {
                var r = banner.worldBound;
                if (r.height > 0 && !float.IsNaN(r.yMin)) list.Add(new Box { left = r.xMin, right = r.xMax, top = r.yMin, bottom = r.yMax });
            }
            covers = list;
            pushRenderOpts();
        }
    }

    // Рывок: the round button at the bottom right. The cooldown is a dark sweep that shrinks as the dash comes back
    // (a conic gradient in CSS: here a small canvas drawn by the same Canvas2D as the field, made again when it changes);
    // Ветер в сапогах: a gold bead on its rim is the second dash held in store
    sealed class DashView
    {
        public readonly VisualElement element;
        readonly VisualElement face, pip;
        readonly Image pic;
        HtmlCanvas cv, pcv;
        Texture2D tex, ptex;
        string shown = "";

        public DashView(VisualElement parent, Texture2D icon, Action press)
        {
            element = new VisualElement { name = "dashBtn" };
            face = new VisualElement(); face.AddToClassList("face");
            pic = new Image { image = icon, scaleMode = ScaleMode.ScaleToFit, pickingMode = PickingMode.Ignore };
            face.Add(pic);
            face.pickingMode = PickingMode.Ignore;
            pip = new VisualElement { name = "dashPip", pickingMode = PickingMode.Ignore };
            element.Add(face); element.Add(pip);
            element.RegisterCallback<PointerDownEvent>(e => { e.StopPropagation(); press(); });
            parent.Add(element);
        }

        public void Update(Game g)
        {
            double dk = Math.Max(0, Nz(g.dashCd)) / (T(g.dashMax) ? g.dashMax : CONFIG.dash.cd);
            bool two = Nz(g.stats.dashMore) > 0, spare = two && g.dashSpare > 0;
            double pk = two && !spare ? Math.Max(0, Nz(g.spareCd)) / (T(g.spareMax) ? g.spareMax : CONFIG.dash.cd) : 0;
            string key = Math.Round(dk * 180) + "|" + (two ? (spare ? "s" : Math.Round(pk * 180).ToString()) : "-");
            if (key == shown) return;
            shown = key;
            element.EnableInClassList("ready", dk == 0 || spare);
            element.EnableInClassList("two", two);
            element.EnableInClassList("held", spare);
            Sweep(ref cv, ref tex, face, 58, dk, "rgba(8,5,18,0.88)", "rgba(84,62,150,0.88)");
            if (two && !spare) Sweep(ref pcv, ref ptex, pip, 16, pk, "rgba(8,5,18,0.92)", "rgba(120,96,40,0.95)");
            else if (spare) pip.style.backgroundImage = StyleKeyword.None;
        }
        static double Nz(double v) => double.IsNaN(v) ? 0 : v;

        // a disc `size` CSS pixels wide (drawn at 3 pixels each): the dark part from the top clockwise over k of a turn
        static void Sweep(ref HtmlCanvas cv, ref Texture2D tex, VisualElement on, int size, double k, string dark, string light)
        {
            int n = size * 3;
            if (cv == null) cv = new HtmlCanvas(n, n);
            var l = cv.getContext("2d");
            l.clearRect(0, 0, n, n);
            double c = n / 2.0, r = n / 2.0;
            l.fillStyle = light; l.beginPath(); l.arc(c, c, r, 0, Math.PI * 2); l.fill();
            if (k > 0)
            {
                l.fillStyle = dark; l.beginPath(); l.moveTo(c, c);
                l.arc(c, c, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.Min(1, k)); l.closePath(); l.fill();
            }
            if (tex != null) UnityEngine.Object.Destroy(tex);
            tex = ToTexture(cv);
            tex.filterMode = FilterMode.Bilinear;
            on.style.backgroundImage = new StyleBackground(Background.FromTexture2D(tex));
        }
    }
}
