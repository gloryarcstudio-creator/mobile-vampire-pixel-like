// main.js: the cards over the field — a new level or a chest (showChoice), the omens (showOmen), the trader (showShop).
// The chest scene and «Жребий» are in App.Chest.cs, the cards' «было → станет» lines in App.Pause.cs.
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
        // a card: its number (keys 1–4), the picture, then the name with its badge, the text and a hint under it
        static VisualElement Card(string cls, int n, Texture2D pic, string name, VisualElement badge, string text, string hint, Action onClick) =>
            Card(cls, n, pic, name, badge, new List<VisualElement> { Text("ctext", text) }, hint, onClick);
        static VisualElement Card(string cls, int n, Texture2D pic, string name, VisualElement badge, List<VisualElement> lines, string hint, Action onClick)
        {
            var body = Div("cbody", Div("chead", Text("cname", name), badge));
            foreach (var l in lines) body.Add(l);
            if (!string.IsNullOrEmpty(hint)) body.Add(Text("chint", hint));
            return Btn(cls, onClick, n > 0 ? Text("cnum", n.ToString()) : null, Pic(pic, "cicon"), body);
        }

        // a short guard so a finger that was steering (or still tapping) does not pick a card by accident
        static void Guard(VisualElement holder, long ms, Func<bool> stillOn)
        {
            if (ms <= 0) return;
            var list = new List<VisualElement>(holder.Children());
            var was = list.ConvertAll(b => b.enabledSelf);
            foreach (var b in list) b.SetEnabled(false);
            holder.schedule.Execute(() =>
            {
                if (!stillOn()) return;
                for (int i = 0; i < list.Count; i++) list[i].SetEnabled(was[i]);
            }).StartingIn(ms);
        }

        void showChoice(bool fresh)
        {
            bool isChest = game.pendingChests > 0 && game.pendingLevels == 0;
            string ck = isChest ? chestTurn(game) : null;
            bool big = ck == "big", more = ck == "more";   // Сундук стража: two rewards, one scene
            var choices = currentOffer(game);
            bool isEvo = choices.Count > 0 && choices[0].kind == "evolve";
            persistRun();
            var tip = panelTip(isEvo ? null : isChest ? "chest" : "choice");
            bool beyond = choices.Exists(c => c.kind == "boon") && !choices.Exists(c => c.kind == "weapon" || c.kind == "passive");   // Сверх предела
            bool kit = game.kitTurn && !isChest;   // Походный мешок: the pack opened at the start of the run
            string sub = kit ? "Выбери, что взять в дорогу" : isEvo ? "Оружие готово переродиться" : beyond ? "Всё оружие и предметы на пределе. Бери дары"
                : more ? "Вторая награда из сундука стража" : big ? "В сундуке стража две награды. Выбери первую" : isChest ? "Выбери награду"
                : "Уровень " + JsNum.ToString(game.level) + ". Выбери улучшение";
            bool opening = isChest && fresh && !more, fated = fateOn(game);
            mode = "choice";
            input.reset();
            openPanel("choice");
            panel.Add(Text("h2", kit ? "Походный мешок" : isEvo ? "Эволюция!" : big || more ? "Сундук стража!" : isChest ? "Сундук!" : "Новый уровень!"));
            var subEl = Text("sub", sub);
            var cards = Div("cards");
            var tweak = Div("tweak");
            panel.Add(subEl);
            VisualElement chest = null;
            if (opening) { chest = Div("chestwrap"); panel.Add(chest); }
            panel.Add(cards); panel.Add(tweak);
            if (tip != null) panel.Add(tip);
            bool banishing = false, picking = false;
            Action land = null;

            // the picked card lights up and the others drop back for a blink before the field returns, with a bright
            // click (an evolution and a gift have sounds of their own)
            void take(int i)
            {
                if (picking) return;
                string kind = game.offer != null && i < game.offer.Count ? game.offer[i].kind : null;
                if (!takeOffer(game, i)) return;
                input.takeDash();   // a Space that skipped the chest scene is not a dash
                if (kind == "weapon" || kind == "passive") sfx.play("pick");
                picking = true;
                int j = 0;
                foreach (var b in cards.Children()) { b.SetEnabled(false); b.AddToClassList(j++ == i ? "chosen" : "passed"); }
                foreach (var b in tweak.Children()) b.SetEnabled(false);
                panel.schedule.Execute(() => { closePanel(); mode = "play"; }).StartingIn(170);
            }

            void draw(long guard, bool anim)
            {
                var offer = game.offer;
                cards.Clear();
                panelKeys.Clear();
                for (int i = 0; i < offer.Count; i++)
                {
                    var c = offer[i];
                    var d = describeChoice(c, game);
                    int at = i;
                    var badge = string.IsNullOrEmpty(d.badge) ? null
                        : Text("badge" + (d.badge == "Новое" ? " new" : d.badge == "Эволюция" ? " evo" : c.kind == "boon" ? " boon" : ""), d.badge);
                    var card = Card("card", i + 1, icon(d.icon), d.name, badge, cardLines(c, d.text), d.hint, () =>
                    {
                        if (fated) { land?.Invoke(); return; }   // «Жребий»: a tap only hurries it on
                        if (picking) return;
                        if (!banishing) { take(at); return; }
                        banishing = false;
                        if (banishOffer(game, at)) { sfx.play("banish"); persistRun(); }
                        draw(200, true);
                    });
                    if (fated) card.AddToClassList("fate");
                    cards.Add(card);
                    if (i < 4) panelKeys[KeyCode.Alpha1 + i] = card;
                }
                cards.EnableInClassList("banishing", banishing);
                cards.EnableInClassList("four", offer.Count > 3);   // Четырёхлистник: four cards sit closer to fit a phone
                subEl.text = fated ? "Жребий выбирает…" : banishing ? "Какую карточку изгнать? Она не выпадет до конца забега" : sub;
                double rl = rerollsLeft(game), bl = banishesLeft(game);
                bool showTweak = offerTweakable(game) && (T(rl) || T(bl) || T(game.stats.rerolls) || T(game.stats.banishes));
                tweak.Clear();
                tweak.style.display = showTweak ? DisplayStyle.Flex : DisplayStyle.None;
                var reroll = Btn("btn ghost", () => { if (rerollOffer(game)) { sfx.play("reroll"); persistRun(); draw(250, true); } },
                    Pic(icon("iDice"), "bicon"), Text(null, "Переброс <b>" + JsNum.ToString(rl) + "</b>"));
                reroll.SetEnabled(T(rl) && !banishing);
                var banish = Btn("btn ghost" + (banishing ? " on" : ""), () => { banishing = !banishing; sfx.play("gem"); draw(0, false); },
                    Pic(icon("iSeal"), "bicon"), Text(null, banishing ? "Отмена" : "Изгнать <b>" + JsNum.ToString(bl) + "</b>"));
                banish.SetEnabled(T(bl) || banishing);
                tweak.Add(reroll); tweak.Add(banish);
                if (showTweak) { panelKeys[KeyCode.R] = reroll; panelKeys[KeyCode.B] = banish; }
                if (anim) RevealCards(cards);
                if (!fated) Guard(cards, guard, () => !picking);
            }

            if (!opening)
            {
                draw(350, fresh);
                if (fated) land = fateSpin(cards, subEl, fresh, take);
                return;
            }
            // the chest opens first; the cards come once it has played or been tapped
            tweak.style.display = DisplayStyle.None;
            var fx = chestScene(isEvo ? describeChoice(choices[0], game).icon : null, () =>
            {
                chest.AddToClassList("done");
                StepIn(chest, 0, 300, 6, k => { chest.style.opacity = 1 - k; if (k >= 1) chest.style.display = DisplayStyle.None; });
                draw(300, true);
                if (fated) land = fateSpin(cards, subEl, true, take);
            }, big);
            chest.Add(fx);
            // a key skips the scene as a tap does
            panelKeys[KeyCode.Space] = fx; panelKeys[KeyCode.Return] = fx;
        }

        // Знамения: of three omens the hero keeps one to the end of the run
        void showOmen()
        {
            mode = "choice";
            input.reset();
            persistRun();
            openPanel("omen");
            panel.Add(Text("h2", "Знамение"));
            panel.Add(Text("sub", (game.omens != null && game.omens.Count > 0 ? "Небо снова подаёт знак" : "Небо подаёт знак")
                + ". Выбери одно: оно останется с тобой до конца забега"));
            var cards = Div("cards");
            panel.Add(cards);
            for (int i = 0; i < game.omenOffer.Count; i++)
            {
                var o = OMENS[game.omenOffer[i]];
                int at = i;
                var card = Card("card", i + 1, icon(o.icon), o.name, Text("badge omen", "Знамение"), o.text, null, () =>
                {
                    if (!takeOmen(game, at)) return;
                    handleEvents();
                    closePanel();
                    mode = "play";
                    persistRun();
                });
                cards.Add(card);
                if (i < 4) panelKeys[KeyCode.Alpha1 + i] = card;
            }
            Guard(cards, 400, () => true);   // a finger still steering does not pick one by accident
        }

        // Торговец: wares for the run's gold
        void showShop()
        {
            mode = "shop";
            input.reset();
            persistRun();
            openPanel("choice");
            panel.Add(Text("h2", "Торговец"));
            var sub = Text("sub", "");
            var wares = Div("cards");
            panel.Add(sub); panel.Add(wares);
            var leave = Btn("btn ghost", "Уйти", () =>
            {
                closeShop(game); handleEvents();
                closePanel(); mode = "play"; persistRun();
            });
            panel.Add(leave);
            bool locked = false;

            void draw(long guard)
            {
                var sh = game.shop;
                if (sh == null) return;
                sub.text = "Золото забега: <b><color=#ffd54a>" + JsNum.ToString(game.gold) + "</color></b>. Что потратишь здесь, не попадёт в кошелёк";
                wares.Clear();
                panelKeys.Clear();
                panelKeys[KeyCode.Escape] = leave;
                int n = 0;
                foreach (var id in sh.wares)
                {
                    var w = CONFIG.trader.wares[id];
                    double price = warePrice(game, id);
                    bool sold = sh.sold.Contains(id), @short = !sold && game.gold < price;
                    var badge = sold ? Text("badge price", "Куплено")
                        : Div("badge price" + (@short ? " short" : ""), Pic(icon("iCoin"), "bcoin"), Text(null, JsNum.ToString(price)));
                    var lines = new List<VisualElement> { Text("ctext", w.text) };
                    if (id == "whet" && !sold) lines.Add(whetLine());   // Точильный камень: what one more stone makes of the damage
                    var card = Card("card ware", ++n, icon(w.icon), w.name, badge, lines, null, () =>
                    {
                        if (locked || !buyWare(game, id)) return;
                        handleEvents(); updateHud(); persistRun();
                        draw(150);
                    });
                    card.SetEnabled(!(sold || @short));
                    wares.Add(card);
                    if (n <= 4) panelKeys[KeyCode.Alpha1 + n - 1] = card;
                }
                // a steering finger must not buy by accident: the wares look as ever but do not answer for a moment
                locked = true;
                wares.schedule.Execute(() => locked = false).StartingIn(guard);
            }

            draw(350);
        }
    }
}
