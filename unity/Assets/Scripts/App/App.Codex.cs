// main.js: the screens that tell what the player has met and done: Достижения, Бестиарий (foes, map events, elite
// gifts and a page for each), Летопись (records, maps, heroes, the last runs), Оружейная (weapons, evolutions, items
// and a page for each).
using System;
using System.Collections.Generic;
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
        // ---------- pictures ----------
        static readonly Dictionary<string, Texture2D> codexPics = new Dictionary<string, Texture2D>();
        static Texture2D Cached(string key, Func<HtmlCanvas> make)
        {
            if (!codexPics.TryGetValue(key, out var t)) codexPics[key] = t = ToTexture(make());
            return t;
        }
        // a sprite at a whole-number scale that fits `box` px, trimmed to its drawn pixels first, so a small foe on a big
        // canvas still fills the box
        static Texture2D spritePic(string sp, double box = 44) => Cached("~" + sp + box, () =>
        {
            var c = Render.sprite(sp, 0); int w = c.Width, h = c.Height;
            int x0 = w, y0 = h, x1 = -1, y1 = -1;
            for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) if ((c.px[y * w + x] >> 24) > 8) { x0 = Math.Min(x0, x); x1 = Math.Max(x1, x); y0 = Math.Min(y0, y); y1 = Math.Max(y1, y); }
            if (x1 < 0) return Render.iconURL("iTrophy");
            int tw = x1 - x0 + 1, th = y1 - y0 + 1, px = Math.Max(1, (int)Math.Floor(box / Math.Max(tw, th)));
            var o = new HtmlCanvas(tw * px, th * px);
            for (int y = 0; y < th * px; y++) for (int x = 0; x < tw * px; x++) o.px[y * tw * px + x] = c.px[(y0 + y / px) * w + x0 + x / px];
            return o;
        });
        static Texture2D mapChip(string id) => Cached("%" + id, () => Render.mapPreviewURL(id, 2, new double[] { 51, 26, 18, 18 }));
        static Texture2D giftPic(string id, bool dark = false, double px = 2) => Cached("g:" + id + px + (dark ? "d" : ""), () => Render.giftIconURL(id, px, dark));
        static EvInfo evInfo(string id) { foreach (var kv in UiText.MAP_EVENTS) if (kv.Key == id) return kv.Value; return null; }
        static Texture2D evPic(string id, bool dark = false, double box = 44)
        {
            string sp = evInfo(id).sprite; var sz = Render.spriteSize(sp);
            double px = Math.Max(1, Math.Floor(box / Math.Max(sz.w, sz.h)));
            return icon(sp, px, 0, dark);
        }
        static Texture2D achTex(string id)
        {
            string p = UiText.ACH_PIC.TryGetValue(id, out var v) ? v : "iTrophy";
            if (p.StartsWith("m:") && MAPS.Has(p.Substring(2))) return mapChip(p.Substring(2));
            if (p.StartsWith("g:")) return giftPic(p.Substring(2));
            return p.StartsWith("s:") ? spritePic(p.Substring(2)) : icon(p);
        }
        static Image achPic(string id) => Pic(achTex(id), UiText.ACH_PIC.TryGetValue(id, out var v) && v.StartsWith("m:") ? "mp" : null);
        static string hurtName(string k) => UiText.HURT_SRC.TryGetValue(k, out var v) ? v[0] : ENEMIES.Has(k) ? ENEMIES[k].name : "Неведомое";
        static Texture2D hurtPic(string k) => spritePic(UiText.HURT_SRC.TryGetValue(k, out var v) ? v[1] : ENEMIES.Has(k) ? ENEMIES[k].sprite : "skeleton", 20);
        static string hurtTip(string k)
        {
            if (UiText.HURT_TIP.TryGetValue(k, out var t)) return t;
            if (!ENEMIES.Has(k)) return "";
            var E = ENEMIES[k];
            if (E.ranged != null) return "Выстрел летит туда, где ты стоял: вспыхнул огонёк в руке, шагни в сторону. Удар в этот миг взорвёт заклятье у него в руке";
            if (E.slam != null) return "Страж бьёт по кругу вокруг себя: загорелся круг, выйди из него. Издали он швыряет глыбу: где темнеет круг, туда она и упадёт, не стой на месте. Ранен до трети, он в ярости и бьёт чаще";
            return "";
        }
        static string speedWord(double v) => v <= 0 ? "не ходит" : v < 22 ? "медленный" : v < 35 ? "средний" : "быстрый";
        static string num1(double v) => JsNum.ToString(v).Replace('.', ',');

        // a page's picture, name, words, traits and advice (.bhero, .lore, .btraits, .htip)
        void Page(VisualElement hero, string name, string sub, string lore, List<(string k, string v)> traits, string tip, Action back)
        {
            openPanel("shrine");
            panel.Add(hero);
            panel.Add(Text("h2", name));
            if (!string.IsNullOrEmpty(sub)) panel.Add(Text("sub", sub));
            if (!string.IsNullOrEmpty(lore)) panel.Add(Text("lore", lore));
            var dl = Div("btraits");
            foreach (var (k, v) in traits) dl.Add(Div("trait", Text("dt", k), Text("dd", v)));
            panel.Add(dl);
            if (!string.IsNullOrEmpty(tip)) panel.Add(Div("htip", Text("b", "Совет"), Text(null, tip)));
            var b = Btn("btn", "Назад", back);
            panel.Add(b);
            panelKeys[KeyCode.Escape] = b; panelKeys[KeyCode.Return] = b;
        }
        // a list screen's own way back to it, at the place it was scrolled to
        Action Again(Action show)
        {
            var off = overlayScroll.scrollOffset;
            return () => { show(); overlayScroll.schedule.Execute(() => overlayScroll.scrollOffset = off); };
        }
        VisualElement Done(Action back)
        {
            var b = Btn("btn", "Готово", back);
            panelKeys[KeyCode.Escape] = b;
            return b;
        }

        // ---------- Достижения ----------
        double achSoFar(string stat)
        {
            switch (stat)
            {
                case "beasts": return beastsKnown(meta, null).Count;
                case "evoKinds": return evolutionsKnown(meta, null).Count;
                case "heroesWon": return heroesWon(meta, null);
                case "magpies": return Or(meta.beasts["magpie"], 0);
                case "witnessed": return witnessed(meta);
            }
            return double.NaN;
        }

        void showAchievements(Action back)
        {
            var groups = new List<(string name, List<string> ids)>();
            var placed = new HashSet<string>();
            foreach (var (name, ids) in UiText.ACH_GROUPS)
            {
                var l = new List<string>();
                foreach (var id in ids) if (ACHIEVEMENTS.Has(id)) { l.Add(id); placed.Add(id); }
                groups.Add((name, l));
            }
            foreach (var id in ACHIEVEMENTS.Keys) if (!placed.Contains(id)) groups[groups.Count - 1].ids.Add(id);
            int got = 0; double left = 0;
            foreach (var kv in ACHIEVEMENTS) { if (meta.ach.Contains(kv.Key)) got++; else left += kv.Value.gold; }
            openPanel("shrine");
            panel.Add(Text("h2", "Достижения"));
            panel.Add(Text("sub", "Получено " + got + " из " + ACHIEVEMENTS.Count + (left > 0 ? ". За остальные ещё " + fmtNum(left) + " золота" : "")));
            string aim = aimId;
            if (left > 0)
                panel.Add(Div("aimlbl", Pic(icon("iAim")), Text(null, aim != null ? "Цель забега: «" + ACHIEVEMENTS[aim].name + "». Нажми ещё раз, чтобы снять"
                    : "Нажми на достижение, и оно станет целью забега: ход виден в бою, на паузе и в итогах")));
            var list = Div("slist");
            VisualElement aimed = null;
            foreach (var (name, ids) in groups)
            {
                if (ids.Count == 0) continue;
                list.Add(Div("bsec asec", Text(null, name), Text("n", ids.FindAll(id => meta.ach.Contains(id)).Count + " из " + ids.Count)));
                foreach (var id in ids)
                {
                    var a = ACHIEVEMENTS[id]; bool done = meta.ach.Contains(id);
                    double so = done ? double.NaN : achSoFar(a.stat), far = double.IsNaN(so) ? -1 : Math.Min(a.goal, so);
                    var info = Div("sinfo", Text("b", a.name), Text("s", a.text));
                    if (far >= 0) info.Add(Afar(far / a.goal, JsNum.ToString(far) + " из " + JsNum.ToString(a.goal)));
                    var reward = Text("reward", done ? "Есть" : "+" + JsNum.ToString(a.gold));
                    if (done) { list.Add(Div("srow arow done", achPic(id), info, reward)); continue; }
                    // a goal not reached yet is a button: a tap pins it as the run's goal, another lets it go
                    string at = id; bool on = aim == id;
                    var row = Btn("srow arow" + (on ? " aimed" : ""), () =>
                    {
                        setAim(aimId == at ? null : at);
                        sfx.play("gem"); redraw(() => showAchievements(back));
                    }, achPic(id), info, on ? Div("rwrap", Pic(icon("iAim"), "aimi"), reward) : reward);
                    if (on) aimed = row;
                    list.Add(row);
                }
            }
            panel.Add(list);
            panel.Add(Done(back));
            if (aimed != null) overlayScroll.schedule.Execute(() => { if (aimed.panel != null) overlayScroll.ScrollTo(aimed); });   // opened on the pinned goal
        }

        // ---------- Бестиарий ----------
        void showBestiary(Action back)
        {
            var known = beastsKnown(meta, null);
            double total = 0; foreach (var kv in meta.beasts) total += kv.Value;
            string worst = null; double ww = 0;
            foreach (var id in ENEMIES.Keys) { double w = Or(meta.wounds[id], 0); if (known.Contains(id) && w >= 1 && w > ww) { ww = w; worst = id; } }
            openPanel("shrine");
            panel.Add(Text("h2", "Бестиарий"));
            panel.Add(Text("sub", "Открыто " + known.Count + " из " + ENEMIES.Count + (total > 0 ? " · побеждено всего " + fmtNum(total) : "")
                + (worst != null ? " · больше всех ранил: " + ENEMIES[worst].name : "")));
            var grid = Div("bgrid");
            Action again = null;
            again = Again(() => showBestiary(back));
            foreach (var kv in ENEMIES)
            {
                string id = kv.Key; bool k = known.Contains(id);
                var card = Btn("bcard" + (k ? "" : " unknown") + (kv.Value.boss ? " boss" : ""), () => { sfx.play("gem"); showBeast(id, again); },
                    Pic(beastPic(id, !k)), Text("b", k ? kv.Value.name : "???"), k ? Text("n", "×" + fmtNum(Or(meta.beasts[id], 0))) : null);
                card.SetEnabled(k);
                grid.Add(card);
            }
            int evMet = 0; foreach (var kv in UiText.MAP_EVENTS) if (T(meta.evs[kv.Key])) evMet++;
            grid.Add(Text("bsec", "События карт · " + evMet + " из " + UiText.MAP_EVENTS.Count));
            foreach (var kv in UiText.MAP_EVENTS)
            {
                string id = kv.Key; bool k = T(meta.evs[id]); var E = kv.Value;
                var card = Btn("bcard ev" + (k ? "" : " unknown"), () => { sfx.play("gem"); showMapEvent(id, again); },
                    Pic(evPic(id, !k)), Text("b", k ? E.name : "???"), Text("n", k ? "×" + fmtNum(meta.evs[id]) : MAPS[E.map].name));
                card.SetEnabled(k);
                grid.Add(card);
            }
            var traits = CONFIG.elite.traits;
            int gMet = 0; foreach (var id in traits.Keys) if (T(meta.gifts[id])) gMet++;
            grid.Add(Text("bsec", "Дары элиты · " + gMet + " из " + traits.Count));
            foreach (var id in traits.Keys)
            {
                bool k = T(meta.gifts[id]); string gid = id;
                var card = Btn("bcard gift" + (k ? "" : " unknown"), () => { sfx.play("gem"); showGift(gid, again); },
                    Pic(giftPic(id, !k)), Text("b", k ? traits[id].name : "???"), Text("n", k ? "×" + fmtNum(meta.gifts[id]) : "дар элиты"));
                card.SetEnabled(k);
                grid.Add(card);
            }
            panel.Add(grid);
            panel.Add(Done(back));
        }

        void showBeast(string id, Action back)
        {
            var d = ENEMIES[id]; var C = d.chain;
            var traits = new List<(string, string)>
            {
                ("Здоровье", C != null ? JsNum.ToString(d.hp * C.headHp) + " у головы, " + JsNum.ToString(d.hp) + " у кольца" : JsNum.ToString(d.hp)),
                ("Урон", C != null ? JsNum.ToString(d.dmg) + " голова, " + JsNum.ToString(JsMath.Round(d.dmg * C.bodyDmg)) + " кольцо" : T(d.dmg) ? JsNum.ToString(d.dmg) : "не кусается"),
            };
            if (C != null) traits.Add(("Цепь", "голова и " + JsNum.ToString(C.n - 1) + " колец"));
            traits.Add(("Скорость", d.shield != null ? speedWord(d.speed) + ", без щита " + speedWord(d.speed * d.shield.fast) : d.hear != null ? speedWord(d.speed) + ", на звук бежит быстрее тебя" : d.gaze != null ? "на виду не двигается, за спиной скачет быстрее тебя" : d.gaggle != null ? speedWord(d.speed) + ", в погоне быстрее тебя" : d.jab != null ? speedWord(d.speed) + ", летает быстрее тебя" : d.elk != null ? speedWord(d.speed) + ", бросается намного быстрее тебя" : speedWord(d.speed)));
            if (d.shield != null) traits.Add(("Щит", "держит " + JsNum.ToString(d.shield.hits) + " выстрелов в лицо"));
            if (d.ranged != null && d.ranged.stick != null) traits.Add(("Стрела", "застревает в первом враге на пути и ранит его в " + (d.ranged.stick.mul == 2 ? "два" : JsNum.ToString(d.ranged.stick.mul)) + " раза сильнее, чем тебя: держи толпу между собой и стрелком"));
            if (d.dive != null && MAPS["dunes"].carrion) traits.Add(("Падаль", "после " + (CONFIG.carrion.hunt == 1 ? "первого броска" : JsNum.ToString(CONFIG.carrion.hunt) + " бросков") + ", завидев убитого тролля, вепря или скорпиона за " + JsNum.ToString(CONFIG.carrion.see) + " шагов, садится клевать и " + JsNum.ToString(CONFIG.carrion.eat) + " с не трогает тебя; на земле его бьёт оружие"));
            if (d.peck != null) traits.Add(("На огонёк", "кидается на огонёк в руке колдуна в " + JsNum.ToString(d.peck.reach) + " шагах и срывает заклятье"));
            if (d.ranged != null && !d.ranged.arrow) traits.Add(("Осечка", "удар, пока горит огонёк, взрывает заклятье: ему и соседям по " + JsNum.ToString(JsMath.Round(CONFIG.misfire.share * 100)) + "% его здоровья"));
            if (d.blast != null) traits.Add(("Взрыв", "через " + num1(d.blast.fuse) + " с, тебе " + JsNum.ToString(d.blast.hurt) + ", врагам рядом " + JsNum.ToString(d.blast.foe) + "; убитый раньше, тебя не тронет"));
            if (d.moth != null) traits.Add(("На огонь", "летит на огонь в " + JsNum.ToString(d.moth.see) + " шагах и загорается; горящая " + JsNum.ToString(d.moth.lit) + " с мчится к тебе, поджигая врагов по пути, и вспыхивает: тебе " + JsNum.ToString(JsMath.Round(d.dmg * d.moth.hurt)) + ", врагам рядом от " + JsNum.ToString(d.moth.foe) + "; сбитая вспыхивает там, где упала" + (d.moth.spare ? ", но тебя не тронет" : "")));
            if (d.lob != null) traits.Add(("Шишка", "бьёт на " + JsNum.ToString(d.lob.dmg) + ", отскакивает на " + JsNum.ToString(d.lob.hop) + " шагов дальше; бросок раз в " + num1(d.lob.every) + " с"));
            if (d.lens != null) traits.Add(("Солнце", "пятно жжёт на " + JsNum.ToString(d.lens.dmg) + " каждые " + num1(d.lens.tick) + " с, врагов в нём на " + JsNum.ToString(d.lens.foe) + "; ползёт медленнее тебя"));
            if (d.jet != null) traits.Add(("Струя", "обжигает на " + JsNum.ToString(d.jet.dmg) + ", врагов в веере на " + JsNum.ToString(d.jet.foe) + "; длиной " + JsNum.ToString(d.jet.len) + " шагов"));
            if (d.skate != null) traits.Add(("Брызги", "носится по прямой и у края экрана разворачивается на героя; проскочив мимо, брызжет назад: " + JsNum.ToString(d.skate.spray.n) + " капли по " + JsNum.ToString(d.skate.spray.dmg)));
            if (d.prowl != null) traits.Add(("Прыжок", "заходит со спины, припадает к земле и прыгает туда, куда ты идёшь: бьёт на " + JsNum.ToString(JsMath.Round(d.dmg * d.prowl.bite))));
            if (d.howl != null)
            {
                var K = d.howl;
                traits.Add(("Стая", "до " + JsNum.ToString(K.pack) + " волков кружат в " + JsNum.ToString(K.ring) + " шагах от тебя и не кусают, пока она не завоет; рядом с ней они " + (K.tough == 4 ? "вчетверо" : "в " + JsNum.ToString(K.tough) + " раза") + " крепче"));
                traits.Add(("Вой", "через " + JsNum.ToString(K.tell).Replace(".", ",") + " с стая разом бросается туда, куда ты идёшь: укус " + JsNum.ToString(JsMath.Round(ENEMIES[K.kin].dmg * K.bite)) + ". Сверни, когда красный круг замер, и волки столкнутся: потеряют половину здоровья и " + JsNum.ToString(K.daze) + " с пролежат оглушённые"));
                traits.Add(("Без вожачки", "сразишь её, и стая " + JsNum.ToString(K.scare) + " с бежит от тебя"));
            }
            if (d.gaze != null) traits.Add(("Взгляд", "стоит, пока ты смотришь в его сторону (куда шёл последний раз; вбок тоже видно); за спиной в " + JsNum.ToString(JsMath.Round(d.gaze.far)) + " шагах и ближе скачет к тебе"));
            if (d.tongue != null) traits.Add(("Язык", "сидя между прыжками, ловит колдовской сгусток в " + JsNum.ToString(d.tongue.reach) + " шагах от себя; потом " + JsNum.ToString(d.tongue.cd).Replace(".", ",") + " с переваривает"));
            if (d.jab != null) traits.Add(("Клюв", "ждёт в луже у тебя на пути; подойдёшь на " + JsNum.ToString(d.jab.reach) + " шагов — втянет шею и ударит по прямой туда, куда ты идёшь: на " + JsNum.ToString(d.jab.dmg) + ". Кто первый на линии, тому и удар: врагу " + JsNum.ToString(d.jab.foe) + ", мелочь глотает целиком"));
            if (d.rides != null)
            {
                traits.Add(("Седоки", "берёт до трёх пыльников, скелетов или скорпионов, вепря с одним из них либо одного тролля и высаживает их там, куда ты идёшь; место за " + JsNum.ToString(d.rides.@lock).Replace('.', ',') + " с проступит на песке"));
                traits.Add(("Сбитый", "седоки падают: теряют половину здоровья и " + JsNum.ToString(d.rides.daze).Replace('.', ',') + " с лежат. Ковёр " + JsNum.ToString(d.rides.rug.life) + " с ждёт на песке: встань на него, и он " + JsNum.ToString(d.rides.rug.air).Replace('.', ',') + " с понесёт тебя над толпой"));
            }
            if (d.gaggle != null)
            {
                traits.Add(("Выводок", "гусак и " + JsNum.ToString(d.gaggle.n - 1) + " гуся ходят гуськом; у гусака здоровья " + JsNum.ToString(JsMath.Round(d.hp * d.gaggle.lead))));
                traits.Add(("Погоня", "побежишь от них, растопырят крылья и " + JsNum.ToString(d.gaggle.@long) + " с бегут быстрее тебя"));
                traits.Add(("Испуг", "пойдёшь прямо на них, и вблизи они струсят: " + JsNum.ToString(d.gaggle.run).Replace('.', ',') + " с мчатся туда, куда шёл ты, никого не кусают и сшибают врагов на пути. Каждый теряет " + JsNum.ToString(JsMath.Round(d.gaggle.cut * 100)) + "% здоровья, элита " + JsNum.ToString(JsMath.Round(d.gaggle.elite * 100)) + "%"));
            }
            if (d.plague != null)
            {
                traits.Add(("Поодиночке", "мирная: скачет поодаль, не кусается и сама от тебя отпрыгивает"));
                traits.Add(("Рой", "собьются " + JsNum.ToString(d.plague.need) + " и больше, потемнеют и через " + JsNum.ToString(d.plague.stir).Replace('.', ',') + " с пролетят по полосе на земле: чем их больше, тем больнее, восемь жалят на " + JsNum.ToString(JsMath.Round(d.dmg * (d.plague.bite + d.plague.each * 8)))));
                traits.Add(("Проредить", "останется меньше " + JsNum.ToString(d.plague.least) + ", пока темнеют, и рой не взлетит. Грачи клюют её с земли"));
            }
            if (d.toss != null) traits.Add(("Серп", "в " + JsNum.ToString(d.toss.near) + " шагах поднимает серп, и на земле ложится петля: серп летит по ней туда, куда ты идёшь, и назад ей в руку. Тебя режет на " + JsNum.ToString(d.toss.dmg) + ", врагов на петле на " + JsNum.ToString(d.toss.cut) + "; внутри петли безопасно"));
            if (d.elk != null) { traits.Add(("Нрав", "мирный: бредёт мимо и никого не трогает, твоё оружие в него не целится. Заденешь его ударом по площади или шальным выстрелом, и он рассвирепеет"));
              traits.Add(("Рога", "рассвирепев, " + (d.elk.charges == 3 ? "трижды" : JsNum.ToString(d.elk.charges) + " раза") + " бросается на тебя по прямой; врагов на пути бьёт на " + JsNum.ToString(d.elk.gore) + " и " + JsNum.ToString(JsMath.Round(d.elk.part * 100)) + "% их здоровья и раскидывает")); }
            if (d.straw != null) traits.Add(("Солома", "подожжённый горит в " + (d.straw.burn == 2 ? "два" : JsNum.ToString(d.straw.burn)) + " раза сильнее"));
            if (d.hear != null) traits.Add(("Слух", "слышит шаги за " + JsNum.ToString(d.hear.r) + " шагов (крадущегося ближе), рывок в " + num1(d.hear.loud) + " раза дальше; на бегу бьёт на " + JsNum.ToString(JsMath.Round(d.dmg * d.hear.bite)) + ". Замри на " + num1(d.hear.still) + " с, и он тебя потеряет"));
            if (d.siege != null) traits.Add(("Болт", "бьёт на " + JsNum.ToString(d.siege.dmg) + " по красной линии и пробивает врагов на " + JsNum.ToString(d.siege.foe) + "; " + JsNum.ToString(d.siege.shots) + " выстрела с одной рогатины"));
            if (d.sap != null) traits.Add(("Заряд", "тлеет, пока не подойдёшь; тогда через " + num1(d.sap.fuse) + " с бьёт на " + JsNum.ToString(d.sap.dmg) + ", врагов в круге на " + JsNum.ToString(d.sap.foeDmg)));
            if (d.muck != null) traits.Add(("Тина", "ком бьёт на " + JsNum.ToString(d.muck.dmg) + ", лужа держит " + JsNum.ToString(d.muck.life) + " секунд"));
            if (d.rope != null) traits.Add(("Верёвка", "ходят парой, верёвка бьёт на " + JsNum.ToString(JsMath.Round(d.dmg * d.rope.mul)) + " и путает ноги на " + num1(d.rope.t) + " с"));
            if (d.dam != null) traits.Add(("Запруда", JsNum.ToString(d.dam.n) + " брёвен поперёк пути, стоит " + JsNum.ToString(d.dam.life) + " секунд, держит и врагов"));
            if (d.ring != null) traits.Add(("Кольцо", "бьёт на " + JsNum.ToString(d.ring.hurt) + ", в нём " + JsNum.ToString(d.ring.gaps) + " просвета"));
            if (d.slam != null) traits.Add(("Глыба", "издали, бьёт на " + JsNum.ToString(JsMath.Round(d.dmg * CONFIG.guardThrow.mul))));
            if (d.blow != null) traits.Add(("Порыв", "клин на " + JsNum.ToString(d.blow.len) + " шагов, песок сечёт на " + JsNum.ToString(JsMath.Round(d.dmg * d.blow.sting))));
            if (d.numb != null) traits.Add(("Обморожение", JsNum.ToString(d.numb.t) + " секунды всё оружие бьёт в " + (1 / d.numb.rate).ToString("0.0", System.Globalization.CultureInfo.InvariantCulture).Replace('.', ',') + " раза реже"));
            if (d.chainBall != null) traits.Add(("Ядро", "кружит на " + JsNum.ToString(d.chainBall.R) + " шагов, бьёт на " + JsNum.ToString(JsMath.Round(d.dmg * d.chainBall.mul)) + ", задевает и своих"));
            if (d.rank != null) { traits.Add(("Ход", "только прямо; рывок до " + JsNum.ToString(d.rank.far) + " шагов бьёт на " + JsNum.ToString(JsMath.Round(d.dmg * d.rank.bite)) + " и давит своих")); traits.Add(("Камень", "целая держит " + JsNum.ToString(JsMath.Round((1 - d.rank.cut) * 100)) + "% удара, а застряв, получает на " + JsNum.ToString(JsMath.Round((d.rank.frail - 1) * 100)) + "% больше")); }
            if (d.stove != null) {
                traits.Add(("Тяга", JsNum.ToString(d.stove.draw).Replace('.', ',') + " с тянет в топку всё перед собой: врагов глотает, тебя обожжёт на " + JsNum.ToString(JsMath.Round(d.dmg * d.stove.bite)) + " и выплюнет"));
                traits.Add(("Караваи", "один за каждых " + JsNum.ToString(d.stove.per) + " съеденных, лечит " + JsNum.ToString(d.stove.heal) + " здоровья; голодная плюёт углями"));
                traits.Add(("Перекормишь", "на " + JsNum.ToString(d.stove.need) + "-м враге лопнет и ударит всех вокруг"));
                traits.Add(("Кирпич", "за закрытой дверцей удары слабее на " + JsNum.ToString(JsMath.Round((1 - d.stove.closed) * 100)) + "%, в открытую топку сильнее на " + JsNum.ToString(JsMath.Round((d.stove.opened - 1) * 100)) + "%"));
            }
            if (d.hose != null) {
                traits.Add(("Вода", "до " + JsNum.ToString(d.hose.water) + " с бьёт из шланга на " + JsNum.ToString(d.hose.reach) + " шагов и поворачивает за тобой: отталкивает и ранит, сносит врагов и тушит огонь. Пока он занят, урон по нему меньше на " + JsNum.ToString(JsMath.Round((1 - d.hose.guard) * 100)) + "%"));
                traits.Add(("Наступи на шланг", "вода встанет, а шланг за " + JsNum.ToString(d.hose.swell).Replace('.', ',') + " с раздуется. Из швов бьёт вода и отпихивает тех, кто рядом"));
                traits.Add(("Сойди", "и пожарный до " + JsNum.ToString(d.hose.fly[1]).Replace('.', ',') + " с полетит на шланге по толпе: кого заденет, потеряет " + JsNum.ToString(JsMath.Round(d.hose.share * 100)) + "% здоровья, элита " + JsNum.ToString(JsMath.Round(d.hose.own * 100)) + "%. Потом он " + JsNum.ToString(d.hose.sit).Replace('.', ',') + " с сидит в луже, урон по нему больше на " + JsNum.ToString(JsMath.Round((d.hose.frail - 1) * 100)) + "%, а тебе +" + JsNum.ToString(d.hose.heal) + " здоровья и кристаллы"));
            }
            if (d.wrap != null) {
                traits.Add(("Бинт", "бросит конец бинта и поймает тебя за ногу. Останешься рядом, за " + JsNum.ToString(d.wrap.swath).Replace('.', ',') + " с спеленает: ранит, и " + JsNum.ToString(d.wrap.hold).Replace('.', ',') + " с простоишь, как куколка. Рывок рвёт пелёнки"));
                traits.Add(("Беги от неё", "бинт натянется, и мумия волчком покатится следом. Каждый из " + JsNum.ToString(d.wrap.coils) + " витков отнимет у врагов рядом " + JsNum.ToString(JsMath.Round(d.wrap.share * 100)) + "% здоровья, у элиты " + JsNum.ToString(JsMath.Round(d.wrap.own * 100)) + "%, а кто попадёт под натянутый бинт, споткнётся"));
                traits.Add(("Подштанники", "размоталась вся: скелет стесняется " + JsNum.ToString(d.wrap.bare).Replace('.', ',') + " с и получает вдвое больше урона, толпа вокруг хохочет, а тебе +" + JsNum.ToString(d.wrap.heal) + " здоровья и кристаллы"));
            }
            if (d.rink != null) {
                traits.Add(("Прорезь", "прыгнет и за " + JsNum.ToString(d.rink.turn).Replace('.', ',') + " с вырежет кольцо вокруг тебя. Замкнёт, и льдина перевернётся: враги на ней потеряют " + JsNum.ToString(JsMath.Round(d.rink.share * 100)) + "% здоровья, элита " + JsNum.ToString(JsMath.Round(d.rink.own * 100)) + "%, а тебя ранит и остудит"));
                traits.Add(("Сойди последним", "дай толпе собраться на льдине и шагни за прорезь перед самым концом. " + JsNum.ToString(d.rink.six) + " врагов в воде, и судьи поднимут 6,0, а на лёд полетят цветы с кристаллами"));
                traits.Add(("Подножка", "налети на него, пока он режет: укатится сквозь толпу, отнимая " + JsNum.ToString(JsMath.Round(d.rink.bowlShare * 100)) + "% здоровья, и " + JsNum.ToString(d.rink.down).Replace('.', ',') + " с пролежит, получая на " + JsNum.ToString(JsMath.Round((d.rink.frail - 1) * 100)) + "% больше"));
            }
            if (d.whistle != null) {
                traits.Add(("Свист", "нагребёт горку, влезет и свистнет " + JsNum.ToString(d.whistle.beats) + " раза, каждый раз краснее. Всех, до кого дойдёт кольцо, сносит прочь от горки, а кто налетит на тебя, ранит на " + JsNum.ToString(JsMath.Round(d.whistle.bite * 100)) + "% своего удара"));
                traits.Add(("Царь горы", "взбеги на горку: рак скатится и " + JsNum.ToString(d.whistle.back).Replace('.', ',') + " с лежит на спине, получая на " + JsNum.ToString(JsMath.Round((d.whistle.frail - 1) * 100)) + "% больше, а свистулька твоя"));
                traits.Add(("Своя свистулька", JsNum.ToString(d.whistle.shrill) + " свиста, раз в " + JsNum.ToString(d.whistle.each) + " с: отбрасывают всех вокруг, глушат и отнимают " + JsNum.ToString(JsMath.Round(d.whistle.share * 100)) + "% здоровья"));
            }
            if (d.lace != null) {
                traits.Add(("Нитки", "до " + JsNum.ToString(d.lace.n) + " врагов разом; вздёрнет их, а красные круги побегут за тобой; когда круги замрут, куклы прыгнут туда и ранят на " + JsNum.ToString(JsMath.Round(d.dmg * d.lace.bite)) + ". На нитке враг получает лишь " + JsNum.ToString(JsMath.Round(d.lace.guard * 100)) + "% удара"));
                traits.Add(("Порвать", "пробеги сквозь нитку: враг рухнет, потеряет " + JsNum.ToString(JsMath.Round(d.lace.part * 100)) + "% здоровья и полежит. После " + JsNum.ToString(d.lace.need) + " порванных она " + JsNum.ToString(d.lace.tangle).Replace('.', ',') + " с барахтается в своём кружеве и получает на " + JsNum.ToString(JsMath.Round((d.lace.frail - 1) * 100)) + "% больше"));
                traits.Add(("Сразить её", "все, кто висел на нитках, упадут и потеряют половину здоровья"));
            }
            if (d.lode != null) {
                traits.Add(("Железо", "летит к нему по красным полосам: бьёт тебя на " + JsNum.ToString(JsMath.Round(d.dmg * d.lode.hurt)) + ", а врагов на пути на " + JsNum.ToString(d.lode.foe) + " и ещё на треть их здоровья"));
                traits.Add(("Латы", "в железе держит " + JsNum.ToString(JsMath.Round((1 - d.lode.guard) * 100)) + "% удара, а раскидав его, лежит без сил и получает на " + JsNum.ToString(JsMath.Round((d.lode.frail - 1) * 100)) + "% больше"));
                traits.Add(("Подобрать", "каждая железка стоит монету; не осталось ни одной, и он гудит впустую"));
            }
            if (d.mime != null) { traits.Add(("Танец", JsNum.ToString(d.mime.dur) + " секунд повторяет твои шаги за чертой; кого заденет, режет, а после " + JsNum.ToString(d.mime.need) + " порезов разбивается")); traits.Add(("Черта", "наступишь — потеряешь " + JsNum.ToString(JsMath.Round(d.dmg * d.mime.bump)) + ", а рывок разобьёт её даром")); }
            if (d.flax != null) {
                traits.Add(("Сказ про лён", JsNum.ToString(d.flax.n) + " примет за " + JsNum.ToString(d.flax.ask) + " секунд; каждая держит врагов в " + JsNum.ToString(d.flax.bind.r) + " шагах от себя " + JsNum.ToString(d.flax.bind.t).Replace('.', ',') + " с"));
                traits.Add(("Доскажешь", "серп обойдёт круг в " + JsNum.ToString(d.flax.reap.r) + " шага: у врагов " + JsNum.ToString(JsMath.Round(d.flax.reap.part * 100)) + "% здоровья долой. А рубаха примет на себя " + JsNum.ToString(d.flax.shirt) + " ран"));
                traits.Add(("Не успеешь", "станет врагом и ударит серпом на " + JsNum.ToString(JsMath.Round(d.dmg * d.flax.wrath.hurt)) + ", до " + JsNum.ToString(d.flax.wrath.n) + " раз"));
            }
            if (d.jinn != null) {
                traits.Add(("Ладони", "сходятся там, куда бежит герой: ранят его на " + JsNum.ToString(JsMath.Round(d.dmg * d.jinn.clap.hurt)) + ", а врагов между ними на половину здоровья"));
                traits.Add(("Лампа", "потри её, и джинн исполнит " + JsNum.ToString(d.jinn.wish.n) + " желания: вылечит, хлопнет по толпе или осыплет золотом. Лампа сражённого лежит ещё " + JsNum.ToString(d.jinn.lie) + " секунд"));
            }
            if (d.knife != null) {
                traits.Add(("Нож", "воткнёт в пень и встанет волком на " + JsNum.ToString(d.knife.dur) + " секунд; пока нож в пне, сражённый волк поднимется до " + JsNum.ToString(d.knife.most) + " раз"));
                traits.Add(("Выдернешь", "нож сам полетит в волка и сразит его, а всех на пути и рядом с ним ранит на " + JsNum.ToString(d.knife.cut) + " и ещё половину их здоровья"));
            }
            if (d.lay != null) traits.Add(("Кладка", "яйцо раз в " + JsNum.ToString(d.lay.every) + " секунд, не больше " + JsNum.ToString(d.lay.max) + " сразу"));
            if (d.egg != null) traits.Add(("Вылупится", "через " + JsNum.ToString(d.egg.hatch) + " секунд, " + JsNum.ToString(d.egg.n) + " уголька"));
            if (d.banner != null) traits.Add(("Знамя", "враги в " + JsNum.ToString(d.banner.r) + " шагах от него быстрее на " + JsNum.ToString(JsMath.Round((d.banner.speed - 1) * 100)) + "%"));
            traits.Add(("Где", string.Join(", ", beastMaps(id).ConvertAll(m => MAPS[m].name))));
            traits.Add(("Побеждено", fmtNum(Or(meta.beasts[id], 0))));
            if (meta.wounds[id] >= 1)
                traits.Add(("Ранил тебя", fmtNum(JsMath.Round(meta.wounds[id])) + " здоровья" + (T(meta.felled[id]) ? ", сразил " + JsNum.ToString(meta.felled[id]) + " " + timesWord(meta.felled[id]) : "")));
            var hero = Div("bhero" + (C != null ? " chain" : ""));
            if (C != null) foreach (var f in new[] { 3, 2, 1 }) hero.Add(Pic(icon(C.part, 4, f)));
            hero.Add(Pic(beastPic(id, false, C != null ? 68 : 96)));
            Page(hero, d.name, d.boss ? (d.final ? "Владыка" : "Страж") : null, LORE[id], traits, hurtTip(id), back);
        }

        void showMapEvent(string id, Action back)
        {
            var E = evInfo(id); double n = Or(meta.evs[id], 0), hurt = E.hurt != null ? meta.wounds[E.hurt] : double.NaN;
            string tip = E.tip ?? (E.hurt != null && UiText.HURT_TIP.TryGetValue(E.hurt, out var ht) ? ht : null);
            var traits = new List<(string, string)> { ("Где", MAPS[E.map].name), ("Встречено", fmtNum(n) + " " + timesWord(n)) };
            if (hurt >= 1) traits.Add(("Ранило тебя", fmtNum(JsMath.Round(hurt)) + " здоровья"));
            Page(Div("bhero", Pic(evPic(id, false, 96))), E.name, "Событие карты", E.text, traits, tip, back);
        }

        void showGift(string id, Action back)
        {
            var G = UiText.GIFT_INFO.TryGetValue(id, out var g) ? g : new GiftInfo(); double n = Or(meta.gifts[id], 0);
            var traits = new List<(string, string)> { ("Знак", G.sign ?? ""), ("Встречено", fmtNum(n) + " " + timesWord(n)) };
            Page(Div("bhero", Pic(giftPic(id, false, 4))), CONFIG.elite.traits[id].name, "Дар элиты", G.text, traits, G.tip, back);
        }

        // ---------- Летопись ----------
        static readonly Dictionary<string, (string pic, string label)> REC_INFO = new Dictionary<string, (string, string)>
        {
            ["k"] = ("iSkull", "врагов за забег"), ["lv"] = ("s:gemBlue", "уровень"), ["g"] = ("iCoin", "золота за забег"),
            ["td"] = ("iMight", "урона одним оружием"), ["n"] = ("iEclipse", "в Вечной ночи"), ["st"] = ("iStreak", "врагов одной серией"),
        };
        static string recVal(string k, double v) => k == "lv" ? JsNum.ToString(v) : k == "n" ? fmt(v) : fmtNum(v);
        static readonly Dictionary<string, string[]> CHRON_RES = new Dictionary<string, string[]>
        {
            ["win"] = new[] { "Победа", "win" }, ["night"] = new[] { "Вечная ночь", "night" }, ["dead"] = new[] { "Пал", "dead" }, ["quit"] = new[] { "Брошен", "quit" },
        };
        static string chronDay(string key) => string.IsNullOrEmpty(key) ? "" : key == dayKey() ? "сегодня" : key == dayKey(-1) ? "вчера" : dayLabel(key);
        static string hoursLabel(double sec) { double m = Math.Floor(sec / 60), h = Math.Floor(m / 60); return h > 0 ? h + " ч " + m % 60 + " мин" : m + " мин"; }

        void showChronicle(Action back)
        {
            var R = meta.recs; var M = R.maps;
            openPanel("shrine");
            panel.Add(Text("h2", "Летопись"));
            panel.Add(Text("sub", T(R.n) ? fmtNum(R.n) + " " + runsWord(R.n) + " · в бою " + hoursLabel(Or(R.time, 0)) + " · побеждено " + fmtNum(Or(R.kills, 0)) : "Здесь появятся твои забеги"));
            if (T(R.n))
            {
                panel.Add(Text("lbl", "Рекорды"));
                var tops = Div("rtops"); var TOP = runRecords(meta);
                foreach (var k in REC_KEYS)
                {
                    var r = TOP[k]; var I = REC_INFO[k];
                    string w = k == "td" && r != null && r.w != null && WEAPONS.Has(r.w) ? r.w : null;
                    var pic = w != null ? armPic(w, false, 2) : I.pic.StartsWith("s:") ? spritePic(I.pic.Substring(2)) : icon(I.pic);
                    if (r == null || !T(r.v)) { tops.Add(Div("rtop none", Pic(pic), Div("rt", Text("b", "—"), Text("s", I.label)))); continue; }
                    string where = (HEROES.Has(r.h ?? "") ? HEROES[r.h].name : "") + (MAPS.Has(r.m ?? "") ? " · " + MAPS[r.m].name : "") + (r.day != null ? " · " + chronDay(r.day) : "");
                    tops.Add(Div("rtop", Pic(pic), Div("rt", Div("rl", Text("b", recVal(k, r.v)), Text("s", I.label + (w != null ? ": " + WEAPONS[w].name : ""))), Text("i", where))));
                }
                panel.Add(tops);
            }
            panel.Add(Text("lbl", "Карты"));
            var maps = Div("crecs");
            foreach (var id in MAPS.Keys)
            {
                var r = M?[id]; bool open = mapUnlocked(meta, id);
                var c = Div("crec" + (open ? "" : " locked"), Pic(mapPic(id), "mp"), Text("b", MAPS[id].name));
                if (r != null && r.runs > 0) { c.Add(Text("s", "Лучшее <b>" + fmt(r.best) + "</b>")); c.Add(Text("s", "Побед <b>" + JsNum.ToString(r.wins) + "</b> из " + JsNum.ToString(r.runs))); }
                else c.Add(Text("s", open ? "Ещё не было забегов" : "Карта закрыта"));
                maps.Add(c);
            }
            panel.Add(maps);
            var HR = heroRecs(meta);
            panel.Add(Text("lbl", "Герои · победили Владыку " + JsNum.ToString(heroesWon(meta, null)) + " из " + HEROES.Count));
            var heroes = Div("crecs heroes");
            foreach (var id in HEROES.Keys)
            {
                var r = HR[id]; bool open = heroUnlocked(meta, id);
                var c = Div("crec hero" + (open ? "" : " locked") + (r != null && r.wins > 0 ? " won" : ""), Pic(portrait(id), "pt"), Text("b", HEROES[id].name));
                if (r != null && r.runs > 0) { c.Add(Text("s", "Лучшее <b>" + fmt(r.best) + "</b>")); c.Add(Text("s", "Побед <b>" + JsNum.ToString(r.wins) + "</b> из " + JsNum.ToString(r.runs))); }
                else c.Add(Text("s", open ? "Ещё не было забегов" : "Герой не открыт"));
                heroes.Add(c);
            }
            panel.Add(heroes);
            panel.Add(Text("lbl", "Последние забеги" + (meta.runs.Count > 0 ? " · " + meta.runs.Count : "")));
            var list = Div("slist chron");
            foreach (var e in meta.runs)
            {
                var res = CHRON_RES.TryGetValue(e.r ?? "", out var rr) ? rr : CHRON_RES["dead"];
                string hero = HEROES.Has(e.h ?? "") ? e.h : "wanderer";
                var arms = Div("carms");
                if (e.w != null) foreach (var id in e.w) if (WEAPONS.Has(id)) arms.Add(Pic(armPic(id, false, 2), id == e.top ? "top" : null));
                var tags = new List<VisualElement>();
                if (T(e.dy)) tags.Add(Div("tg", Pic(icon("iDaily")), Text(null, "Вызов дня")));
                if (e.c != null && e.c.Count > 0) tags.Add(Text(null, "испытаний: " + e.c.Count));
                if (e.r == "night") tags.Add(Text(null, "ночь " + fmt(e.n) + (T(e.lords) ? " · Владыка пал ещё " + JsNum.ToString(e.lords) + " " + timesWord(e.lords) : "")));
                if (!string.IsNullOrEmpty(e.by)) tags.Add(Div("tg", Pic(hurtPic(e.by)), Text(null, "сразил: " + hurtName(e.by))));
                var main = Div("cmain", Text("b", "<color=" + (res[1] == "win" ? "#ffd54a" : res[1] == "night" ? "#ff7a8a" : "#b9addb") + ">" + res[0] + "</color> " + fmt(e.t)),
                    Text("s", (MAPS.Has(e.m ?? "") ? MAPS[e.m].name : "") + " · " + chronDay(e.day)));
                if (tags.Count > 0)
                {
                    var tg = Div("ctag");
                    for (int i = 0; i < tags.Count; i++) { if (i > 0) tg.Add(Text(null, " · ")); tg.Add(tags[i]); }
                    main.Add(tg);
                }
                main.Add(arms);
                var nums = Div("cnum", Text(null, "ур. <b>" + JsNum.ToString(e.lv) + "</b>"), Text(null, "<b>" + fmtNum(e.k) + "</b> врагов"), Div("cg", Pic(icon("iCoin")), Text(null, fmtNum(e.g))));
                list.Add(Div("crow " + res[1], Pic(portrait(hero), "pt"), main, nums));
            }
            if (meta.runs.Count == 0) list.Add(Text("cempty", "Пока пусто. Сыграй забег, и он ляжет сюда строчкой."));
            panel.Add(list);
            panel.Add(Done(back));
        }

        // ---------- Оружейная ----------
        static string mastText(double n)
        {
            var M = CONFIG.mastery; double r = masteryRank(n);
            string now = r > 0 ? mastName(r) : "";
            if (r >= M.steps.Length) return now;
            return now + (r > 0 ? " · " : "") + "до " + M.of[(int)r] + " ещё " + fmtNum(M.steps[(int)r] - n) + " · +" + JsNum.ToString(M.gold[(int)r]) + " золота";
        }

        void showArmory(Action back)
        {
            var known = evolutionsKnown(meta, null); var arms = meta.arms; var K = meta.armKills;
            openPanel("shrine");
            panel.Add(Text("h2", "Оружейная"));
            panel.Add(Text("sub", "Эволюций открыто " + known.Count + " из " + WEAPONS_EVOLVED.Count));
            var grid = Div("bgrid tall");
            var again = Again(() => showArmory(back));
            VisualElement Card(string id, bool dark, string label, double count, double rank = 0)
            {
                var b = Btn("bcard arm" + (dark ? " unknown dim" : ""), () => { sfx.play("gem"); showArm(id, again); }, Pic(armPic(id, dark)));
                if (rank > 0) b.Add(Pic(icon(MAST_ICON[(int)rank]), "mast"));
                b.Add(Text("b", label));
                if (T(count)) b.Add(Text("n", "×" + fmtNum(count)));
                return b;
            }
            grid.Add(Text("bsec", "Оружие"));
            foreach (var kv in WEAPONS) if (!kv.Value.evolved) grid.Add(Card(kv.Key, false, kv.Value.name, arms[kv.Key], masteryRank(Or(K[kv.Key], 0))));
            grid.Add(Text("bsec", "Эволюции"));
            foreach (var id in WEAPONS_EVOLVED.Keys) grid.Add(known.Contains(id) ? Card(id, false, WEAPONS[id].name, arms[id]) : Card(id, true, "???", 0));
            grid.Add(Text("bsec", "Предметы"));
            foreach (var kv in PASSIVES) grid.Add(Card(kv.Key, false, kv.Value.name, 0));
            panel.Add(grid);
            panel.Add(Done(back));
        }

        void showArm(string id, Action back)
        {
            var W = WEAPONS[id]; var P = PASSIVES[id]; var arms = meta.arms;
            string title, sub = null, lore; var traits = new List<(string, string)>();
            var known = evolutionsKnown(meta, null);
            if (P != null)
            {
                title = P.name; lore = P.text;
                traits.Add(("Уровней", JsNum.ToString(P.max)));
                if (P.with != null && P.with.Length > 0)
                {   // a companion item: one weapon, or any of a few
                    var ws = new List<string>(); foreach (var w in P.with) ws.Add("«" + WEAPONS[w].name + "»");
                    traits.Add(("Выпадает", ws.Count == 1 ? "только вместе с " + ws[0] : "только тому, у кого есть " + string.Join(", ", ws.GetRange(0, ws.Count - 1)) + " или " + ws[ws.Count - 1]));
                }
                if (T(P.dashes)) traits.Add(("Выпадает", "после " + JsNum.ToString(P.dashes) + " рывков за забег"));
                if (Js.T(P.tweaks)) traits.Add(("Выпадает", "после переброса или изгнания карточек за забег"));
                if (P.free) traits.Add(("Место", "не занимает место под предмет"));
                foreach (var kv in WEAPONS_EVOLVED)
                    if (kv.Value.needs == id) traits.Add(("Эволюция", "«" + WEAPONS[kv.Value.from].name + "» → " + (known.Contains(kv.Key) ? "«" + kv.Value.name + "»" : "???")));
            }
            else if (W.evolved)
            {
                bool k = known.Contains(id);
                title = k ? W.name : "???"; sub = "Эволюция";
                lore = k ? W.desc : "Эта эволюция ещё не создана.";
                traits.Add(("Из", "«" + WEAPONS[W.from].name + "» на максимуме")); traits.Add(("Нужно", "«" + PASSIVES[W.needs].name + "»")); traits.Add(("Как", "Сундук стража или элиты"));
                if (k) traits.Add(("Создано", fmtNum(Or(arms[id], 0))));
            }
            else
            {
                var ev = evolutionOf(id); bool evKnown = false;
                if (ev != null) foreach (var e in known) if (WEAPONS_EVOLVED[e] == ev) evKnown = true;
                title = W.name; lore = W.desc;
                for (int i = 0; i < W.levels.Length; i++) traits.Add(("Ур. " + (i + 2), W.levels[i].text));
                if (ev != null) traits.Add(("Эволюция", (evKnown ? "«" + ev.name + "»" : "???") + ": максимум + «" + PASSIVES[ev.needs].name + "»"));
                traits.Add(("Забегов", fmtNum(Or(arms[id], 0))));
                traits.Add(("Сражено", fmtNum(Or(meta.armKills[id], 0)))); traits.Add(("Мастерство", mastText(Or(meta.armKills[id], 0))));
            }
            bool dark = W != null && W.evolved && !known.Contains(id);
            Page(Div("bhero", Pic(armPic(id, dark, 6))), title, sub, lore, traits, null, back);
        }
    }
}
