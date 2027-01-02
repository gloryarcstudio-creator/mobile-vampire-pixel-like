// main.js «Цель забега»: one achievement pinned on its screen (meta.aim). Its count stands under the HUD in the run, on the
// pause and in the results; «В бой» marks the map or the trial it needs. With nothing pinned the results offer the one the
// run came nearest to.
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
        static readonly HashSet<string> AIM_TIME = new HashSet<string> { "t", "cleanT", "night", "untouched", "unpricked", "quiet" };   // goals counted in seconds
        string aimId => meta.aim?.id;
        string aimHit;                     // the goal reached in this run
        string chipId; double chipStep, chipEnd;   // the count under the HUD: whose it is, its last step, when it began to fade (-1: gone)
        VisualElement aimEl, aimFill;
        Image aimPic;
        Label aimN;

        void BuildAim()
        {
            aimPic = Pic(null); aimN = Text("n", ""); aimFill = Div("fill");
            aimEl = Div(null, aimPic, Div("words", aimN, Div("line", aimFill))); aimEl.name = "aim";
            hud.Add(aimEl);
        }
        void resetAim() { aimHit = null; chipId = null; Show(aimEl, false); }

        static string aimNum(string stat, double v) => AIM_TIME.Contains(stat) ? fmt(v) : fmtNum(v);
        static VisualElement aimBar(string id, double v)
        {
            var a = ACHIEVEMENTS[id];
            return Afar(v / a.goal, aimNum(a.stat, v) + " из " + aimNum(a.stat, a.goal));
        }
        void setAim(string id)
        {
            meta.aim = id != null ? new AimPin { id = id } : null;
            if (id != null) aimHit = null;
            saveMeta(); chipId = null; Show(aimEl, false);
        }
        static string aimNeedText(string id)
        {
            var a = ACHIEVEMENTS[id];
            if (a.maps != null) { var l = new List<string>(); foreach (var m in a.maps) l.Add("«" + MAPS[m].name + "»"); return "Нужна карта " + string.Join(" или ", l); }
            return a.chal != null ? "Нужно испытание «" + CHALLENGES[a.chal].name + "»" : "Нужно испытаний сразу: " + JsNum.ToString(a.goal);
        }

        // the pinned goal's row (.aimrow): its picture, name, words and how far it is; a tap opens the achievements
        VisualElement AimRow(string id, string head, Action tap, params VisualElement[] lines)
        {
            var info = Div("sinfo", Text("b", head));
            foreach (var l in lines) if (l != null) info.Add(l);
            return Btn("aimrow", () => { sfx.play("gem"); tap(); }, achPic(id), info);
        }
        VisualElement aimPause()
        {
            string id = aimId; if (id == null) return null;
            var a = ACHIEVEMENTS[id]; var A = aimState(game, meta, id);
            return AimRow(id, "Цель: " + a.name, () => showAchievements(showPause), Text("s", a.text),
                A.need != null ? Text("s lost", aimNeedText(id)) : A.lost ? Text("s lost", "В этом забеге уже не выйдет") : A.live ? aimBar(id, A.v) : null);
        }
        VisualElement aimEnd()
        {
            if (aimHit != null) return AimRow(aimHit, "Цель достигнута: " + ACHIEVEMENTS[aimHit].name, () => showAchievements(showGameOver), Text("s", "Выбрать новую цель"));
            string id = aimId, near = id != null ? null : aimNear(game, meta), at = id ?? near;
            if (at == null) return null;
            var a = ACHIEVEMENTS[at]; var A = aimState(game, meta, at);
            if (near != null)
                return AimRow(near, "Было близко: " + a.name, () => { setAim(near); bankAim(game, meta); saveMeta(); redraw(showGameOver); },
                    Text("s", a.text), aimBar(near, A.v), Text("s", "Нажми, чтобы сделать целью"));
            string bestText = meta.aim.best > A.v ? " · лучшее " + aimNum(a.stat, meta.aim.best) : "";
            return AimRow(id, "Цель: " + a.name, () => showAchievements(showGameOver), Text("s", a.text),
                A.need != null ? Text("s lost", aimNeedText(id)) : A.live ? aimBar(id, A.v) : null,
                A.need == null && A.live ? Text("s", "Не хватило " + aimNum(a.stat, a.goal - A.v) + bestText) : null);
        }

        // the count under the HUD, twice a second: it pops at each step (each one of ten, else each quarter), turns gold
        // from four fifths on; reached or lost, it says so and fades. A goal with no count in a run, or one that needs
        // another map, shows none
        void aimHud()
        {
            string id = aimHit != null && chipId == aimHit ? aimHit : aimId;
            if (id == null) { if (chipId == null) Show(aimEl, false); }
            else if (chipId != id)
            {
                var A0 = aimState(game, meta, id);
                bool off = !A0.live || A0.need != null || A0.lost;
                chipId = id; chipStep = -1; chipEnd = off ? -1 : 0;
                foreach (var c in new[] { "near", "hit", "lost", "pop" }) aimEl.RemoveFromClassList(c);
                Show(aimEl, !off);
                if (!off) aimPic.image = achTex(id);
            }
            if (chipId == null || chipEnd < 0) return;
            if (chipEnd > 0) { if (Now() - chipEnd > 2400) { Show(aimEl, false); chipEnd = -1; } return; }
            var a = ACHIEVEMENTS[chipId]; var A = aimState(game, meta, chipId);
            bool hit = aimHit == chipId;
            double v = hit ? a.goal : A.v, step = a.goal <= 10 ? v : Math.Floor(v / a.goal * 4);
            aimN.text = aimNum(a.stat, v) + "/" + aimNum(a.stat, a.goal);
            Width(aimFill, v / a.goal);
            aimEl.EnableInClassList("near", v >= a.goal * 0.8);
            if (step != chipStep)
            {
                if (chipStep >= 0 && step > chipStep) { aimEl.AddToClassList("pop"); aimEl.schedule.Execute(() => aimEl.RemoveFromClassList("pop")).ExecuteLater(260); }
                chipStep = step;
            }
            if (hit || A.lost) { aimEl.AddToClassList(hit ? "hit" : "lost"); chipEnd = Now(); }
        }
    }
}
