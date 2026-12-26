// main.js: first-run tips (one at a time, in TIPS order, each shown once ever and kept in the progress), the tips that
// live inside a menu panel, and the bestiary's count of map events and elite gifts met.
using System;
using System.Collections.Generic;
using Twilight.Core;
using UnityEngine;
using UnityEngine.UIElements;
using static Twilight.Core.Config;
using static Twilight.App.Ui;

namespace Twilight.App
{
    public sealed partial class App
    {
        sealed class TipState { public string cur; public double t, wait, moved; public readonly List<string> queue = new List<string>(); }
        readonly TipState tip = new TipState();
        VisualElement tipEl, tipJoy;
        Label tipText;
        double tipShownAt, tipOutAt = -1;
        static readonly List<string> TIP_ORDER = new List<string>(TIPS.Keys);
        static bool isTouch => Application.isMobilePlatform || UnityEngine.Input.touchSupported;

        void BuildTip()
        {
            tipEl = Div(null); tipEl.name = "tip"; tipEl.pickingMode = PickingMode.Ignore;
            tipText = Text(null, "");
            tipJoy = Div("gjoy", Div("knob"));
            tipEl.Add(tipText); tipEl.Add(tipJoy);
            root.Add(tipEl);
            Show(tipEl, false);
        }

        bool tipSeen(string id) => meta.tipsOff || meta.tips.Contains(id);
        void markTip(string id) { if (!meta.tips.Contains(id)) { meta.tips.Add(id); saveMeta(); } }
        void wantTip(string id, double delay = 0)
        {
            if (tipSeen(id) || tip.cur == id || tip.queue.Contains(id)) return;
            tip.queue.Add(id);
            tip.wait = Math.Max(tip.wait, delay);
        }
        void showTip(string id)
        {
            var d = TIPS[id];
            tip.cur = id; tip.t = 4.5; tip.moved = 0;
            tipText.text = !isTouch && d.desk != null ? d.desk : d.text;
            Show(tipJoy, id == "move" && isTouch);
            Show(tipEl, true); tipEl.style.opacity = 0; tipShownAt = Now(); tipOutAt = -1;
            if (id != "move") markTip(id);   // "move" counts only once the player has actually walked
        }
        void hideTip()
        {
            tip.cur = null; tip.wait = Math.Max(tip.wait, 0.9);
            tipOutAt = Now();
        }
        void resetTips() { tip.cur = null; tip.queue.Clear(); tip.wait = 0; Show(tipEl, false); tipOutAt = -1; }

        void updateTips(double dt, double mx, double my)
        {
            if (tip.cur != null && meta.tipsOff) { hideTip(); tip.queue.Clear(); }
            if (tip.cur == "move")
            {
                if (mx != 0 || my != 0) tip.moved += dt;
                if (tip.moved > 0.9) { markTip("move"); hideTip(); wantTip("auto"); }
            }
            else if (tip.cur != null)
            {
                tip.t -= dt;
                if (tip.t <= 0) hideTip();
            }
            else if (tip.queue.Count > 0 && (tip.wait -= dt) <= 0)
            {
                tip.queue.Sort((a, b) => TIP_ORDER.IndexOf(a) - TIP_ORDER.IndexOf(b));
                var id = tip.queue[0]; tip.queue.RemoveAt(0);
                showTip(id);
            }
            var h = game.hero;
            if (h.hp < h.maxHp * TIP_LOWHP) wantTip("lowhp");
            if (h.wade) wantTip("bog");
            double vw = game.view.w, vh = game.view.h;
            if (!tipSeen("altar") && game.altar != null && game.vow == null && Math.Abs(game.altar.x - h.x) < vw * 0.42 && Math.Abs(game.altar.y - h.y) < vh * 0.42) wantTip("altar", 0.3);
            if (!tipSeen("shot") && game.enemies.Exists(e => e.state == "cast" && !e.dead && ENEMIES[e.type].ranged != null   // while its hand glows, on screen
                && Math.Abs(e.x - h.x) < vw * 0.45 && Math.Abs(e.y - h.y) < vh * 0.45)) wantTip("shot");
            if (!tipSeen("prop") && game.props.Exists(p => !p.dead && Math.Abs(p.x - h.x) < vw * 0.42 && Math.Abs(p.y - h.y) < vh * 0.42)) wantTip("prop", 0.4);
        }

        // once a frame: the pop-in (tipIn: 0.35 s, steps(5)), the fade out (0.3 s, steps(3)) and the guide stick's loop
        void tipTick()
        {
            if (!Shown(tipEl)) return;
            double now = Now();
            if (tipOutAt >= 0)
            {
                double k = Math.Floor((now - tipOutAt) / 300 * 3) / 3;
                if (k >= 1) { Show(tipEl, false); tipOutAt = -1; return; }
                tipEl.style.opacity = (float)(1 - k);
                return;
            }
            double a = Math.Min(1, Math.Floor((now - tipShownAt) / 350 * 5) / 5);
            tipEl.style.opacity = (float)a;
            tipEl.style.translate = new Translate(new Length(-50, LengthUnit.Percent), (float)(8 * (1 - a)));
            if (Shown(tipJoy))
            {   // gjoy: 2.4 s round the stick (ease-in-out between the keyframes, near enough as a straight line)
                double p = (now / 2400) % 1;
                double[] ks = { 0, 0.2, 0.45, 0.7, 1 }, xs = { 0, 17, -15, -5, 0 }, ys = { 0, -5, -9, 15, 0 };
                int i = 0; while (i < 3 && p > ks[i + 1]) i++;
                double f = (p - ks[i]) / (ks[i + 1] - ks[i]); f = f * f * (3 - 2 * f);
                tipJoy.ElementAt(0).style.translate = new Translate((float)(xs[i] + (xs[i + 1] - xs[i]) * f), (float)(ys[i] + (ys[i + 1] - ys[i]) * f));
            }
        }

        // ---------- the map's name over the field as a fresh run opens (not «Продолжить»: that is no new night) ----------
        VisualElement introEl;
        double introAt = -1;
        void BuildIntro()
        {
            introEl = Div(null); introEl.name = "intro"; introEl.pickingMode = PickingMode.Ignore;
            root.Add(introEl);
            Show(introEl, false);
        }
        void showIntro(Game g)
        {
            var m = MAPS[g.mapId] ?? MAPS["forest"];
            var chal = new List<string>();
            if (g.challenges != null) foreach (var id in g.challenges) if (CHALLENGES.Has(id)) chal.Add(CHALLENGES[id].name);
            introEl.Clear();
            var top = Div("top", Text(null, (g.daily != null ? "Вызов дня · " : "") + "Сложность"), skulls(m.difficulty));
            var name = Div("name", Div("rule"), Text("b", m.name), Div("rule"));
            introEl.Add(top); introEl.Add(name);
            introEl.Add(Text("s", HEROES[g.heroId].name + (chal.Count > 0 ? " · " + string.Join(", ", chal) : "")));
            var w = g.weapons.Count > 0 ? g.weapons[0] : null;
            if (Js.T(g.stats.forge) && w != null && w.level > 1)   // Кузня: the weapon he starts with, already forged up
                introEl.Add(Div("em", Pic(icon("iForge")), Text(null, WEAPONS[w.id].name + " · ур. " + JsNum.ToString(w.level))));
            Show(introEl, true); introEl.style.opacity = 0; introAt = Now();
        }
        void hideIntro() { introAt = -1; Show(introEl, false); }
        // introIn: 2.8 s, in over the first 12%, out over the last 22%
        void introTick()
        {
            if (introAt < 0) return;
            double k = (Now() - introAt) / 2800;
            if (k >= 1.04) { hideIntro(); return; }
            k = Math.Min(1, k);
            float op = k < 0.12 ? (float)(k / 0.12) : k > 0.78 ? (float)(1 - (k - 0.78) / 0.22) : 1;
            float dy = k < 0.12 ? (float)(8 * (1 - k / 0.12)) : k > 0.78 ? (float)(-6 * (k - 0.78) / 0.22) : 0;
            introEl.style.opacity = op;
            introEl.style.translate = new Translate(new Length(-50, LengthUnit.Percent), dy);
        }

        // tips that live inside a menu panel are shown once, then never again
        VisualElement panelTip(string id)
        {
            if (id == null || tipSeen(id)) return null;
            markTip(id);
            return Text("ptip", TIPS[id].text);
        }

        // ---------- the bestiary's count of what was met ----------
        static Dictionary<string, string> evMet;
        void metEvent(string ev)
        {   // a map event begins: count it; the first time ever, a pop-up says it is in the bestiary now
            if (evMet == null) { evMet = new Dictionary<string, string>(); foreach (var kv in UiText.MAP_EVENTS) evMet[kv.Value.ev] = kv.Key; }
            if (!evMet.TryGetValue(ev, out var id)) return;
            bool first = !Js.T(meta.evs[id]);
            meta.evs[id] = Js.Or(meta.evs[id], 0) + 1;
            if (first) pushToast(evPic(id, false, 32), evInfo(id).name, "Новое событие в бестиарии");
        }
        void metGift(string tr)
        {   // an elite with this gift has come: count it; the first time ever, a pop-up says it is in the bestiary now
            if (tr == null || !CONFIG.elite.traits.Has(tr)) return;
            bool first = !Js.T(meta.gifts[tr]);
            meta.gifts[tr] = Js.Or(meta.gifts[tr], 0) + 1;
            if (first) pushToast(giftPic(tr, false, 1), CONFIG.elite.traits[tr].name, "Новый дар в бестиарии");
        }
    }
}
