// main.js: the frame (Геймпад и стрелки) and the gamepad. The frame lives on a button of the open panel and comes back
// to the same button when the panel is drawn again (a purchase, a tab, a reroll). It shows after an arrow, Enter or a
// gamepad and hides at a touch or a click. In the run the stick walks, A or RB dash, Start or Select pause; in the
// panels the D-pad or the stick moves the frame, A presses, B goes back, X rerolls, Y banishes, Start leaves the pause.
using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;
using static Twilight.App.Ui;

namespace Twilight.App
{
    public sealed partial class App
    {
        sealed class NavState { public VisualElement el; public string key = "", cls = ""; public bool on; public float x, y; }
        readonly NavState nav = new NavState();
        string panelCls = "";   // the class openPanel was given: «the same panel drawn anew» keeps the frame where it was
        bool padHello;

        // the buttons of the open panel (and its bottom bar) that can be seen now
        List<VisualElement> navItems()
        {
            var list = new List<VisualElement>();
            if (overlay.style.display == DisplayStyle.None) return list;
            void walk(VisualElement e)
            {
                if (e.resolvedStyle.display == DisplayStyle.None || e.resolvedStyle.visibility == Visibility.Hidden) return;
                if (e.userData is Action && e.worldBound.width > 0 && e.worldBound.height > 0) { list.Add(e); return; }
                foreach (var k in e.Children()) walk(k);
            }
            walk(panel);
            if (overlayBar.style.display != DisplayStyle.None) walk(overlayBar);
            return list;
        }
        static string navKeyOf(VisualElement b)
        {
            string cls = null; foreach (var c in b.GetClasses()) { cls = c; break; }
            var l = b.Q<Label>();
            return (b.name ?? "") + "|" + cls + "|" + (l != null ? l.text : "");
        }
        bool navLive(VisualElement b) => b != null && b.panel != null && overlay.style.display != DisplayStyle.None
            && b.resolvedStyle.display != DisplayStyle.None && b.worldBound.width > 0;
        void navSet(VisualElement b)
        {
            if (nav.el != null && nav.el != b) nav.el.RemoveFromClassList("navf");
            nav.el = b;
            if (b == null) return;
            var r = b.worldBound;
            nav.key = navKeyOf(b); nav.x = r.center.x; nav.y = r.center.y; nav.cls = panelCls;
            b.AddToClassList("navf");
            // a hero's «Играть» brings the whole row in sight
            VisualElement row = b;
            for (var p = b.parent; p != null; p = p.parent) if (p.ClassListContains("hrow") || p.ClassListContains("srow")) { row = p; break; }
            if (row.FindCommonAncestor(overlayScroll) == overlayScroll) overlayScroll.ScrollTo(row);
        }
        void navOff() { nav.on = false; if (nav.el != null) nav.el.RemoveFromClassList("navf"); nav.el = null; }
        // where the frame starts on a fresh panel: the first card, then the panel's own Enter button (Продолжить, В бой,
        // Ещё раз…), a hero's «Играть», the first plain button
        VisualElement navDefault(List<VisualElement> items)
        {
            var card = items.Find(x => x.ClassListContains("card"));
            if (card != null) return card;
            if (panelKeys.TryGetValue(KeyCode.Return, out var enter) && items.Contains(enter)) return enter;
            var pick = items.Find(x => x.ClassListContains("pick") && x.parent != null && x.parent.ClassListContains("sel"))
                ?? items.Find(x => x.ClassListContains("pick"));
            if (pick != null) return pick;
            return items.Find(x => x.ClassListContains("btn") && !x.ClassListContains("ghost")) ?? (items.Count > 0 ? items[0] : null);
        }
        void navCheck()
        {
            if (!nav.on || mode == "play" || mode == "dying") return;
            if (navLive(nav.el)) { nav.el.AddToClassList("navf"); return; }
            var items = navItems();
            if (items.Count == 0) { nav.el = null; return; }
            bool same = panelCls == nav.cls && nav.key.Length > 0;
            VisualElement b = same ? items.Find(x => navKeyOf(x) == nav.key) : null;
            if (b == null && same)
            {   // the same panel drawn anew without that button: the nearest one
                float bd = float.MaxValue;
                foreach (var x in items) { var c = x.worldBound.center; float d = Vector2.Distance(c, new Vector2(nav.x, nav.y)); if (d < bd) { bd = d; b = x; } }
            }
            navSet(b ?? navDefault(items));
        }
        void navMove(char d)
        {
            bool was = nav.on;
            nav.on = true;
            if (!was || !navLive(nav.el)) { nav.el = null; navCheck(); return; }   // the first push only shows the frame
            int dx = d == 'l' ? -1 : d == 'r' ? 1 : 0, dy = d == 'u' ? -1 : d == 'd' ? 1 : 0;
            var c0 = nav.el.worldBound.center;
            VisualElement best = null; float bs = float.MaxValue;
            foreach (var b in navItems())
            {
                if (b == nav.el) continue;
                var q = b.worldBound.center; float ox = q.x - c0.x, oy = q.y - c0.y;
                float along = ox * dx + oy * dy, side = Math.Abs(ox * dy - oy * dx);
                if (along < 6) continue;
                float sc = along + side * 2.5f;
                if (sc < bs) { bs = sc; best = b; }
            }
            if (best != null) { navSet(best); sfx.play("nav"); }
        }
        // the chest scene still playing: a press skips it
        bool chestPlaying(out VisualElement fx)
        {
            fx = (mode == "choice" || mode == "shop") ? panel.Q(className: "chestfx") : null;
            return fx != null && fx.parent != null && !fx.parent.ClassListContains("done");
        }
        bool navPress()
        {
            if (chestPlaying(out var fx)) { Press(fx); return true; }
            navCheck();
            if (!navLive(nav.el)) return false;
            Press(nav.el);
            return true;
        }
        // Esc or B: the panel's «Назад»/«Готово», the trader's «Уйти», the pause's «Продолжить»
        bool navBack()
        {
            if (mode == "pause") { resume(); return true; }
            if (mode == "shop") { if (panelKeys.TryGetValue(KeyCode.Escape, out var leave) && leave.enabledInHierarchy) { Press(leave); return true; } return false; }
            VisualElement back = null;
            foreach (var b in navItems()) { var l = b.Q<Label>(); if (l != null && (l.text == "Назад" || l.text == "Готово")) back = b; }
            if (back == null || !back.enabledInHierarchy) return false;
            Press(back); return true;
        }

        // the keys the frame answers: arrows move it, Enter presses (the first Enter only shows it: no card is taken
        // blind), Esc goes back in the menus. Returns true when the keys were used, so PanelKeys skips them
        bool NavKeys()
        {
            if (mode == "play" || mode == "dying") return false;
            bool enter = AppInput.Pressed(KeyCode.Return) || AppInput.Pressed(KeyCode.KeypadEnter);
            if (mode == "choice" || mode == "shop")
            {
                if (chestPlaying(out var fx) && (enter || AppInput.Pressed(KeyCode.Space) || AppInput.Pressed(KeyCode.Alpha1) || AppInput.Pressed(KeyCode.Alpha2)
                    || AppInput.Pressed(KeyCode.Alpha3) || AppInput.Pressed(KeyCode.Alpha4))) { Press(fx); return true; }
            }
            char step = AppInput.Pressed(KeyCode.UpArrow) ? 'u' : AppInput.Pressed(KeyCode.DownArrow) ? 'd'
                : AppInput.Pressed(KeyCode.LeftArrow) ? 'l' : AppInput.Pressed(KeyCode.RightArrow) ? 'r' : '\0';
            if (step != '\0') { navMove(step); return true; }
            if (mode == "menu" && AppInput.Pressed(KeyCode.Escape)) { navBack(); return true; }
            if (!enter) return false;
            if (nav.on && navPress()) return true;
            if (mode == "over") return false;   // PanelKeys presses «Ещё раз»
            nav.on = true; navCheck();
            return true;
        }

        void padTick(double dt)
        {
            var p = input.poll(dt);
            if (p == null || p.down.Count == 0 && p.step == '\0') return;
            if (!padHello)
            {   // once a launch: what the buttons do
                padHello = true; sfx.unlock();
                pushToast(icon("iPad"), "Геймпад", "Стик ходит, A рывок, Start пауза. В меню крестовина и A");
            }
            bool has(int i) => p.down.Contains(i);
            nav.on = true;   // whoever plays with a pad sees the frame on every panel that opens
            if (mode == "play")
            {
                if (has(0) || has(5)) input.pressDash();
                if (has(9) || has(8)) showPause();
                return;
            }
            if (mode == "dying") return;
            if (p.step != '\0') navMove(p.step);
            if (has(0)) navPress();
            else if (has(1)) navBack();
            else if (has(2)) { if (panelKeys.TryGetValue(KeyCode.R, out var b) && navLive(b)) Press(b); }
            else if (has(3)) { if (panelKeys.TryGetValue(KeyCode.B, out var b) && navLive(b)) Press(b); }
            else if (has(9)) { if (mode == "pause") resume(); else if (mode == "menu" || mode == "over") navPress(); }
            navCheck();
        }
    }
}
