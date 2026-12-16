// main.js: Настройки (control and screen options, kept apart from the progress in sr_opts; the sound's switches and
// levels in sr_sound, see Sfx.cs), and the sound buttons the pause shares with it.
using System;
using System.Collections.Generic;
using Twilight.Core;
using UnityEngine;
using UnityEngine.UIElements;
using static Twilight.App.Ui;

namespace Twilight.App
{
    public sealed partial class App
    {
        const string OPTS_KEY = "sr_opts";
        static readonly string[] JOY_SIZE = { "маленький", "средний", "большой" };

        void loadOpts()
        {
            opts = new Opts();
            try
            {
                var text = Store.Get(OPTS_KEY);
                if (text != null && JsJson.Parse(text) is JsonObj o) opts = JsJson.To<Opts>(o);
            }
            catch (Exception e) { Debug.LogWarning("sr_opts unreadable: " + e.Message); opts = new Opts(); }
            if (opts.joy != "follow" && opts.joy != "fixed") opts.joy = "follow";
            opts.joySize = double.IsNaN(opts.joySize) ? 1 : Math.Max(0, Math.Min(2, Math.Round(opts.joySize)));
            opts.zoom = double.IsNaN(opts.zoom) ? 0 : Math.Max(-1, Math.Min(1, Math.Round(opts.zoom)));
        }
        void saveOpts() { Store.Set(OPTS_KEY, JsJson.Stringify(opts)); applyOpts(); }

        static string onOff(bool v) => v ? "вкл" : "выкл";
        string soundLabel() => "Звук: " + onOff(sfx.on);
        string musicLabel() => "Музыка: " + onOff(sfx.musicOn);
        string vibeLabel() => "Вибрация: " + onOff(sfx.vibeOn);

        // Звук and Музыка, switched on and off (the settings and the pause)
        Label soundL, musicL;
        readonly List<Action> volPainters = new List<Action>();
        VisualElement SoundToggles()
        {
            volPainters.Clear();
            soundL = Text(null, soundLabel()); musicL = Text(null, musicLabel());
            return Div("row2",
                Btn("btn ghost", () => { sfx.unlock(); sfx.toggle(); soundPaint(); }, soundL),
                Btn("btn ghost", () => { sfx.unlock(); sfx.toggleMusic(); soundPaint(); }, musicL));
        }
        void soundPaint()
        {
            if (soundL != null) soundL.text = soundLabel();
            if (musicL != null) musicL.text = musicLabel();
            foreach (var p in volPainters) p();
        }
        // Громкость in the settings: − and + round five pips; while its sound is switched off the pips are grey
        VisualElement VolBox(string ch)
        {
            var pips = Div("vp");
            for (int i = 0; i < Sfx.VOL_STEPS; i++) pips.Add(Div(null));
            void step(int d)
            {
                int now = ch == "music" ? sfx.musLvl : sfx.sfxLvl;
                sfx.unlock(); sfx.setVolume(ch, now + d);
                soundPaint();
                if (ch == "sfx") sfx.play("pick");   // a sample at the new loudness; the music is heard as it plays
            }
            var minus = Btn("vb", "-", () => step(-1));
            var plus = Btn("vb", "+", () => step(1));
            var box = Div("vol", Text("vl", ch == "music" ? "Громкость музыки" : "Громкость звуков"), Div("vrow", minus, pips, plus));
            volPainters.Add(() =>
            {
                int n = ch == "music" ? sfx.musLvl : sfx.sfxLvl;
                bool live = ch == "music" ? sfx.musicOn : sfx.on;
                box.EnableInClassList("mute", !live);
                for (int i = 0; i < pips.childCount; i++) pips[i].EnableInClassList("on", i < n);
                minus.SetEnabled(n > 1);
                plus.SetEnabled(!(n >= Sfx.VOL_STEPS && live));
            });
            return box;
        }
        // a two-line settings button: what it is, and its value
        VisualElement OptBtn(string label, string value, Action onClick) => Btn("btn ghost opt", onClick, Text("s", label), Text("v", value));

        void showSettings(Action back)
        {
            void again() => redraw(() => showSettings(back));
            void flip(Action change) { change(); saveOpts(); sfx.play("gem"); again(); }
            openPanel("pause");
            panel.Add(Text("h2", "Настройки"));
            panel.Add(Text("bsec", "Звук"));
            panel.Add(SoundToggles());
            panel.Add(Div("row2", VolBox("sfx"), VolBox("music")));
            if (Sfx.canVibe)
            {
                var vl = Text(null, vibeLabel());
                panel.Add(Btn("btn ghost", () => { sfx.toggleVibe(); vl.text = vibeLabel(); }, vl));
            }
            soundPaint();
            panel.Add(Text("bsec", "Управление"));
            if (Application.isMobilePlatform || UnityEngine.Input.touchSupported)
                panel.Add(Div("row2",
                    OptBtn("Джойстик", opts.joy == "follow" ? "за пальцем" : "на месте", () => flip(() => opts.joy = opts.joy == "follow" ? "fixed" : "follow")),
                    OptBtn("Размер джойстика", JOY_SIZE[(int)opts.joySize], () => flip(() => opts.joySize = (opts.joySize + 1) % 3))));
            panel.Add(OptBtn("Кнопка рывка", opts.dashLeft ? "слева" : "справа", () => flip(() => opts.dashLeft = !opts.dashLeft)));
            panel.Add(Text("bsec", "Экран"));
            panel.Add(Div("row2",
                OptBtn("Тряска экрана", onOff(opts.shake), () => flip(() => opts.shake = !opts.shake)),
                OptBtn("Вспышки", onOff(opts.flash), () => flip(() => opts.flash = !opts.flash))));
            panel.Add(Div("row2",
                OptBtn("Числа урона", onOff(opts.nums), () => flip(() => opts.nums = !opts.nums)),
                OptBtn("Погода и живность", onOff(opts.life), () => flip(() => opts.life = !opts.life))));
            string zoomWord = opts.zoom < 0 ? "мельче" : opts.zoom > 0 ? "крупнее" : "обычный";
            panel.Add(Div("row2",
                OptBtn("Масштаб поля", zoomWord, () => flip(() => opts.zoom = opts.zoom < 0 ? 0 : opts.zoom > 0 ? -1 : 1)),
                OptBtn("Подсказки", onOff(!meta.tipsOff), () => { meta.tipsOff = !meta.tipsOff; saveMeta(); again(); })));
            VisualElement reset = null;
            reset = Btn("btn ghost", "Показать подсказки заново", () =>
            {
                meta.tips.Clear(); meta.tipsOff = false; saveMeta();
                ((Label)reset.ElementAt(0)).text = "Вернутся в новом забеге"; reset.SetEnabled(false);
            });
            panel.Add(reset);
            var ok = Btn("btn", "Готово", back);
            panel.Add(ok);
            panelKeys[KeyCode.Escape] = ok;
        }
    }
}
