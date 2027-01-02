// main.js: the pause with its three tabs (Урон, Эволюции, Герой), the damage list and the wounds that the results show
// too, the course chart of the run (courseChart), and the «было → станет» lines of item and weapon cards.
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
        string pauseTab = "dmg";
        static readonly CultureInfo INV = CultureInfo.InvariantCulture;
        static string toFixed(double v, int d) => v.ToString("F" + d, INV);
        // String(+v.toFixed(d)): rounded, trailing zeros dropped, a comma for the point
        static string trimFixed(double v, int d) => JsNum.ToString(double.Parse(toFixed(v, d), INV)).Replace('.', ',');
        static string goldTxt(string s) => "<color=#ffd54a>" + s + "</color>";
        static int rnd(double v) => (int)JsMath.Round(v);

        void showPause()
        {
            persistRun();
            mode = "pause";
            input.reset();
            sfx.pauseMusic(true);
            openPanel("pause");
            onRelayout = showPause;
            // the run's numbers (.phead), the tabs (.ptabs), the buttons (.pbtns): one column, or on a phone turned sideways
            // the tabs left and the rest right, a long tab scrolling inside itself so «Продолжить» stays in sight
            var head = Div("phead");
            head.Add(Text("h2", "Пауза"));
            head.Add(Text("sub", fmt(game.t) + " · уровень " + JsNum.ToString(game.level) + " · побеждено " + JsNum.ToString(game.kills)));
            if (game.challenges.Count > 0)
                head.Add(Text("sub chal", "Испытания: " + string.Join(", ", game.challenges.ConvertAll(id => CHALLENGES[id].name))));
            if (game.omens.Count > 0)
                head.Add(Text("sub chal omens", "Знамения: " + string.Join(", ", game.omens.ConvertAll(id => OMENS[id].name))));
            var ar = aimPause(); if (ar != null) head.Add(ar);
            var seg = Div("seg three");
            VisualElement body = Div("ptab");
            if (land)
            {
                var sv = new ScrollView(ScrollViewMode.Vertical) { verticalScrollerVisibility = ScrollerVisibility.Hidden, horizontalScrollerVisibility = ScrollerVisibility.Hidden };
                sv.AddToClassList("ptab");
                sv.style.maxHeight = (float)Math.Max(120, screenH / dpr - 94);
                body = sv;
            }
            var tabs = new (string id, string name)[] { ("dmg", "Урон"), ("evo", "Эволюции"), ("hero", "Герой") };
            void fill()
            {
                body.Clear();
                body.Add(pauseTab == "hero" ? heroStats() : pauseTab == "evo" ? evoList() : damageList());
                int i = 0;
                foreach (var b in seg.Children()) b.EnableInClassList("on", tabs[i++].id == pauseTab);
            }
            foreach (var (id, name) in tabs)
            {
                string at = id;
                seg.Add(Btn("segb", name, () => { pauseTab = at; sfx.play("gem"); fill(); }));
            }
            var ptabs = Div("ptabs", seg, body);
            fill();
            var back = Btn("btn", "Продолжить", resume);
            // Завершить: the run ends here as if the hero had fallen (gold, records, the chronicle), but on the player's
            // word. A first tap only asks again, so a stray finger cannot throw a long night away
            string endText = game.endless ? "Завершить ночь" : "Завершить забег";
            double sure = -1e9;
            Label endLabel = Text(null, endText);
            VisualElement end = null;
            end = Btn("btn ghost", () =>
            {
                if (Now() - sure < 3000) { endRunNow(); return; }
                sure = Now(); sfx.play("gem");
                endLabel.text = "Точно?"; end.AddToClassList("warn");
                end.schedule.Execute(() => { if (Now() - sure >= 2900) { endLabel.text = endText; end.RemoveFromClassList("warn"); } }).StartingIn(3000);
            }, endLabel);
            var quit = Btn("btn ghost", "Заново", () => { if (game.daily != null) startDaily(); else startGame(); });   // the same hero, map and challenges (or the same daily)
            var btns = Div("pbtns", back, SoundToggles(), Div("row2", end, quit));
            if (land) panel.Add(Div("psplit", ptabs, Div("pright", head, btns)));
            else { panel.Add(head); panel.Add(ptabs); panel.Add(btns); }
            panelKeys[KeyCode.Return] = back;
        }
        void resume() { closePanel(); mode = "play"; sfx.pauseMusic(false); }
        void endRunNow()
        {
            if (game == null || game.over) return;
            game.over = true; game.ended = true;
            input.reset();
            showGameOver();
        }

        // ---------- Урон: weapons ranked by the damage they dealt this run, then the passives as a row of icons ----------
        // a row with a bar behind it: the share of all, as in `.dmg li > i`
        static VisualElement DmgRow(string cls, double share, Texture2D pic, VisualElement name, string value, string pct)
        {
            var bar = Div("bar");
            bar.style.width = Length.Percent((float)(share * 100));
            return Div("li" + (cls != null ? " " + cls : ""), bar, Pic(pic), name, Text("v", value), pct != null ? Text("em", pct) : null);
        }
        // the plain list of what the hero carries, when nothing has dealt damage yet
        VisualElement buildList()
        {
            var ul = Div("build");
            foreach (var w in armsOf(game)) ul.Add(Div("li", Pic(icon(WEAPONS[w.id].icon)), Text("n", WEAPONS[w.id].name), Text("v", JsNum.ToString(w.level))));
            foreach (var kv in game.passives) ul.Add(Div("li", Pic(icon(PASSIVES[kv.Key].icon)), Text("n", PASSIVES[kv.Key].name), Text("v", JsNum.ToString(kv.Value))));
            if (game.boons != null) foreach (var kv in game.boons) ul.Add(Div("li", Pic(icon(BOONS[kv.Key].icon)), Text("n", BOONS[kv.Key].name), Text("v", "×" + JsNum.ToString(kv.Value))));
            if (game.omens != null) foreach (var id in game.omens) ul.Add(Div("li", Pic(icon(OMENS[id].icon)), Text("n", OMENS[id].name), Text("v", "")));
            return ul;
        }
        VisualElement damageList()
        {
            var r = damageReport(game);
            if (!T(r.total)) return buildList();
            var box = Div(null);
            box.Add(Text("lbl", "Урон · " + fmtNum(r.total) + " · " + fmtNum(r.dps) + " в секунду"));
            var ul = Div("dmg");
            foreach (var x in r.rows)
            {
                var d = WEAPONS[x.id];
                ul.Add(DmgRow(null, x.share, icon(d.icon), Text("n", d.name), fmtNum(x.dmg), rnd(x.share * 100) + "%"));
            }
            box.Add(ul);
            var pas = Div("pas");
            foreach (var kv in game.passives) pas.Add(Div("pi", Pic(icon(PASSIVES[kv.Key].icon)), Text("n", JsNum.ToString(kv.Value))));
            if (game.boons != null) foreach (var kv in game.boons) pas.Add(Div("pi boon", Pic(icon(BOONS[kv.Key].icon)), Text("n", "×" + JsNum.ToString(kv.Value))));   // Сверх предела
            // Знамения (Охотничий азарт counts its trophies, Без царапины its sparks, В гуще the foes round him, Разбег its seconds)
            if (game.omens != null) foreach (var id in game.omens)
                {
                    double n = id == "hunt" ? game.trophies : id == "poise" ? game.poise : id == "thick" ? game.thick : id == "rush" ? game.rush : 0;
                    bool season = id == "year" && game.yearSeason >= 0;   // Колесо года: the season's name
                    pas.Add(Div("pi omen", Pic(icon(OMENS[id].icon)), season ? Text("n", YEAR_NAMES[(int)game.yearSeason]) : T(n) ? Text("n", "×" + JsNum.ToString(n)) : null));
                }
            if (pas.childCount > 0) box.Add(pas);
            return box;
        }

        // ---------- Раны: who took the hero's health this run, most first; after a fall the last blow is marked ----------
        const double HURT_TIP_SHARE = 0.3;
        VisualElement hurtList(bool fell)
        {
            var by = game.hurtBy ?? new JsMap<double>();
            var all = new List<KeyValuePair<string, double>>();
            foreach (var kv in by) if (kv.Value >= 1) all.Add(kv);
            if (all.Count == 0) return null;
            StableSort(all, (a, b) => b.Value.CompareTo(a.Value));
            double total = 0; foreach (var kv in all) total += kv.Value;
            string last = fell && T(by[game.lastHurt ?? ""]) ? game.lastHurt : null;
            var top = all.GetRange(0, Math.Min(4, all.Count));
            if (last != null && !top.Exists(kv => kv.Key == last))
            {
                top = top.GetRange(0, Math.Min(3, top.Count));
                top.Add(new KeyValuePair<string, double>(last, by[last]));
            }
            var box = Div(null);
            double dodged = Or(game.dodges, 0);
            string shots(double n) => n % 10 == 1 && n % 100 != 11 ? "выстрела" : "выстрелов";
            box.Add(Text("lbl", "Раны · " + fmtNum(total) + " здоровья" + (T(dodged) ? " · ушёл от " + fmtNum(dodged) + " " + shots(dodged) : "")));
            var ul = Div("dmg hurt");
            foreach (var kv in top)
            {
                bool kill = kv.Key == last;
                var name = kill ? Div("n2", Text("n", hurtName(kv.Key)), Text("small", "последний удар")) : (VisualElement)Text("n", hurtName(kv.Key));
                ul.Add(DmgRow(kill ? "kill" : null, kv.Value / total, hurtPic(kv.Key), name, fmtNum(kv.Value), rnd(kv.Value / total * 100) + "%"));
            }
            box.Add(ul);
            string tip = all[0].Value / total >= HURT_TIP_SHARE ? hurtTip(all[0].Key) : "";
            if (!string.IsNullOrEmpty(tip)) box.Add(Div("htip", Text("b", "Совет"), Text(null, tip)));
            return box;
        }
        // Array.prototype.sort is stable; List.Sort is not
        static void StableSort<TItem>(List<TItem> list, Comparison<TItem> cmp)
        {
            var idx = new List<(TItem v, int i)>();
            for (int i = 0; i < list.Count; i++) idx.Add((list[i], i));
            idx.Sort((a, b) => { int c = cmp(a.v, b.v); return c != 0 ? c : a.i.CompareTo(b.i); });
            for (int i = 0; i < list.Count; i++) list[i] = idx[i].v;
        }

        // ---------- Ход забега: the hero's health through the run ----------
        // the lowest of each stretch (so no wound hides between two samples), a dashed line where «на волоске» begins, day
        // lighter than dusk, the guardians' fights as gold bands and the Lord's as violet ones; above it the guardian or the
        // Lord where they came, a new weapon where one evolved and an ankh where the hero rose again
        static readonly double[] COURSE_STEPS = { 1, 2, 3, 5, 10, 15, 30, 60 };
        sealed class CoursePic { public double at, t; public Texture2D src; }
        VisualElement courseChart(Game g, bool animate)
        {
            var pts = g.trace != null ? new List<double[]>(g.trace) : new List<double[]>();
            double T_ = g.t, last = pts.Count > 0 ? pts[pts.Count - 1][0] : 0;
            if (T_ > last + 0.5) pts.Add(new[] { T_, JsMath.Round(Math.Max(0, Math.Min(1, double.IsNaN(g.traceLow) ? 1 : g.traceLow)) * 100) });   // the stretch the run ended in
            if (T_ < 30 || pts.Count < 2) return null;
            double P(double t) => Math.Max(0, Math.Min(100, t / T_ * 100));
            var bands = new List<(string c, double a, double b)>();
            var marks = g.marks ?? new List<Mark>();
            double guard = double.NaN, lord = double.NaN;
            foreach (var m in marks)
            {
                if (m.k == "boss") { if (!double.IsNaN(guard)) bands.Add(("guard", guard, m.t)); guard = m.t; }
                else if (m.k == "down" && !double.IsNaN(guard)) { bands.Add(("guard", guard, m.t)); guard = double.NaN; }
                else if (m.k == "lord") { if (!double.IsNaN(lord)) bands.Add(("lord", lord, m.t)); lord = m.t; }
                else if (m.k == "lorddown" && !double.IsNaN(lord)) { bands.Add(("lord", lord, m.t)); lord = double.NaN; }
            }
            if (!double.IsNaN(guard)) bands.Add(("guard", guard, T_));
            if (!double.IsNaN(lord)) bands.Add(("lord", lord, T_));
            double dusk = CONFIG.late.from * 60, night = g.endless ? g.endlessFrom : 0;
            var pics = new List<CoursePic>();
            foreach (var m in marks)
            {
                Texture2D src = m.k == "boss" && m.id != null && ENEMIES.Has(m.id) ? beastPic(m.id, false, 32)
                    : m.k == "lord" ? beastPic("dusklord", false, 32)
                    : m.k == "evo" && m.id != null && WEAPONS.Has(m.id) ? icon(WEAPONS[m.id].icon)
                    : m.k == "revive" ? icon("iAnkh") : null;
                if (src != null) pics.Add(new CoursePic { at = P(m.t), t = m.t, src = src });
            }
            const double GAP = 6;   // per cent of the width a picture needs
            for (int i = 0; i < pics.Count; i++) pics[i].at = Math.Min(100 - GAP / 2, Math.Max(GAP / 2, i > 0 ? Math.Max(pics[i].at, pics[i - 1].at + GAP) : pics[i].at));
            for (int i = pics.Count - 2; i >= 0; i--) pics[i].at = Math.Min(pics[i].at, pics[i + 1].at - GAP);   // pushed off the right edge: back the earlier ones up
            double step = 60;
            foreach (var m in COURSE_STEPS) if (T_ / 60 / m <= 5) { step = m; break; }
            var ticks = new List<double>();
            for (double m = step; m * 60 < T_ * 0.86; m += step) ticks.Add(m);   // the last one clear of the run's own time
            double brink = (1 - CONFIG.trace.brink) * 100;

            var box = Div(null);
            box.Add(Text("lbl", "Ход забега" + (T(g.brinks) ? " · на волоске " + JsNum.ToString(g.brinks) + " " + timesWord(g.brinks) : "")));
            var course = Div("course");
            var cpics = Div("cpics");
            foreach (var p in pics) { var im = Pic(p.src); im.style.left = Length.Percent((float)p.at); cpics.Add(im); }
            var chart = new Image { scaleMode = ScaleMode.StretchToFill };
            chart.AddToClassList("chart");
            var clip = Div("cclip", chart);   // the chart is uncovered left to right on the results (courseIn, steps(12))
            var cticks = Div("cticks", Text("t0", "0"));
            foreach (var m in ticks) { var l = Text("t", JsNum.ToString(m) + ":00"); l.style.left = Length.Percent((float)P(m * 60)); cticks.Add(l); }
            cticks.Add(Text("end", Math.Floor(T_ / 60) + ":" + ((int)Math.Floor(T_ % 60)).ToString("00")));
            course.Add(cpics); course.Add(clip); course.Add(cticks);
            box.Add(course);
            // drawn once the chart knows its size: two canvas pixels a panel pixel, so the lines stay thin
            int drawnW = 0;
            chart.RegisterCallback<GeometryChangedEvent>(_ =>
            {
                int W = Math.Max(2, (int)Math.Round(chart.layout.width * 2)), H = 96;
                if (W == drawnW || float.IsNaN(chart.layout.width)) return;
                drawnW = W;
                var cv = new HtmlCanvas(W, H); var c = cv.getContext("2d");
                double X(double t) => Math.Max(0, Math.Min(W, t / T_ * W));
                double Y(double v) => (100 - v) / 100 * H;
                c.fillStyle = "#0c0718"; c.fillRect(0, 0, W, H);
                if (dusk > 0) { c.fillStyle = "rgba(98,196,236,0.08)"; c.fillRect(0, 0, X(Math.Min(dusk, T_)), H); }
                if (T(night) && night < T_) { c.fillStyle = "rgba(224,67,63,0.12)"; c.fillRect(X(night), 0, W - X(night), H); }
                foreach (var (cl, a, b) in bands)
                {
                    c.fillStyle = cl == "guard" ? "rgba(255,213,74,0.17)" : "rgba(138,79,214,0.34)";
                    c.fillRect(X(a), 0, Math.Max(2 * W / 1000.0, X(b) - X(a)), H);
                }
                c.lineWidth = 2;
                c.strokeStyle = "rgba(224,67,63,0.55)"; c.setLineDash(new double[] { 8, 8 });
                c.beginPath(); c.moveTo(0, brink / 100 * H); c.lineTo(W, brink / 100 * H); c.stroke();
                c.strokeStyle = "rgba(255,213,74,0.45)"; c.setLineDash(new double[] { 4, 6 });
                foreach (var p in pics) { double x = X(p.t); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
                c.setLineDash(new double[0]);
                // the health as steps: each stretch flat at its lowest
                c.beginPath();
                double prev = 0; bool first = true;
                foreach (var pt in pts)
                {
                    if (first) c.moveTo(X(prev), Y(pt[1])); else c.lineTo(X(prev), Y(pt[1]));
                    c.lineTo(X(pt[0]), Y(pt[1])); prev = pt[0]; first = false;
                }
                c.lineTo(W, H); c.lineTo(0, H); c.closePath();
                c.fillStyle = "rgba(224,67,63,0.3)"; c.fill();
                c.beginPath(); prev = 0; first = true;
                foreach (var pt in pts)
                {
                    if (first) c.moveTo(X(prev), Y(pt[1])); else c.lineTo(X(prev), Y(pt[1]));
                    c.lineTo(X(pt[0]), Y(pt[1])); prev = pt[0]; first = false;
                }
                c.strokeStyle = "#ff6a5c"; c.lineWidth = 4; c.lineJoin = "miter"; c.stroke();
                var old = chart.image as Texture2D;
                var tex = ToTexture(cv); tex.filterMode = FilterMode.Bilinear;
                chart.image = tex;
                if (old != null) UnityEngine.Object.Destroy(old);
            });
            if (animate) StepIn(clip, 0, 900, 12, k => clip.style.width = Length.Percent(k * 100));
            return box;
        }

        // a CSS `steps(n) both` animation: f(0) now, then f(k / n) at each step, the first after `delay` + dur / n
        static void StepIn(VisualElement e, long delay, long dur, int n, Action<float> f)
        {
            f(0);
            for (int k = 1; k <= n; k++) { float v = (float)k / n; e.schedule.Execute(() => f(v)).StartingIn(delay + dur * k / n); }
        }
        // the results: the damage bars fill in one after another (barGrow .7s steps(7), 0.12 s apart)
        static void GrowBars(VisualElement list)
        {
            if (list == null) return;
            var rows = list.Query(className: "li").ToList();
            for (int i = 0; i < rows.Count; i++)
            {
                var bar = rows[i].Q(className: "bar");
                if (bar == null) continue;
                var w = bar.style.width.value;
                StepIn(bar, i < 5 ? 120 * i : 480, 700, 7, k => bar.style.width = new Length(w.value * k, w.unit));
            }
        }

        // ---------- Эволюции: what each weapon in hand still lacks to be reborn ----------
        VisualElement evoList()
        {
            var known = evolutionsKnown(meta, null);
            double wMax = chMod(game, "weapons", CONFIG.maxWeapons, Math.Min);
            double pMax = CONFIG.maxPassives + chMod(game, "passives", 0, (x, v) => x + v);
            double pCount = 0; foreach (var kv in game.passives) if (!PASSIVES[kv.Key].free) pCount++;
            var box = Div(null);
            box.Add(Text("lbl", "Оружие " + armsOf(game).Count + " из " + JsNum.ToString(wMax) + " · предметы " + JsNum.ToString(pCount) + " из " + JsNum.ToString(pMax)));
            var ul = Div("evo");
            foreach (var w in armsOf(game))
            {
                var W = WEAPONS[w.id];
                VisualElement Info(string b, string i) => Div("ei", Text("b", b), Text("i", i));
                if (W.evolved) { ul.Add(Div("li ok", Pic(icon(W.icon)), Info(W.name, "Уже переродилось"))); continue; }
                string evId = null;
                foreach (var kv in WEAPONS_EVOLVED) if (kv.Value.from == w.id) { evId = kv.Key; break; }
                if (evId == null) { ul.Add(Div("li", Pic(icon(W.icon)), Info(W.name, "Не перерождается"))); continue; }
                var E = WEAPONS_EVOLVED[evId]; var Pd = PASSIVES[E.needs];
                bool maxed = w.level >= W.max, has = game.passives.Has(E.needs) && T(game.passives[E.needs]), ready = maxed && has;
                var lacks = new List<string>();
                if (!maxed) lacks.Add("уровень " + JsNum.ToString(w.level) + " из " + JsNum.ToString(W.max));
                if (!has) lacks.Add("нужен «" + Pd.name + "»" + (pCount >= pMax && !Pd.free ? ", но места под предметы нет" : ""));
                bool k = known.Contains(evId);
                ul.Add(Div("li" + (ready ? " ok" : ""), Pic(icon(W.icon)), Info(W.name, ready ? "Готово: переродится в ближайшем сундуке" : string.Join(" · ", lacks)),
                    Pic(icon(Pd.icon), has ? null : "off"), Text("em", "→"), Pic(armPic(evId, !k, 2))));
            }
            box.Add(ul);
            return box;
        }

        // ---------- Герой: what the hero's stats add up to right now: shrine, hero, items and challenges together ----------
        static string pctOrDash(double v) => Math.Abs(v) < 0.005 ? "—" : (v > 0 ? "+" : "−") + rnd(Math.Abs(v) * 100) + "%";
        static string statPct(double v) => Math.Abs(v) < 0.005 ? "0%" : (v > 0 ? "+" : "−") + rnd(Math.Abs(v) * 100) + "%";
        static string beadText(Stats st) { var C = CONFIG.hero.beads; double n = st.beads; return n > 0 ? JsNum.ToString(C.n + C.nPer * (n - 1)) : "0"; }   // Стеклянные бусы
        static string yawnText(Stats st) { var K = CONFIG.hero.yawn; double n = st.yawn; return n > 0 ? "до " + JsNum.ToString(K.most + K.mostPer * (n - 1)) + " врагов раз в " + JsNum.ToString(K.every + K.everyPer * (n - 1)) + " с" : "0"; }   // Сон-трава
        static string rodText(Stats st) { var K = CONFIG.hero.rod; double n = st.rod, c = K.hooks + JsMath.Floor((n - 1) / 2); string v(double x) => JsNum.ToString(JsMath.Round(x * 10) / 10).Replace('.', ','); return n > 0 ? "раз в " + v(K.every + K.everyPer * (n - 1)) + " с, " + JsNum.ToString(c) + " крючка" : "нет"; }   // Удочка
        static string seaText(Stats st) { var K = CONFIG.hero.sea; double n = st.sea; string v(double x) => JsNum.ToString(JsMath.Round(x * 10) / 10).Replace('.', ','); return n > 0 ? "раз в " + v(K.every + K.everyPer * (n - 1)) + " с, фигуры " + v(K.hold + K.holdPer * (n - 1)) + " с" : "нет"; }   // Море в бутылке
        static string uzdaText(Stats st) { var K = CONFIG.hero.uzda; double n = st.uzda; string v(double x) => JsNum.ToString(JsMath.Round(x * 10) / 10).Replace('.', ','); return n > 0 ? v(K.time + K.timePer * (n - 1)) + " с раз в " + v(K.every + K.everyPer * (n - 1)) + " с" : "нет"; }   // Уздечка
        static string zhmurText(Stats st) { var K = CONFIG.hero.zhmur; double n = st.zhmur; string v(double x) => JsNum.ToString(JsMath.Round(x * 10) / 10).Replace('.', ','); return n > 0 ? v(K.time + K.timePer * (n - 1)) + " с раз в " + v(K.every + K.everyPer * (n - 1)) + " с" : "нет"; }   // Платок для жмурок
        static string appleText(Stats st) { var K = CONFIG.hero.apple; double n = st.apple; return n > 0 ? "до " + JsNum.ToString(K.most + K.mostPer * (n - 1)) + " врагов раз в " + JsNum.ToString(JsMath.Round((K.every + K.everyPer * (n - 1)) * 10) / 10).Replace('.', ',') + " с" : "нет"; }   // Молодильное яблоко
        static string pytText(Stats st) { var K = CONFIG.hero.pyatak; double n = st.pyatak; return n > 0 ? "раз в " + JsNum.ToString(JsMath.Round((K.every + K.everyPer * (n - 1)) * 10) / 10).Replace('.', ',') + " с, до " + JsNum.ToString(K.hops + K.hopsPer * (n - 1)) + " голов" : "нет"; }   // Неразменный пятак
        static string mitText(Stats st) { var K = CONFIG.hero.mitten; double n = st.mitten; return n > 0 ? JsNum.ToString(K.room + K.roomPer * (n - 1)) + " врагов раз в " + JsNum.ToString(K.every + K.everyPer * (n - 1)) + " с" : "0"; }   // Рукавичка
        static string clewText(Stats st) { var K = CONFIG.hero.clew; double n = st.clew; return n > 0 ? JsNum.ToString(K.len + K.lenPer * (n - 1)) + " шагов раз в " + JsNum.ToString(JsMath.Round((K.every + K.everyPer * (n - 1)) * 10) / 10).Replace('.', ',') + " с" : "0"; }   // Клубок-путеводник
        static string combText(Stats st) { var K = CONFIG.hero.comb; double n = st.comb; return n > 0 ? "на " + JsNum.ToString(JsMath.Round((K.stand + K.standPer * (n - 1)) * st.dur * 10) / 10).Replace('.', ',') + " с раз в " + JsNum.ToString(JsMath.Round((K.every + K.everyPer * (n - 1)) * 10) / 10).Replace('.', ',') + " с" : "0"; }   // Гребень Яги
        static string vankaText(Stats st) { var C = CONFIG.hero.vanka; double n = st.vanka; return n > 0 ? JsNum.ToString(C.dmg + C.dmgPer * (n - 1)) + " урона" : "0"; }   // Ванька-встанька
        static string yokeText(Stats st) { var C = CONFIG.hero.yoke; double n = st.yoke, k = C.need + C.needPer * (n - 1); return n > 0 ? rnd(k) + " " + (k == 1 ? "кристалл" : "кристаллов") : "0"; }   // Коромысло
        static string hatText(Stats st) { var C = CONFIG.hero.hat; double n = st.hat; return n > 0 ? comma(C.dur + C.durPer * (n - 1)) + " с раз в " + rnd(C.rest + C.restPer * (n - 1)) + " с" : "0"; }   // Шапка-невидимка
        static string cuckText(Stats st) { double n = st.cuckoo; return n > 0 ? rnd(n) + (n > 1 && n < 5 ? " раза" : " раз") + " за " + rnd(CONFIG.hero.cuckoo.every) + " с" : "0"; }   // Часы с кукушкой
        static string hornText(Stats st) { var H = CONFIG.hero.horn; return T(st.horn) ? "за " + rnd(JsMath.Max(1, H.need + H.needPer * (st.horn - 1))) + " подряд" : "0"; }   // Охотничий рог
        static string leafText(Stats st) { var C = CONFIG.hero.plantain; return T(st.plantain) ? rnd((C.share + C.sharePer * (st.plantain - 1)) * 100) + "%" : "0"; }   // Подорожник
        static string veilText(Stats st) { var V = CONFIG.hero.veil; return T(st.veil) ? "−" + rnd((V.slow + V.slowPer * st.veil) * 100) + "%" : "0"; }   // Туманная вуаль
        static string shellText(Stats st) { var S = CONFIG.hero.shell; return T(st.shell) ? rnd((S.chance + S.chancePer * st.shell) * 100) + "%" : "0"; }
        static string markText(Stats st) => T(st.mark) ? "+" + rnd((CONFIG.hero.mark.dmg + CONFIG.hero.mark.dmgPer * st.mark) * 100) + "%" : "0";
        // Медальон возмездия: the damage each wound strikes back with (with might)
        // Волчий капкан: its bite (with might) and its hold
        static string trapText(Stats st) { var C = CONFIG.hero.trap; double n = st.trap; return T(n) ? JsNum.ToString(JsMath.Round((C.dmg + C.dmgPer * (n - 1)) * st.might)) + " · " + comma(double.Parse(toFixed(C.hold + C.holdPer * (n - 1), 1), INV)) + " с" : "0"; }
        // Застывший миг: how long the foes stand still, how often
        static string stasisText(Stats st) { var C = CONFIG.hero.stasis; return T(st.stasis) ? comma(double.Parse(toFixed(C.dur + C.durPer * (st.stasis - 1), 2), INV)) + " с раз в " + JsNum.ToString(JsMath.Round(C.every + C.everyPer * (st.stasis - 1))) + " с" : "0"; }
        // Свисток ласки: how often the weasel runs off for gems
        static string weaselText(Stats st) { var W = CONFIG.hero.weasel; return T(st.weasel) ? "раз в " + comma(double.Parse(toFixed(W.every + W.everyPer * (st.weasel - 1), 1), INV)) + " с" : "0"; }
        static string revengeText(Stats st) => T(st.revenge) ? JsNum.ToString(JsMath.Round(CONFIG.hero.revenge.dmg * st.revenge * st.might)) : "0";
        static string comma(double v) => JsNum.ToString(v).Replace('.', ',');

        VisualElement heroStats()
        {
            var g = game; var st = g.stats;
            double might = st.might * (g.dusk ? 1 + st.duskMight : 1) - 1, gm = runGoldMul(g);
            var rows = new List<(string ic, string name, string v, double d)>();
            void row(string ic, string name, string v, double d) => rows.Add((ic, name, v, d));
            void opt(double on, string ic, string name, Func<string> v) { if (T(on)) rows.Add((ic, name, v(), on)); }
            bool omen(string id) => g.omens != null && g.omens.Contains(id);
            row("iHeart", "Здоровье", JsNum.ToString(Math.Ceiling(g.hero.hp)) + "/" + JsNum.ToString(g.hero.maxHp), 0);
            row("iMight", "Урон", pctOrDash(might), might);
            row("iTome", "Перезарядка", pctOrDash(st.cd - 1), 1 - st.cd);
            row("iHaste", "Скорость", pctOrDash(st.speed - 1), st.speed - 1);
            row("iArea", "Размер атак", pctOrDash(st.area - 1), st.area - 1);
            row("iMagnet", "Сбор", pctOrDash(st.magnet - 1), st.magnet - 1);
            row("iRegen", "Лечение", st.regen > 0.005 ? "+" + toFixed(st.regen, 1) + "/с" : "—", st.regen);
            row("iArmor", "Броня", T(st.armor) ? JsNum.ToString(st.armor) : "—", st.armor);
            opt(st.grace, "iBell", "Передышка", () => toFixed(CONFIG.hero.iframes + st.grace, 1).Replace('.', ',') + " с");
            opt(st.revenge, "iRevenge", "Возмездие", () => revengeText(st));
            opt(st.shell, "iShell", "Отскок", () => shellText(st));
            opt(st.plantain, "iPlantain", "Заживает", () => leafText(st));
            opt(st.beads, "iBeads", "Упали на бусинах", () => JsNum.ToString(g.beadFell));
            opt(st.rod, "iRod", "Вытянул рыб, сварил ухи", () => JsNum.ToString(g.rodFish) + ", " + JsNum.ToString(g.rodSoups));
            opt(st.sea, "iSea", "Промокло, расколдовано фигур", () => JsNum.ToString(g.seaWet) + ", " + JsNum.ToString(g.seaHits));
            opt(st.uzda, "iUzda", "Разных скакунов, потоптано и отлягано", () => JsNum.ToString(g.uzdWho != null ? g.uzdWho.Count : 0) + ", " + JsNum.ToString(g.uzdTrod + g.uzdHits));
            opt(st.zhmur, "iZhmur", "Поймано в жмурки, игр выиграно", () => JsNum.ToString(g.zhmCaught) + ", " + JsNum.ToString(g.zhmWon));
            opt(st.apple, "iApple", "Осалил малышей, всех разом", () => JsNum.ToString(g.molTags) + ", " + JsNum.ToString(g.molAll));
            opt(st.pyatak, "iPyatak", "Пятак: откупил, вернул здоровья", () => JsNum.ToString(g.pytN) + ", " + JsNum.ToString(JsMath.Round(g.pytMend)));
            opt(st.mitten, "iMitten", "Рукавичка: надета, лопнула", () => JsNum.ToString(g.mitPuts) + ", " + JsNum.ToString(g.mitBursts));
            opt(st.clew, "iClew", "Клубок: смотан, сшиб", () => JsNum.ToString(g.clewFull) + ", " + JsNum.ToString(g.clewHit));
            opt(st.comb, "iComb", "Увязло в лесу", () => JsNum.ToString(g.combHeld));
            if (T(g.combEat)) opt(st.comb, "iComb", "Съедено земляники", () => JsNum.ToString(g.combEat));
            opt(st.yawn, "iYawn", "Зевнули и уснули", () => JsNum.ToString(g.yawnF));
            if (T(g.dreams)) opt(st.yawn, "iYawn", "Раны оказались сном", () => JsNum.ToString(g.dreams));
            opt(st.vanka, "iVanka", "Оплеух от Ваньки", () => JsNum.ToString(g.vankaHits));
            opt(st.yoke, "iYoke", "Вёдра", () => JsNum.ToString(g.yokeA) + " и " + JsNum.ToString(g.yokeB) + " из " + JsNum.ToString(Sim.yokeNeed(g)));
            opt(st.hat, "iHat", "Шапка прячет", () => hatText(st));
            opt(st.cuckoo, "iCuckoo", "Кукушка кукует", () => cuckText(st));
            opt(st.horn, "iHorn", "Рог трубит", () => hornText(st));
            opt(st.veil, "iVeil", "Туман", () => veilText(st));
            opt(st.shove, "iPaw", "Толчок", () => "+" + rnd(CONFIG.hero.paw.kb * st.shove * 100) + "%");
            opt(st.dashMore, "iDash2", "Рывки", () => JsNum.ToString(1 + st.dashMore) + " подряд");
            opt(st.forge, "iForge", "Кузня", () => "+" + JsNum.ToString(st.forge) + " ур.");
            opt(st.kit, "iPack", "Мешок", () => st.kit > 1 ? JsNum.ToString(st.kit) + " предмета" : "1 предмет");
            opt(st.feather, "iFeather", "Рывок рассекает", () => JsNum.ToString(JsMath.Round(CONFIG.dash.feather.cut * st.feather * st.might)));
            opt(st.mark, "iMark", "Метка", () => markText(st));
            row("iStarfall", "Крит", st.crit > 0.005 ? rnd(st.crit * 100) + "%" : "—", st.crit);
            opt(st.ignite, "iFlint", "Поджог", () => rnd(st.ignite * 100) + "%");
            opt(st.evade, "iFoxtail", "Уворот", () => rnd(st.evade * 100) + "%");
            opt(st.temper, "iTemper", "Насквозь", () => rnd(st.temper * 100) + "%");
            opt(st.spill, "iSpill", "Искра", () => rnd(st.spill * 100) + "%");
            opt(st.trap, "iTrap", "Капкан", () => trapText(st));
            opt(st.weasel, "iWhistle", "Ласка", () => weaselText(st));
            opt(st.stasis, "iStasis", "Застывший миг", () => stasisText(st));
            opt(st.dread, "iDread", "Испуг", () => rnd(st.dread * 100) + "%");
            opt(st.amount, "iMirror", "Снаряды", () => "+" + JsNum.ToString(st.amount));
            opt(st.petMight, "iSpirit", "Укус волков", () => pctOrDash(st.petMight));
            opt(st.bigMight, "iHammer", "По крупным", () => pctOrDash(st.bigMight));
            opt(st.runeLure, "iRune", "Зов рун", () => pctOrDash(st.runeLure));
            opt(st.runeMight, "iSigil", "Сила рун", () => pctOrDash(st.runeMight));
            opt(st.bladeCount, "iOrbit", "Клинки", () => "+" + JsNum.ToString(st.bladeCount));
            opt(st.bladeSwing, "iMaelstrom", "Взмах", () => "×" + JsNum.ToString(1 + st.bladeSwing));
            opt(st.zapChain, "iZap", "Цепь молний", () => "+" + JsNum.ToString(st.zapChain));
            opt(st.zapArc, "iWrath", "Сила цепи", () => rnd(Math.Min(1, 0.7 + st.zapArc) * 100) + "%");
            opt(st.beamLen, "iPrism", "Длина луча", () => pctOrDash(st.beamLen));
            opt(st.beamFork, "iRainbow", "Раскол луча", () => "×3");
            opt(st.idolLure, "iIdol", "Зов идолов", () => "да");
            opt(st.idolLife, "iCircle", "Идолы стоят", () => pctOrDash(st.idolLife));
            opt(st.trailLife, "iStride", "Тропа горит", () => pctOrDash(st.trailLife));
            opt(st.gustGather, "iGust", "Сбор ветром", () => "да");
            opt(st.gustBack, "iStormEye", "Ответный ветер", () => JsNum.ToString(st.gustBack));
            opt(st.wellHeal, "iWell", "Лечит взрыв", () => "+" + comma(st.wellHeal));
            opt(st.wellSlow, "iAbyss", "Вязнут", () => comma(st.wellSlow) + " с");
            opt(st.flailRun, "iFlail", "Разгон кистеня", () => "×" + JsNum.ToString(1 + st.flailRun));
            opt(st.flailLen, "iChainWrath", "Цепь", () => "+" + JsNum.ToString(st.flailLen));
            opt(st.vineSip, "iVine", "Глоток лозы", () => "+" + rnd(st.vineSip * 100) + "%");
            opt(st.vineJump, "iGorge", "Перескок лозы", () => "да");
            opt(st.beeCount, "iBees", "Пчёлы", () => "+" + JsNum.ToString(st.beeCount));
            opt(st.beeHop, "iHive", "Перелёт пчелы", () => "+" + JsNum.ToString(st.beeHop));
            opt(st.sporeStacks, "iSpores", "Слои яда", () => "+" + JsNum.ToString(st.sporeStacks));
            opt(st.sporeReach, "iMycel", "Облако спор", () => pctOrDash(st.sporeReach));
            opt(st.soulCap, "iSouls", "Души в фонаре", () => "+" + JsNum.ToString(st.soulCap));
            opt(st.soulPierce, "iSoulfire", "Пробой огонька", () => "+" + JsNum.ToString(st.soulPierce));
            opt(st.ravenCut, "iRaven", "Добивание", () => "+" + JsNum.ToString(st.ravenCut) + "%");
            opt(st.ravenChain, "iSeers", "Цепь охоты", () => "да");
            opt(st.kiteLen, "iKite", "Нитка змея", () => "+" + rnd(st.kiteLen * 100) + "%");
            opt(st.kiteSlow, "iKite", "Замедление", () => comma(st.kiteSlow) + " с");
            opt(st.stakeTwin, "iStockade", "Второй ряд", () => "да");
            opt(st.stakeMore, "iStakes", "Колья в ряду", () => "+" + JsNum.ToString(st.stakeMore));
            opt(st.crownSelf, "iCrown", "Осколок сам", () => "раз в " + comma(st.crownSelf) + " с");
            opt(st.crownSplit, "iDiadem", "Раскол осколка", () => "на " + JsNum.ToString(st.crownSplit));
            opt(st.tumbleMore, "iTumble", "Кусты", () => "+" + JsNum.ToString(st.tumbleMore));
            opt(st.tumbleHead, "iDryrush", "Куст подрос", () => "как после " + JsNum.ToString(st.tumbleHead));
            opt(st.divo, "iPtichnitsa", "Прилипло к гусю, встряхнулся раз", () => JsNum.ToString(g.divStuck) + ", " + JsNum.ToString(g.divN));
            opt(st.scamp, "iScamp", "Стукнул лбами, ручейков до конца", () => JsNum.ToString(g.scpN + g.scpPast) + ", " + JsNum.ToString(g.scpFull));
            opt(st.leshy, "iLeshy", "Наступил на врагов, крикнул «Ау!»", () => JsNum.ToString(g.lshHits) + ", " + JsNum.ToString(g.lshHoots));
            opt(st.crock, "iGorshenya", "Прятался под корчагой, стуков по ней", () => JsNum.ToString(g.crkN) + ", " + JsNum.ToString(g.crkRaps));
            opt(st.kolob, "iKolobok", "Песенки спеты, сбито кеглями", () => JsNum.ToString(g.kolN) + ", " + JsNum.ToString(g.kolHits + g.kolBowl));
            opt(st.pave, "iKitovras", "Дороги: пройдено, проложено", () => JsNum.ToString(g.pavEnds) + ", " + JsNum.ToString(g.pavN));
            opt(st.bayun, "iBayun", "Песни, сказки, цепь", () => JsNum.ToString(g.bynSongs) + ", " + JsNum.ToString(g.bynTales) + ", " + JsNum.ToString(g.bynChains));
            opt(st.goat, "iGoat", "Рога: подняла, сшибла", () => JsNum.ToString(g.goatN) + ", " + JsNum.ToString(g.goatBowl));
            opt(st.clack, "iClack", "Игрушка: ударов, сшибла", () => JsNum.ToString(g.clackN) + ", " + JsNum.ToString(g.clackHits));
            opt(st.gild, "iGild", "Позолотила врагов", () => JsNum.ToString(g.gildG));
            opt(st.tale, "iTale", "Звери из теней сразили", () => JsNum.ToString(g.taleKills));
            opt(st.solo, "iGusli", "Плясун раскидал", () => JsNum.ToString(g.soloHit));
            opt(st.quilt, "iNeedle", "Лоскуты", () => JsNum.ToString(g.scraps) + " из " + JsNum.ToString(CONFIG.hero.quilt.need));
            opt(st.glass, "iHare", "Зеркала", () => "отражений в каждом: " + JsNum.ToString(CONFIG.hero.glass.uses));
            opt(st.leafHeap, "iBroom", "Куча листьев", () => "тлеет " + JsNum.ToString(CONFIG.hero.leaf.life) + " с");
            opt(st.dollMelt, "iDoll", "Лужицы воска", () => "от булавки");
            opt(st.augerMore, "iAuger", "Буравы", () => "+" + JsNum.ToString(st.augerMore));
            opt(st.augerSpin, "iEverauger", "Бурав раскручен", () => "как за " + comma(st.augerSpin) + " с");
            opt(st.pipeMore, "iPipe", "Зачарует", () => "+" + JsNum.ToString(st.pipeMore));
            opt(st.pipeFeed, "iFoxpipe", "Чары от добычи", () => "+" + comma(st.pipeFeed) + " с");
            opt(st.lassoMore, "iLasso", "Арканы", () => "+" + JsNum.ToString(st.lassoMore));
            opt(st.lassoSpin, "iNoose", "Раскрутка", () => "да");
            opt(st.bubbleMore, "iBubble", "Пузыри", () => "+" + JsNum.ToString(st.bubbleMore));
            opt(st.bubbleDrift, "iFroth", "Унос пузыря", () => "да");
            opt(st.pegMore, "iThread", "Колышки", () => "+" + JsNum.ToString(st.pegMore));
            opt(st.threadW, "iWeb", "Нить шире", () => "×" + toFixed((THREAD.w + st.threadW) / THREAD.w, 0));
            opt(st.discEdge, "iDisc", "Отскок диска", () => "+" + rnd(st.discEdge * 100) + "%");
            opt(st.discLife, "iPearlDisc", "Полёт диска", () => "+" + comma(st.discLife) + " с");
            if (st.dur != 1) row("iAmber", "Длительность", pctOrDash(st.dur - 1), st.dur - 1);
            opt(st.omenPick, "iOmenStar", "Знамения", () => "из " + JsNum.ToString(CONFIG.omen.offer + st.omenPick));
            if (omen("hunt")) row("iOmenHunt", "Трофеи", JsNum.ToString(Math.Min(Or(g.trophies, 0), CONFIG.omen.hunt.cap)) + " из " + JsNum.ToString(CONFIG.omen.hunt.cap), Or(g.trophies, 0));
            if (omen("poise")) row("iOmenPoise", "Без царапины", "+" + rnd(Or(g.poise, 0) * CONFIG.omen.poise.step * 100) + "%", Or(g.poise, 0));
            if (omen("thick")) row("iOmenThick", "В гуще", "+" + rnd(Or(g.thick, 0) * CONFIG.omen.thick.step * 100) + "%", Or(g.thick, 0));
            if (omen("umbra")) row("iOmenUmbra", "Урон тени", fmtNum(JsMath.Round(Or(g.umbraDmg, 0))), Or(g.umbraHits, 0));
            if (omen("lamps")) row("iOmenLamps", "Находки из фонарей", JsNum.ToString(Or(g.lampFinds, 0)), Or(g.lampFinds, 0));
            if (omen("strew")) row("iOmenStrew", "Вспышки россыпи", JsNum.ToString(Or(g.strewN, 0)), Or(g.strewN, 0));
            if (omen("debt")) row("iOmenDebt", "Списано с ран", JsNum.ToString(JsMath.Round(Or(g.debtCut, 0))), Or(g.debtCut, 0));
            if (g.sneeze != null) row("iOmenSneeze", "Чихнули следом", JsNum.ToString(Or(g.snzBest, 0)), Or(g.snzN, 0));
            if (g.rub != null) { row("iOmenInside", "Тумаков за одну рубаху", JsNum.ToString(Or(g.rubBest, 0)), Or(g.rubCuffs, 0)); row("iOmenInside", "Вывернуто врагов", JsNum.ToString(Or(g.rubTurned, 0)), Or(g.rubTurned, 0)); }
            if (g.daisy != null) { row("iOmenDaisy", "Слов ромашки сбылось", JsNum.ToString(Or(g.dsyKinds, 0)) + " из 6", Or(g.dsyHeld, 0)); row("iOmenDaisy", "Больше всего одним словом", JsNum.ToString(Or(g.dsyBest, 0)), Or(g.dsyHits, 0)); }
            if (g.slumber != null) { row("iOmenSlumber", "Растоптано за один сон", JsNum.ToString(Or(g.slmBest, 0)), Or(g.slmN, 0)); row("iOmenSlumber", "Подрос во сне", "+" + JsNum.ToString(Or(g.slmGrew, 0)), Or(g.slmGrew, 0)); }
            if (g.eagle != null) row("iOmenEagle", "Больше всех в клетке", JsNum.ToString(Or(g.eglBest, 0)), Or(g.eglHead, 0) + Or(g.eglTail, 0));
            if (g.guest != null) row("iOmenGuest", "Гость смахнул разом", JsNum.ToString(Or(g.gstBest, 0)), Or(g.gstMeet, 0));
            if (g.rooster != null) row("iOmenRooster", "Застала одна заря", JsNum.ToString(Or(g.dwnBest, 0)), Or(g.dwnMet, 0));
            if (g.crane != null) row("iOmenCrane", "Ударов одного клина", JsNum.ToString(Or(g.crnBest, 0)), Or(g.crnCaught, 0));
            if (g.depart != null) row("iOmenDepart", "Присело разом", JsNum.ToString(Or(g.depBest, 0)), Or(g.depN, 0));
            if (g.china != null) row("iOmenChina", "Стопок за один звон", JsNum.ToString(Or(g.chinaBest, 0)), Or(g.chinaBroke, 0));
            if (g.iris != null) row("iOmenIris", "Лягушек с одной радуги", JsNum.ToString(Or(g.irisBest, 0)), Or(g.irisN, 0));
            if (g.salt != null) row("iOmenSalt", "Самая большая куча-мала", JsNum.ToString(Or(g.pileBest, 0)), Or(g.pileN, 0));
            if (g.comet != null) row("iOmenComet", "Взмахи хвоста кометы", JsNum.ToString(Or(g.cometN, 0)), Or(g.cometN, 0));
            if (omen("zodiac")) row("iOmenZodiac", "Урон созвездий", fmtNum(JsMath.Round(Or(g.zodDmg, 0))), Or(g.zodN, 0));
            if (omen("fork")) row("iOmenFork", "Пройдено дорог", JsNum.ToString(Or(g.forkTook, 0)) + " из " + JsNum.ToString(Or(g.forkN, 0)), Or(g.forkTook, 0));
            if (omen("cat")) row("iOmenCat", "Споткнулись о кошку", JsNum.ToString(Or(g.catTrips, 0)), Or(g.catTrips, 0));
            if (omen("year") && g.yearSeason >= 0) row("iOmenYear", "Время года", YEAR_NAMES[(int)g.yearSeason], 1);
            if (omen("rush")) row("iOmenRush", "Разбег", "+" + rnd(Or(g.rush, 0) * CONFIG.omen.rush.step * 100) + "%", Or(g.rush, 0));
            opt(st.luck, "iClover", "Удача", () => Math.Min(100, rnd(st.luck * 100)) + "%");
            row("iBook", "Опыт", pctOrDash(st.growth - 1), st.growth - 1);
            opt(st.sage, "iChalice", "Кристалл ×2", () => rnd(st.sage * 100) + "%");
            row("iCoin", "Золото", pctOrDash(st.greed * gm - 1), st.greed * gm - 1);
            double rv = st.revives - Or(g.revivesUsed, 0);
            row("iAnkh", "Воскрешение", rv > 0 ? "×" + JsNum.ToString(rv) : "—", rv);
            row("iDice", "Переброс", "×" + JsNum.ToString(rerollsLeft(g)), 0);
            row("iSeal", "Изгнание", "×" + JsNum.ToString(banishesLeft(g)), 0);
            var ul = Div("hstats");
            foreach (var (ic, name, v, d) in rows)
                ul.Add(Div(name.Length * 6.5 + v.Length * 8 > 118 ? "li long" : "li", Pic(icon(ic)), Text("n", name), Text("v" + (d > 0.004 ? " up" : d < -0.004 ? " down" : ""), v)));   // a row whose name and value would not fit half the card takes the whole line
            var box = Div(null, ul);
            if (g.dusk && T(st.duskMight)) box.Add(Text("hnote", "В урон входит бонус сумерек"));
            return box;
        }

        // ---------- the cards' «было → станет» ----------
        // what an item card changes for this hero, as the «Герой» tab counts it: «Скорость −12% → −2%» for the warden. The
        // after side runs the sim's own recalcStats on a copy with the item one level up, so hero, shrine, omen and
        // challenge bonuses and the caps all count. `swap`: the item's own text only restates the number, so from its
        // second level the card shows just the line
        sealed class CardStat { public string name; public Func<Stats, string> v; public bool swap; }
        Dictionary<string, CardStat> cardStat;
        Dictionary<string, CardStat> CARD_STAT => cardStat ??= new Dictionary<string, CardStat>
        {
            ["might"] = new CardStat { name = "Урон", v = st => statPct(st.might * (game.dusk ? 1 + st.duskMight : 1) - 1), swap = true },
            ["speed"] = new CardStat { name = "Скорость", v = st => statPct(st.speed - 1), swap = true },
            ["cd"] = new CardStat { name = "Перезарядка", v = st => statPct(st.cd - 1), swap = true },
            ["maxHp"] = new CardStat { name = "Здоровье", v = st => JsNum.ToString(st.maxHp) },
            ["magnet"] = new CardStat { name = "Сбор", v = st => statPct(st.magnet - 1), swap = true },
            ["regen"] = new CardStat { name = "Лечение", v = st => st.regen > 0.005 ? "+" + toFixed(st.regen, 1) + "/с" : "0", swap = true },
            ["armor"] = new CardStat { name = "Броня", v = st => JsNum.ToString(st.armor), swap = true },
            ["area"] = new CardStat { name = "Размер атак", v = st => statPct(st.area - 1), swap = true },
            ["amount"] = new CardStat { name = "Снаряды", v = st => "+" + JsNum.ToString(st.amount) },
            ["crit"] = new CardStat { name = "Крит", v = st => rnd(st.crit * 100) + "%", swap = true },
            ["dur"] = new CardStat { name = "Длительность", v = st => statPct(st.dur - 1) },
            ["luck"] = new CardStat { name = "Удача", v = st => Math.Min(100, rnd(st.luck * 100)) + "%" },
            ["grace"] = new CardStat { name = "Передышка", v = st => toFixed(CONFIG.hero.iframes + st.grace, 1).Replace('.', ',') + " с" },
            ["revenge"] = new CardStat { name = "Возмездие", v = revengeText, swap = true },
            ["shell"] = new CardStat { name = "Отскок", v = shellText, swap = true },
            ["plantain"] = new CardStat { name = "Заживает", v = leafText, swap = true },
            ["beads"] = new CardStat { name = "Бусин на нитке", v = beadText, swap = true },   // Стеклянные бусы
            ["yawn"] = new CardStat { name = "Заснёт", v = yawnText, swap = true },   // Сон-трава
            ["rod"] = new CardStat { name = "Рыбалка", v = rodText, swap = true },   // Удочка
            ["sea"] = new CardStat { name = "Море", v = seaText, swap = true },   // Море в бутылке
            ["uzda"] = new CardStat { name = "Верхом", v = uzdaText, swap = true },   // Уздечка
            ["zhmur"] = new CardStat { name = "Водит", v = zhmurText, swap = true },   // Платок для жмурок
            ["apple"] = new CardStat { name = "Молодеет", v = appleText, swap = true },   // Молодильное яблоко
            ["pyatak"] = new CardStat { name = "Откуп", v = pytText, swap = true },   // Неразменный пятак
            ["mitten"] = new CardStat { name = "Вмещает", v = mitText, swap = true },   // Рукавичка
            ["clew"] = new CardStat { name = "Нить", v = clewText, swap = true },   // Клубок-путеводник
            ["comb"] = new CardStat { name = "Лес", v = combText, swap = true },   // Гребень Яги
            ["vanka"] = new CardStat { name = "Оплеуха", v = vankaText, swap = true },   // Ванька-встанька
            ["yoke"] = new CardStat { name = "Ведро", v = yokeText, swap = true },   // Коромысло
            ["hat"] = new CardStat { name = "Шапка", v = hatText, swap = true },   // Шапка-невидимка
            ["cuckoo"] = new CardStat { name = "Кукушка", v = cuckText, swap = true },   // Часы с кукушкой
            ["horn"] = new CardStat { name = "Рог", v = hornText, swap = true },   // Охотничий рог: how many foes of one streak sound it   // Подорожник: the share of each wound that mends back
            ["veil"] = new CardStat { name = "Туман", v = veilText, swap = true },
            ["shove"] = new CardStat { name = "Толчок", v = st => statPct(CONFIG.hero.paw.kb * st.shove), swap = true },
            ["mark"] = new CardStat { name = "Метка", v = markText, swap = true },
            ["sage"] = new CardStat { name = "Кристалл ×2", v = st => rnd(st.sage * 100) + "%", swap = true },
            ["ignite"] = new CardStat { name = "Поджог", v = st => rnd(st.ignite * 100) + "%", swap = true },
            ["evade"] = new CardStat { name = "Уворот", v = st => rnd(st.evade * 100) + "%", swap = true },
            ["trap"] = new CardStat { name = "Капкан", v = trapText, swap = true },
            ["weasel"] = new CardStat { name = "Ласка", v = weaselText, swap = true },
            ["stasis"] = new CardStat { name = "Застывший миг", v = stasisText, swap = true },
            ["spill"] = new CardStat { name = "Искра", v = st => rnd(st.spill * 100) + "%", swap = true },
            ["temper"] = new CardStat { name = "Насквозь", v = st => rnd(st.temper * 100) + "%", swap = true },
            ["dread"] = new CardStat { name = "Испуг", v = st => rnd(st.dread * 100) + "%", swap = true },
        };
        // the text lines of a card: its own text, the «было → станет» line, or the line in its place
        List<VisualElement> statLine(Choice c, string text)
        {
            var plain = Text("ctext", text);
            var P = c.kind == "passive" && PASSIVES.Has(c.id) ? PASSIVES[c.id] : null;
            if (P == null || P.stat == null || !CARD_STAT.TryGetValue(P.stat, out var row)) return new List<VisualElement> { plain };
            var t = game.Clone();
            t.passives = game.passives.Copy(); t.passives[c.id] = c.level;
            t.hero = game.hero.Clone();
            recalcStats(t);
            string a = row.v(game.stats), b = row.v(t.stats);
            if (a == b) return new List<VisualElement> { plain };
            string line = row.name + " " + a + " → " + goldTxt(b);
            return row.swap && c.level > 1 ? new List<VisualElement> { Text("ctext cnow", line) } : new List<VisualElement> { plain, Text("cnow", line) };
        }
        // what a weapon card's next level changes, in the weapon's own numbers (before the hero's might, cooldown and
        // area): «Урон 15 → 20», «Перезарядка 1 → 0,8 с». When the numbers say all the level does, they stand in place of
        // its text; a level that does more keeps its text with the numbers under it. A new weapon and an evolution show none
        static readonly HashSet<string> W_SEC = new HashSet<string> { "cd", "tick", "rate", "life", "slow", "twang", "rehit", "hold", "spell", "glow", "hide", "smoke", "spin" };
        static readonly HashSet<string> W_PCT = new HashSet<string> { "execute" };
        static string wNum(string k, double v, bool unit = false) => k == "size" ? "×" + trimFixed(v, 2)
            : trimFixed(v, W_SEC.Contains(k) ? 2 : 1) + (unit && W_SEC.Contains(k) ? " с" : unit && W_PCT.Contains(k) ? "%" : "");
        static string wLabel(string id, string k) =>
            UiText.W_NUM_BY.TryGetValue(id, out var own) && own.ContainsKey(k) ? own[k] : UiText.W_NUM.TryGetValue(k, out var l) ? l : null;
        (bool swap, VisualElement el)? weaponLine(Choice c)
        {
            var def = c.kind == "weapon" && WEAPONS.Has(c.id) ? WEAPONS[c.id] : null;
            if (def == null || def.levels == null || c.level < 2 || def.levels.Length < c.level - 1 || def.levels[(int)c.level - 2] == null) return null;
            if (!UiText.W_MOD_KEYS.TryGetValue(c.id, out var lk) || lk.Length < c.level - 1) return null;
            double ex = extraCount(game, c.id);
            var a = weaponStats(c.id, c.level - 1, ex); var b = weaponStats(c.id, c.level, ex);
            var keys = lk[(int)c.level - 2];
            var parts = new List<string>();
            foreach (var k in keys)
            {
                var lbl = wLabel(c.id, k);
                if (string.IsNullOrEmpty(lbl) || Eq(a[k], b[k])) continue;
                parts.Add(lbl + " " + wNum(k, a[k]) + " → " + goldTxt(wNum(k, b[k], true)));
            }
            if (parts.Count == 0) return null;
            bool all = parts.Count == keys.Length;
            return (all, Text((all ? "ctext " : "") + "cnow wnum", string.Join(" · ", parts)));
        }
        // the lines a level or chest card shows under its name
        List<VisualElement> cardLines(Choice c, string text)
        {
            var wl = weaponLine(c);
            if (wl.HasValue && wl.Value.swap) return new List<VisualElement> { wl.Value.el };
            var lines = statLine(c, text);
            if (wl.HasValue) lines.Add(wl.Value.el);
            return lines;
        }
        // Точильный камень: what one more stone makes of this hero's damage
        VisualElement whetLine()
        {
            var t = game.Clone(); t.whets = Or(game.whets, 0) + 1; t.hero = game.hero.Clone();
            recalcStats(t);
            var row = CARD_STAT["might"];
            return Text("cnow", row.name + " " + row.v(game.stats) + " → " + goldTxt(row.v(t.stats)));
        }
    }
}
