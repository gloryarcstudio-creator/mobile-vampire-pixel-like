// main.js: pop-ups (an achievement, an errand done, a foe new to the bestiary, a new evolution, a mastery rank), one
// after another, 3 s each, under the HUD. The HTML version slides one beside an open panel when there is room; here
// one waits until the panel closes.
using System;
using System.Collections.Generic;
using Twilight.Core;
using UnityEngine;
using UnityEngine.UIElements;
using static Twilight.Core.Config;
using static Twilight.Core.Sim;
using static Twilight.App.Ui;

namespace Twilight.App
{
    public sealed partial class App
    {
        sealed class ToastData { public Texture2D pic; public string head, line; }
        readonly List<ToastData> toasts = new List<ToastData>();
        VisualElement toastEl;
        Image toastPic;
        Label toastHead, toastLine;
        double toastAt = -1;
        const double TOAST_MS = 3000;

        void BuildToast()
        {
            toastEl = Div("toast");
            toastEl.name = "toast";
            toastEl.pickingMode = PickingMode.Ignore;
            toastPic = Pic(null, null);
            var words = Div("words");
            toastHead = Text("head", ""); toastLine = Text("line", "");
            words.Add(toastHead); words.Add(toastLine);
            toastEl.Add(toastPic); toastEl.Add(words);
            root.Add(toastEl);
            Show(toastEl, false);
        }

        void pushToast(Texture2D pic, string head, string line) => toasts.Add(new ToastData { pic = pic, head = head, line = line });

        void achToast(string id)
        {
            var a = ACHIEVEMENTS[id];
            pushToast(icon(aimHit == id ? "iAim" : "iTrophy"), a.name, (aimHit == id ? "Цель достигнута" : "Достижение") + " · +" + JsNum.ToString(a.gold) + " золота");
        }
        void questToast(Quest q)
        {
            if (q != null) pushToast(icon("iQuest"), "Поручение выполнено", q.text + " · +" + JsNum.ToString(CONFIG.quests.gold[(int)q.tier]) + " золота");
            else pushToast(icon("iQuest"), "Все поручения дня", "Награда · +" + JsNum.ToString(CONFIG.quests.bonus) + " золота");
        }

        // the first kill of a type the bestiary has never seen gets a pop-up
        void checkNewBeasts()
        {
            if (game.killsBy == null) return;
            foreach (var id in game.killsBy.Keys)
            {
                if (Js.T(meta.beasts[id]) || seenBeasts.Contains(id)) continue;
                seenBeasts.Add(id);
                pushToast(beastPic(id, false, 32), ENEMIES[id].name, "Новый враг в бестиарии");
            }
        }
        void checkNewArms()
        {
            foreach (var id in evolutionsKnown(null, game))
            {
                if (Js.T(meta.arms[id]) || seenBeasts.Contains("%" + id)) continue;
                seenBeasts.Add("%" + id);
                pushToast(armPic(id, false, 2), WEAPONS[id].name, "Новая эволюция в Оружейной");
            }
        }
        // Мастерство оружия: a weapon that reaches a rank mid-run gets a pop-up (the rank and its gold are banked with the run)
        static readonly string[] MAST_ICON = { "", "iMedal1", "iMedal2", "iMedal3" };
        static string mastName(double r) => CONFIG.mastery.names[(int)r - 1];
        void checkMastery()
        {
            var now = masteryOfRun(game, meta); var K = meta.armKills;
            foreach (var kv in now)
            {
                double r = masteryRank(kv.Value); string key = "#" + kv.Key + JsNum.ToString(r);
                if (r <= masteryRank(Js.Or(K[kv.Key], 0)) || seenBeasts.Contains(key)) continue;
                seenBeasts.Add(key);
                pushToast(icon(MAST_ICON[(int)r]), WEAPONS[kv.Key].name + ": " + mastName(r), "Мастерство оружия · +" + JsNum.ToString(CONFIG.mastery.gold[(int)r - 1]) + " золота после забега");
            }
        }

        // bestiary pictures: scaled by a whole number to about `box` pixels, or a dark silhouette
        static Texture2D beastPic(string id, bool dark = false, double box = 44)
        {
            string sp = ENEMIES[id].sprite;
            var sz = Render.spriteSize(sp);
            double px = Math.Max(1, Math.Floor(box / Math.Max(sz.w, sz.h)));
            return icon(sp, px, 0, dark);
        }
        static Texture2D armPic(string id, bool dark = false, double px = 3) => icon((WEAPONS[id]?.icon) ?? PASSIVES[id].icon, px, 0, dark);

        // once a frame: the next pop-up when none shows and no panel covers the field; the fade (toastIn: 8% in,
        // 85%–100% out, steps(12))
        void toastTick()
        {
            double now = Now();
            bool panelOpen = overlay.style.display != DisplayStyle.None;
            if (toastAt >= 0 && (now - toastAt >= TOAST_MS || panelOpen))
            {
                toastAt = -1; Show(toastEl, false);
            }
            if (toastAt < 0)
            {
                if (toasts.Count == 0 || panelOpen || mode == "menu") return;
                var t = toasts[0]; toasts.RemoveAt(0);
                toastPic.image = t.pic; toastHead.text = t.head; toastLine.text = t.line;
                Show(toastEl, true);
                toastAt = now;
            }
            double k = Math.Floor((now - toastAt) / TOAST_MS * 12) / 12;
            toastEl.style.opacity = k < 0.08 ? (float)(k / 0.08) : k > 0.85 ? (float)(1 - (k - 0.85) / 0.15) : 1;
            toastEl.style.translate = new Translate(new Length(-50, LengthUnit.Percent), k < 0.08 ? (float)(-8 * (1 - k / 0.08)) : 0);
        }
    }
}
