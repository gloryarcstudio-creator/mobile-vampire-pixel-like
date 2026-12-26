// main.js: the main menu and the screens it opens that start a run or spend gold: В бой (maps, trials, heroes),
// Святилище, Поручения дня, Вызов дня, Как играть.
using System;
using System.Collections.Generic;
using System.Globalization;
using Twilight.Core;
using UnityEngine;
using UnityEngine.UIElements;
using static Twilight.Core.Config;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;
using static Twilight.App.Ui;

namespace Twilight.App
{
    public sealed partial class App
    {
        TitleArt title;

        static Texture2D portrait(string id, bool alt = false) => icon(HEROES[id].sprite + (alt ? "Alt" : ""), 3, 4);
        static readonly Dictionary<string, Texture2D> mapPics = new Dictionary<string, Texture2D>();
        static Texture2D mapPic(string id)
        {
            if (!mapPics.TryGetValue(id, out var t)) mapPics[id] = t = ToTexture(Render.mapPreviewURL(id));
            return t;
        }
        // Сложность: one to three skulls
        static VisualElement skulls(double n)
        {
            var d = Div("skulls");
            for (int i = 1; i <= 3; i++) d.Add(Pic(icon("iSkull"), i <= Or(n, 1) ? null : "off"));
            return d;
        }
        static string runsWord(double n) => n % 10 == 1 && n % 100 != 11 ? "забег" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "забега" : "забегов";
        static VisualElement Dot() => Div("dot");
        // a row of label-and-small-line, as <span>Title<small>line</small></span> in the buttons of the HTML version
        static VisualElement TwoLines(string head, string small) => Div("two", Text("t", head), Text("s", small));

        // a blinking dot on the Shrine button when some upgrade is affordable
        bool canShop()
        {
            foreach (var kv in SHRINE)
            {
                double l = Or(meta.levels[kv.Key], 0);
                if (l < kv.Value.max && meta.gold >= shrineCost(kv.Key, l + 1)) return true;
            }
            return false;
        }

        // a screen drawn again in place (a purchase, a toggle) keeps its scroll, so a phone's list does not jump to the top
        void redraw(Action fn)
        {
            var off = overlayScroll.scrollOffset;
            fn();
            overlayScroll.schedule.Execute(() => overlayScroll.scrollOffset = off);
        }

        void showMenu()
        {
            mode = "menu";
            game = null;
            ensureQuests();
            sfx.music("menu"); sfx.pauseMusic(false);
            toasts.Clear(); toastAt = -1; Show(toastEl, false);   // pop-ups left over from the run are on the results screen anyway
            showHud(false);
            hideIntro(); resetTips();
            var saved = savedRun();
            openPanel("menu");
            overlay.AddToClassList("low");
            title = title ?? new TitleArt();
            // the picture and the words (.mside), the buttons (.mmain): one column, or side by side on a phone turned sideways
            var side = Div("mside"); var main = Div("mmain");
            panel.Add(side); panel.Add(main);
            var art = Div("titleArt", title.element, Text("h1", "Сумеречный\nрубеж"));
            side.Add(art);
            title.Mount((HEROES[meta.hero] ?? HEROES["wanderer"]).sprite);   // the hero picked last stands on the wall
            side.Add(Text("lead", "Оружие бьёт само. Продержись 15 минут и встреть Владыку сумерек."));
            VisualElement go, start;
            if (saved != null)
            {
                go = Btn("btn", "Продолжить · " + fmt(saved.s.t), continueRun);
                main.Add(go);
                main.Add(Text("cont", (saved.s.daily != null ? "Вызов дня · " : "") + (saved.s.endless ? "Вечная ночь · " : "")
                    + HEROES[saved.s.heroId].name + " · " + MAPS[saved.s.mapId].name + " · уровень " + JsNum.ToString(saved.s.level)));
                start = Btn("btn ghost start", "Новый забег", showHeroes);
            }
            else go = start = Btn("btn start", "В бой", showHeroes);
            var shrine = Btn("btn ghost shrinebtn", () => showShrine(showMenu), Pic(icon("iCoin"), "bicon"), Text(null, "Святилище · " + JsNum.ToString(meta.gold)));
            if (canShop()) shrine.Add(Dot());
            main.Add(Div("mpair", start, shrine));   // side by side on a phone turned sideways
            var quad = Div("quad");
            VisualElement Tile(string pic, string head, string small, Action onClick, bool dot = false, bool wide = false)
            {
                var b = Btn("btn ghost" + (wide ? " wide" : ""), onClick, Pic(icon(pic)), TwoLines(head, small));
                if (dot) b.Add(Dot());
                quad.Add(b);
                return b;
            }
            bool daily = dailyOpen();
            if (daily)
                Tile("iDaily", "Вызов дня", meta.daily.last != dayKey() ? "не сыгран" : meta.daily.streak > 1 ? "серия " + JsNum.ToString(meta.daily.streak) : "сыгран",
                    () => showDaily(showMenu), meta.daily.last != dayKey());
            int qd = questsDone();
            Tile("iQuest", "Поручения", qd + " из 3" + (qd < 3 ? "" : " · всё"), () => showQuests(showMenu), false, !daily);
            Tile("iTrophy", "Достижения", meta.ach.Count + "/" + ACHIEVEMENTS.Count, () => showAchievements(showMenu));
            Tile("iSkull", "Бестиарий", beastsKnown(meta, null).Count + "/" + ENEMIES.Count, () => showBestiary(showMenu));
            Tile("iAxe", "Оружейная", evolutionsKnown(meta, null).Count + "/" + WEAPONS_EVOLVED.Count, () => showArmory(showMenu));
            Tile("iChron", "Летопись", T(meta.recs.n) ? fmtNum(meta.recs.n) + " " + runsWord(meta.recs.n) : "пусто", () => showChronicle(showMenu));
            main.Add(quad);
            main.Add(Div("row2", Btn("btn ghost", "Как играть", () => showHelp(showMenu)), Btn("btn ghost", "Настройки", () => showSettings(showMenu))));
            if (best > 0) main.Add(Text("best", "Рекорд: " + fmt(best) + (meta.nightBest > 0 && meta.nightBest >= best ? " в Вечной ночи" : "")));
            if (meta.wins > 0) main.Add(Text("wins", "Побед: " + JsNum.ToString(meta.wins)));
            panelKeys[KeyCode.Return] = go;
        }

        void showHelp(Action back)
        {
            var rows = new[]
            {
                ("iHaste", "Ходи, ведя пальцем в любом месте экрана. На компьютере WASD или стрелки, Esc ставит паузу."),
                ("iPad", "Геймпад: стик или крестовина ходят, A делает рывок, Start ставит паузу. В меню крестовина водит рамку, A нажимает, B возвращает."),
                ("iBolt", "Оружие бьёт само. Твоё дело уворачиваться и не давать толпе зажать тебя."),
                ("iFeather", "Рывок (кнопка внизу экрана, на компьютере пробел): короткий бросок, во время которого тебя не задеть. Он вырывает из корней и стряхивает клещей."),
                ("gemBlue", "Кристаллы дают опыт. На новом уровне выбери одно из трёх улучшений. Слотов 4 под оружие и 4 под предметы."),
                ("chest", "Элита и стражи роняют сундуки. Оружие на максимуме и нужный предмет: сундук предложит эволюцию. Чего не хватает, видно на паузе во вкладке «Эволюции», а готовое к эволюции оружие мерцает фиолетовым в углу экрана."),
                ("coin", "Зелья лечат. Золото остаётся после забега: трать его в Святилище и на новых героев."),
                ("lantern", "Фонари разбиваются оружием или на бегу. Внутри зелье, золото, кристалл, компас, громовой свиток или ледяная печать."),
                ("iSkull", "С 8-й минуты сгущаются сумерки. В 15:00 приходит Владыка сумерек. Победи его, и рубеж выстоит."),
            };
            openPanel("shrine");
            panel.Add(Text("h2", "Как играть"));
            var list = Div("howto");
            foreach (var (ic, t) in rows) list.Add(Div("hrowx", Pic(icon(ic)), Text(null, t)));
            panel.Add(list);
            var ok = Btn("btn", "Понятно", back);
            panel.Add(ok);
            panelKeys[KeyCode.Return] = ok; panelKeys[KeyCode.Escape] = ok;
        }

        int questsDone() => meta.quests?.list == null ? 0 : meta.quests.list.FindAll(q => q.done).Count;
        static readonly string[] TIME_QUESTS = { "t", "clean", "map", "hero" };
        static string questBy(Quest q) => QUESTS[q.k]?.by;
        static string questIcon(Quest q) => QUESTS[q.k].icon;
        static string questProgress(Quest q)
        {
            double v = Math.Min(q.best, q.goal);
            return Array.IndexOf(TIME_QUESTS, questBy(q)) >= 0 ? fmt(v) + " из " + fmt(q.goal) : fmtNum(Math.Floor(v)) + " из " + fmtNum(q.goal);
        }
        static string untilMidnight()
        {
            var now = DateTime.Now;
            int m = Math.Max(1, (int)Math.Ceiling((now.Date.AddDays(1) - now).TotalMinutes));
            return m >= 60 ? m / 60 + " ч " + m % 60 + " мин" : m + " мин";
        }
        // a progress bar with its words on it (.afar)
        static VisualElement Afar(double k, string words)
        {
            var fill = Div("fill");
            fill.style.width = new Length((float)(100 * Math.Max(0, Math.Min(1, k))), LengthUnit.Percent);
            return Div("afar", fill, Text("w", words));
        }

        void showQuests(Action back)
        {
            ensureQuests();
            var Q = meta.quests; var C = CONFIG.quests;
            openPanel("shrine");
            panel.Add(Text("h2", "Поручения дня"));
            panel.Add(Text("sub", "Каждое выполняется за один забег, в зачёт идёт лучший. Новые через " + untilMidnight()));
            var list = Div("slist");
            string[] tiers = { "Лёгкое", "Среднее", "Трудное" };
            foreach (var q in Q.list)
            {
                var info = Div("sinfo", Text("b", tiers[(int)q.tier]), Text("s", q.text));
                if (!q.done) info.Add(Afar(q.best / q.goal, questProgress(q)));
                list.Add(Div("srow arow qrow" + (q.done ? " done" : ""), Pic(icon(questIcon(q))), info, Text("reward", q.done ? "Есть" : "+" + JsNum.ToString(C.gold[(int)q.tier]))));
            }
            panel.Add(list);
            panel.Add(Div("qbonus" + (Q.bonus ? " done" : ""), Pic(icon("iCoin")),
                Text(null, Q.bonus ? "Все три выполнены · +" + JsNum.ToString(C.bonus) + " золота получено" : "За все три ещё +" + JsNum.ToString(C.bonus) + " золота")));
            var ok = Btn("btn", "Готово", back);
            panel.Add(ok);
            panelKeys[KeyCode.Return] = ok; panelKeys[KeyCode.Escape] = ok;
        }

        void showShrine(Action back)
        {
            mode = mode == "over" ? "over" : "menu";
            openPanel("shrine hasshrine");
            panel.Add(Text("h2", "Святилище"));
            panel.Add(Text("sub", "Постоянные улучшения для всех будущих забегов"));
            var purseN = Text("n", JsNum.ToString(meta.gold));
            panel.Add(Div("purse", Pic(icon("iCoin")), purseN, Text(null, " золота")));
            var list = Div("slist shrinelist");
            foreach (var kv in SHRINE)
            {
                string id = kv.Key; var d = kv.Value;
                double lvl = Or(meta.levels[id], 0); bool maxed = lvl >= d.max; double cost = maxed ? 0 : shrineCost(id, lvl + 1);
                var pips = Div("pips");
                for (int i = 0; i < d.max; i++) pips.Add(Div(i < lvl ? "on" : null));
                var buy = Btn("buy", maxed ? "Макс." : JsNum.ToString(cost), () =>
                {
                    if (!shrineBuy(meta, id)) return;
                    saveMeta(); sfx.unlock(); sfx.play("levelup"); redraw(() => showShrine(back));
                });
                buy.SetEnabled(!(maxed || meta.gold < cost));
                list.Add(Div("srow", Pic(icon(d.icon)), Div("sinfo", Text("b", d.name), Text("s", d.text), pips), buy));
            }
            panel.Add(list);
            var ok = Btn("btn", "Готово", back);
            panel.Add(ok);
            panelKeys[KeyCode.Escape] = ok;
        }

        void showDaily(Action back)
        {
            string key = dayKey(); var d = dailySetup(key); var h = HEROES[d.hero]; var m = MAPS[d.map]; var c = CHALLENGES[d.chal]; var D = meta.daily;
            bool fresh = D.last != key; double mul = goldMultiplier(new List<string> { d.chal }) * (fresh ? CONFIG.daily.bonus : 1);
            openPanel("shrine");
            panel.Add(Text("h2", "Вызов дня"));
            panel.Add(Text("sub", dayLabel(key) + " · у всех один и тот же забег"));
            var w = WEAPONS[h.weapon];
            var card = Div("dcard",
                Div("drow", Pic(portrait(d.hero), "pt"), Div("dinfo", Text("b", h.name), Div("dw", Pic(icon(w.icon)), Text(null, w.name)),
                    heroUnlocked(meta, d.hero) ? null : Text("i", "Ещё не открыт: попробуй сегодня"))),
                Div("drow", Pic(mapPic(d.map), "mp"), Div("dinfo", Text("b", m.name), Div("diff", Text(null, "Сложность"), skulls(m.difficulty)),
                    mapUnlocked(meta, d.map) ? null : Text("i", "Ещё не открыта: попробуй сегодня"))),
                Div("drow chal", Div("dinfo", Text("b", "Испытание: " + c.name), Text("s", c.text))));
            panel.Add(card);
            panel.Add(Div("purse", Pic(icon("iCoin")), Text(null, "золото <b>×" + mul.ToString("0.0", CultureInfo.InvariantCulture) + "</b>")));
            panel.Add(Text("dline", fresh ? "Первый забег дня: золото ещё ×" + JsNum.ToString(CONFIG.daily.bonus) : "Награда первого забега уже получена"));
            VisualElement St(string v, string l) => Div(null, Text("v", v), Text("l", l));
            panel.Add(Div("stats", St(D.bestDay == key ? fmt(D.best) : "--:--", "лучшее сегодня"), St(JsNum.ToString(dailyStreak()), "серия"), St(JsNum.ToString(Or(D.bestStreak, 0)), "лучшая серия")));
            var go = Btn("btn", fresh ? "В бой" : "Ещё раз", startDaily);
            panel.Add(go);
            var no = Btn("btn ghost", "Назад", back);
            panel.Add(no);
            panelKeys[KeyCode.Return] = go; panelKeys[KeyCode.Escape] = no;
        }
        static readonly string[] MONTHS = { "января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря" };
        static string dayLabel(string key) { var p = key.Split('-'); return int.Parse(p[2]) + " " + MONTHS[int.Parse(p[1]) - 1]; }

        // В бой: the map, the trials and the hero, then «Играть»
        void showHeroes()
        {
            sfx.unlock();
            mode = "menu";
            var HR = heroRecs(meta);
            if (!mapUnlocked(meta, meta.map)) meta.map = "forest";
            if (!HEROES.Has(meta.hero) || !heroUnlocked(meta, meta.hero)) meta.hero = "wanderer";
            sfx.music(Sfx.MapMusic(meta.map, "run"));   // the picked map's theme plays while choosing
            var MR = meta.recs?.maps; var mr = MR?[meta.map];
            bool trials = challengesOpen();
            openPanel("shrine" + (trials ? " hastrials" : ""));
            onRelayout = () => redraw(showHeroes);
            panel.Add(Text("h2", "В бой"));
            panel.Add(Div("purse", Pic(icon("iCoin")), Text("n", JsNum.ToString(meta.gold)), Text(null, " золота")));
            // the maps (.smap), the trials (.strial) and the heroes (.sright): one column; maps and heroes side by side on a
            // wide screen; there with the trials as one strip under both once the screen is wider still
            var smap = Div("smap"); var strial = trials ? Div("strial") : null; var sright = Div("sright");
            bool strip = trials && xwide;
            panel.Add(strip ? Div("split trials", Div("stop", smap, sright), strial) : Div("split" + (trials ? " trials" : ""), Div("sleft", smap, strial), sright));
            var aim = aimId != null ? ACHIEVEMENTS[aimId] : null;   // Цель забега: the map or the trial it needs is marked
            if (aim != null) smap.Add(Div("aimlbl", Pic(icon("iAim")), Text(null, "Цель «" + aim.name + "»" + (wide ? "" : ": " + char.ToLowerInvariant(aim.text[0]) + aim.text.Substring(1)))));
            smap.Add(Text("lbl", "Карта"));
            var maps = Div("maps");
            foreach (var kv in MAPS)
            {
                string id = kv.Key; var m = kv.Value;
                bool open = mapUnlocked(meta, id), won = MR?[id] != null && MR[id].wins > 0;   // a laurel on a map where the Lord fell
                var card = Btn("mcard" + (id == meta.map ? " sel" : "") + (open ? "" : " locked"), () =>
                {
                    bool wasLocked = !mapUnlocked(meta, id);
                    if (mapUnlocked(meta, id) || mapBuy(meta, id))
                    {
                        if (meta.map != id || wasLocked) sfx.play("levelup");
                        meta.map = id; saveMeta(); redraw(showHeroes);
                    }
                }, Pic(mapPic(id), "mp"), Text("b", m.name));
                if (won) card.Add(Pic(icon("iLaurel"), "won"));
                if (aim?.maps != null && Array.IndexOf(aim.maps, id) >= 0) card.Add(Pic(icon("iAim"), "aimm"));
                if (!open) card.Add(Div("mlock", Pic(icon("iCoin")), Text(null, JsNum.ToString(m.cost)), Text("i", "или " + JsNum.ToString(JsMath.Round(m.unlockAt / 60)) + " мин в забеге")));
                maps.Add(card);
            }
            smap.Add(maps);
            var M = MAPS[meta.map];
            var diff = Div("diff", Text(null, "Сложность"), skulls(M.difficulty));
            if (mr != null && mr.runs > 0) diff.Add(Text("mrec", "Лучшее <b>" + fmt(mr.best) + "</b> · побед <b>" + JsNum.ToString(mr.wins) + "</b> из " + JsNum.ToString(mr.runs)));
            smap.Add(Div("mdesc", diff, Text("s", M.desc)));
            // the trials
            if (trials)
            {
                strial.Add(Text("lbl", "Испытания · золото ×" + goldMultiplier(meta.chal).ToString("0.0", CultureInfo.InvariantCulture)));
                var chips = Div("chips");
                foreach (var kv in CHALLENGES)
                {
                    string id = kv.Key; var c = kv.Value;
                    var chip = Btn("chip" + (meta.chal.Contains(id) ? " on" : ""), () =>
                    {
                        if (meta.chal.Contains(id)) meta.chal.Remove(id); else meta.chal.Add(id);
                        saveMeta(); sfx.play("gem"); redraw(showHeroes);
                    }, Text("b", c.name), Text("s", c.text), Text("i", "+" + JsNum.ToString(JsMath.Round(c.gold * 100)) + (strip ? "%" : "% золота")));
                    if (aim != null && aim.chal == id) chip.Add(Pic(icon("iAim"), "aimm"));
                    chips.Add(chip);
                }
                strial.Add(chips);
            }
            // the heroes
            sright.Add(Text("lbl", "Герой"));
            var list = Div("slist hlist");
            foreach (var kv in HEROES)
            {
                string id = kv.Key; var h = kv.Value;
                bool open = heroUnlocked(meta, id); var w = WEAPONS[h.weapon]; var r = HR[id];
                var name = Div("hname", Text(null, h.name));
                if (r != null && r.wins > 0) name.Add(Pic(icon("iLaurel"), "won"));
                var info = Div("hinfo", name, Div("hw", Pic(icon(w.icon)), Text(null, w.name)));
                foreach (var p in h.perks) info.Add(Text(p[0] == "-" ? "minus" : "plus", p[1]));
                if (open && lookOpen(id))
                    info.Add(Btn("look", () =>
                    {
                        meta.looks[id] = !meta.looks[id]; meta.hero = id;
                        saveMeta(); sfx.play("gem"); redraw(showHeroes);
                    }, Pic(portrait(id, !lookOn(id))), Text(null, lookOn(id) ? "Облик победителя" : "Обычный облик"), Text("sw", "⇄")));
                if (r != null && r.runs > 0) info.Add(Text("hrec", (r.wins > 0 ? "Побед " + JsNum.ToString(r.wins) + " · " : "") + "лучшее " + fmt(r.best)));
                VisualElement act;
                if (open) act = Btn("pick", "Играть", () => { meta.hero = id; saveMeta(); startGame(); });
                else
                {
                    act = Btn("buy", () =>
                    {
                        if (!heroBuy(meta, id)) return;
                        meta.hero = id; saveMeta(); sfx.play("levelup"); redraw(showHeroes);
                    }, Pic(icon("iCoin")), Text(null, JsNum.ToString(h.cost)));
                    act.SetEnabled(meta.gold >= h.cost);
                }
                list.Add(Div("hrow" + (id == meta.hero ? " sel" : "") + (open ? "" : " locked"), Pic(portrait(id, lookOn(id)), "pt"), info, act));
            }
            sright.Add(list);
            // «Играть» with the last hero on the picked map: always in reach at the bottom of a phone
            var no = Btn("btn ghost", "Назад", showMenu);
            var go = Btn("btn", () => startGame(), Pic(portrait(meta.hero, lookOn(meta.hero)), "pt"), TwoLines("Играть", HEROES[meta.hero].name + " · " + MAPS[meta.map].name));
            ShowBar(no, go);
            panelKeys[KeyCode.Return] = go; panelKeys[KeyCode.Escape] = no;
        }
    }
}
