// main.js: what lasts between runs (sr_meta, sr_run and sr_best in the browser's localStorage) and the run that was
// left open when the app closed. Here they are files in Application.persistentDataPath, written whole to a .tmp file
// first, so an app killed while writing keeps the last good copy.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using Twilight.Core;
using UnityEngine;
using static Twilight.Core.Config;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

namespace Twilight.App
{
    static class Store
    {
        static string PathOf(string key) => System.IO.Path.Combine(Application.persistentDataPath, key + ".json");

        public static string Get(string key)
        {
            try
            {
                string p = PathOf(key);
                if (File.Exists(p)) return File.ReadAllText(p);
                return File.Exists(p + ".tmp") ? File.ReadAllText(p + ".tmp") : null;   // killed between the two steps of Set
            }
            catch (Exception e) { Debug.LogWarning("Store.Get " + key + ": " + e.Message); return null; }
        }

        public static void Set(string key, string text)
        {
            try
            {
                string p = PathOf(key), tmp = p + ".tmp";
                File.WriteAllText(tmp, text);
                if (File.Exists(p)) File.Delete(p);
                File.Move(tmp, p);
            }
            catch (Exception e) { Debug.LogWarning("Store.Set " + key + ": " + e.Message); }
        }

        public static void Remove(string key)
        {
            try { string p = PathOf(key); if (File.Exists(p)) File.Delete(p); if (File.Exists(p + ".tmp")) File.Delete(p + ".tmp"); }
            catch (Exception e) { Debug.LogWarning("Store.Remove " + key + ": " + e.Message); }
        }
    }

    public sealed partial class App
    {
        const string META_KEY = "sr_meta", RUN_KEY = "sr_run", BEST_KEY = "sr_best";
        Meta meta = new Meta();
        double best;   // the longest run ever (sr_best)

        // what the results screen and the pop-ups need of the run in play (fields of the run object in main.js)
        List<string> achRun = new List<string>();          // achievements reached this run
        List<Quest> questRun = new List<Quest>();          // errands done this run (null: all three)
        HashSet<string> seenBeasts = new HashSet<string>(); // foes, evolutions ('%id') and mastery ranks ('#id' + rank) already announced
        double earned;                                     // gold banked at the end
        bool dailyRec, nightRec, newLook;
        List<string> newMaps = new List<string>(), recNew = new List<string>();
        List<MasteryUp> mastNew = new List<MasteryUp>();
        double achT, saveT = 15;

        static string dayKey(int shift = 0) => DateTime.Now.Date.AddDays(shift).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

        // ---------- progress ----------
        void loadMeta()
        {
            var b = Store.Get(BEST_KEY);
            best = b != null && double.TryParse(b, NumberStyles.Float, CultureInfo.InvariantCulture, out var bv) && bv > 0 ? bv : 0;
            meta = new Meta();
            try
            {
                var text = Store.Get(META_KEY);
                if (text != null && JsJson.Parse(text) is JsonObj o && o["gold"] is double)
                {
                    var m = JsJson.To<Meta>(o);
                    m.levels = m.levels ?? new JsMap<double>();
                    m.heroes = m.heroes ?? new List<string>();
                    m.maps = m.maps ?? new List<string>();
                    if (m.hero == null || !HEROES.Has(m.hero)) m.hero = "wanderer";
                    if (m.map == null || !MAPS.Has(m.map)) m.map = "forest";
                    m.chal = (m.chal ?? new List<string>()).FindAll(id => CHALLENGES.Has(id));
                    m.beasts = m.beasts ?? new JsMap<double>(); m.wounds = m.wounds ?? new JsMap<double>(); m.felled = m.felled ?? new JsMap<double>();
                    m.evs = m.evs ?? new JsMap<double>(); m.gifts = m.gifts ?? new JsMap<double>();
                    if (double.IsNaN(m.nightBest)) m.nightBest = 0;
                    if (double.IsNaN(m.wins)) m.wins = 0;
                    m.arms = m.arms ?? new JsMap<double>(); m.armKills = m.armKills ?? new JsMap<double>();
                    m.runs = (m.runs ?? new List<ChronEntry>()).FindAll(e => e != null);
                    m.recs = m.recs ?? new Recs();
                    m.daily = m.daily ?? new DailyRec();
                    if (m.quests != null && (m.quests.list == null || !m.quests.list.TrueForAll(q => q != null && QUESTS.Has(q.k)))) m.quests = null;
                    m.looks = m.looks ?? new JsMap<bool>();
                    if (m.aim != null && (m.aim.id == null || !ACHIEVEMENTS.Has(m.aim.id) || m.ach != null && m.ach.Contains(m.aim.id))) m.aim = null;
                    if (m.aim != null && double.IsNaN(m.aim.best)) m.aim.best = 0;
                    meta = m;
                }
            }
            catch (Exception e) { Debug.LogWarning("sr_meta unreadable: " + e.Message); }
            // players from before the tips existed already know the basics
            if (meta.tips == null) meta.tips = best > 0 ? new List<string>(TIPS.Keys) : new List<string>();
            // achievements arrived later: credit what the record and the win counter already prove
            if (meta.ach == null)
            {
                meta.ach = new List<string>();
                var old = new JsMap<double> { ["t"] = best, ["won"] = meta.wins > 0 ? 1 : 0 };
                foreach (var kv in ACHIEVEMENTS) if (old[kv.Value.stat] >= kv.Value.goal) { meta.ach.Add(kv.Key); meta.gold += kv.Value.gold; }
                if (meta.ach.Count > 0) saveMeta();
            }
            if (mapsEarned(meta, best).Count > 0) saveMeta();   // a long-enough record also opens maps
        }

        void saveMeta() => Store.Set(META_KEY, JsJson.Stringify(meta));

        // Поручения дня: a new set each day (the plan is kept, so opening a map later in the day changes nothing)
        void ensureQuests()
        {
            if (meta.quests != null && meta.quests.day == dayKey()) return;
            meta.quests = questPlan(dayKey(), meta); saveMeta();
        }

        bool lookOpen(string id) => !double.IsNaN(HEROES[id].alt) && (heroRecs(meta)[id]?.wins ?? 0) > 0;
        bool lookOn(string id) => lookOpen(id) && meta.looks != null && meta.looks[id];
        bool challengesOpen() => meta.wins > 0 || best >= CHALLENGE_UNLOCK;

        // ---------- the run left open ----------
        void persistRun()
        {
            if (game == null || game.over || game.banked || !(mode == "play" || mode == "choice" || mode == "pause")) return;
            var sb = new System.Text.StringBuilder();
            sb.Append("{\"ach\":"); JsJson.Write(sb, achRun); sb.Append(",\"run\":").Append(saveRun(game)).Append('}');
            Store.Set(RUN_KEY, sb.ToString());
        }
        void dropSavedRun() => Store.Remove(RUN_KEY);

        sealed class SavedRun { public Game s; public List<string> ach; }
        SavedRun savedRun()
        {
            try
            {
                var text = Store.Get(RUN_KEY);
                if (text == null || !(JsJson.Parse(text) is JsonObj d)) return null;
                var s = loadRun(d["run"] as JsonObj);
                if (s == null) return null;
                var ach = new List<string>();
                if (d["ach"] is List<object> l) foreach (var x in l) if (x is string id && ACHIEVEMENTS.Has(id)) ach.Add(id);
                return new SavedRun { s = s, ach = ach };
            }
            catch (Exception e) { Debug.LogWarning("sr_run unreadable: " + e.Message); return null; }
        }

        // starting over keeps the gold the left-behind run had collected
        void abandonSavedRun()
        {
            var d = savedRun();
            if (d != null)
            {
                double g = JsMath.Round((d.s.gold - Or(d.s.goldBanked, 0)) * runGoldMul(d.s));   // a night after the win banked its first part already
                meta.gold += g; bankBeasts(d.s, meta); bankArms(d.s, meta);
                if (d.s.t >= 10 || d.s.endless) bankChronicle(d.s, meta, chronicleEntry(d.s, d.s.endless ? "night" : "quit", dayKey(), g));
                saveMeta();
            }
            dropSavedRun();
        }

        void continueRun()
        {
            var d = savedRun();
            if (d == null) { showMenu(); return; }
            sfx.unlock();
            game = d.s; achRun = d.ach; questRun = new List<Quest>();
            seenBeasts = new HashSet<string>();
            if (game.killsBy != null) foreach (var id in game.killsBy.Keys) seenBeasts.Add(id);
            foreach (var id in evolutionsKnown(null, game)) seenBeasts.Add("%" + id);
            var mNow = masteryOfRun(game, meta);   // ranks this run reached before the reload were announced already
            foreach (var kv in mNow) for (int r = 1; r <= masteryRank(kv.Value); r++) seenBeasts.Add("#" + kv.Key + r);
            input.reset();
            acc = 0; burstT = -1; fallT = -1; guardE = null;
            resetAim(); shownBuild = -1; slotSeen = null; streakShown = 0; hudTop = -1; hudBand = "";
            Show(streakEl, false); Show(banner, false); covers = new List<Box>(); pushRenderOpts();
            resetTips(); hideIntro();
            showHud(true);
            updateHud();
            sfx.music(fieldMusic(game));
            mode = "play";
            showPause();   // a moment to get ready before the swarm moves again
        }

        // ---------- banking ----------
        // achievements and errands reached so far: paid into the progress at once, so a run cut short keeps them
        void checkAch(bool popup)
        {
            ensureQuests();
            var fresh = checkAchievements(game, meta); var qf = checkQuests(game, meta);
            if (fresh.Count == 0 && qf.Count == 0) return;
            if (meta.aim != null && fresh.Contains(meta.aim.id)) { aimHit = meta.aim.id; meta.aim = null; }
            saveMeta(); achRun.AddRange(fresh); questRun.AddRange(qf);
            if (popup) { foreach (var id in fresh) achToast(id); foreach (var q in qf) questToast(q); }
        }

        // the run's end: gold, records, the bestiary, the armory, mastery and the chronicle (once; a night after the
        // win banks only what came after it)
        void bankRun()
        {
            bool night = game.endless, won = game.won && !night;
            if (game.t > best) { best = game.t; Store.Set(BEST_KEY, JsNum.ToString(best)); }
            if (game.banked) return;
            dropSavedRun();
            earned = JsMath.Round((game.gold - Or(game.goldBanked, 0)) * runGoldMul(game));
            game.goldBanked = game.gold;
            dailyRec = false; nightRec = false;
            if (game.daily != null)
            {   // best time of that day's challenge
                var D = meta.daily;
                if (D.bestDay != game.daily) { D.bestDay = game.daily; D.best = 0; }
                dailyRec = game.t > D.best; D.best = Math.Max(D.best, game.t);
            }
            meta.gold += earned; if (won) meta.wins = Or(meta.wins, 0) + 1;
            if (night) { nightRec = game.t > Or(meta.nightBest, 0); meta.nightBest = Math.Max(Or(meta.nightBest, 0), game.t); }
            newMaps = mapsEarned(meta, game.t);
            checkAch(false); bankAim(game, meta);
            bankBeasts(game, meta, !game.ended && (!game.won || game.endless)); game.killsBy = new JsMap<double>();   // a fall, as in the chronicle entry
            bankArms(game, meta);
            mastNew = bankMastery(game, meta);   // Мастерство оружия: new ranks, their gold paid in
            bool lookBefore = lookOpen(game.heroId);
            // Рекорды: what stood before this run (kept on the run, so a night after the win still measures against it)
            if (game.recBase == null)
            {
                game.recBase = new JsMap<double>();
                var top = runRecords(meta);
                foreach (var k in REC_KEYS) game.recBase[k] = Or(top[k]?.v ?? double.NaN, 0);
            }
            bankChronicle(game, meta, chronicleEntry(game, won ? "win" : night ? "night" : game.ended ? "quit" : "dead", dayKey(), earned));
            var fe = meta.runs.Find(x => x.id == game.chronId);
            recNew = new List<string>();
            foreach (var k in REC_KEYS) if (game.recBase[k] > 0 && Or(fe?.Rec(k) ?? double.NaN, 0) > game.recBase[k]) recNew.Add(k);   // the very first run sets them all quietly
            newLook = !lookBefore && lookOpen(game.heroId);   // the first win with this hero opens his second look
            game.banked = true; saveMeta();
        }

        // Вечная ночь: the won run goes on; what was banked stays banked, the rest is banked when the hero falls
        void stayForNight()
        {
            if (!enterEndless(game)) return;
            game.banked = false; achRun = new List<string>(); questRun = new List<Quest>(); newMaps = new List<string>();
            closePanel(); input.reset();
            showHud(true);
            burstT = -1; acc = 0;
            mode = "play";
            persistRun();
        }

        // ---------- Вызов дня ----------
        bool dailyOpen() => best >= CONFIG.daily.unlock || meta.daily.last != null;
        // the streak still counts if the last daily was today or yesterday
        double dailyStreak() => meta.daily.last == dayKey() || meta.daily.last == dayKey(-1) ? meta.daily.streak : 0;

        void startDaily()
        {
            string key = dayKey(); var d = dailySetup(key); var D = meta.daily; bool first = D.last != key;
            if (first)
            {   // the day's first try extends (or restarts) the streak and earns the bonus
                D.streak = D.last == dayKey(-1) ? D.streak + 1 : 1;
                D.bestStreak = Math.Max(Or(D.bestStreak, 0), D.streak);
                D.last = key; saveMeta();
            }
            startGame(new GameOpts { hero = d.hero, map = d.map, challenges = new List<string> { d.chal }, daily = key, dailyBonus = first }, d.seed);
        }
    }
}
