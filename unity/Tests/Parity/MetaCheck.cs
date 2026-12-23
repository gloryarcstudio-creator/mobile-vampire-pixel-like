// The C# half of js/metacheck.js: the same run banked into the same progress with Sim.Meta's functions, the results
// written as canonical JSON and compared with the JavaScript text.
using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;
using Twilight.Core;

namespace Twilight.Parity
{
    static class MetaCheck
    {
        public static int Check(string traceFile, string refFile)
        {
            var doc = JsonDocument.Parse(File.ReadAllText(traceFile)).RootElement;
            string meta0 = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "js", "meta0.json"));
            var meta = JsJson.To<Meta>(JsJson.Parse(meta0));
            meta.quests = Sim.questPlan("2026-12-15", meta);
            var s = Run.Start(doc);
            var inputs = doc.GetProperty("inputs");
            var banks = new List<object>();
            void Bank(string result)
            {
                var r = new JsMap<object>();
                r["stats"] = Sim.runStats(s, meta);
                var aims = new List<object>();   // Цель забега
                foreach (var id in Config.ACHIEVEMENTS.Keys) { var a = Sim.aimState(s, meta, id); aims.Add(new List<object> { id, a.v, a.goal, a.need, a.lost, a.live }); }
                r["aims"] = aims; r["near"] = Sim.aimNear(s, meta);
                r["ach"] = Sim.checkAchievements(s, meta);
                r["quests"] = Sim.checkQuests(s, meta);
                r["mastNow"] = Sim.masteryOfRun(s, meta);
                r["mast"] = Sim.bankMastery(s, meta);
                Sim.bankArms(s, meta);
                Sim.bankBeasts(s, meta, result == "fall");
                var e = Sim.chronicleEntry(s, result, "2026-12-15", JsMath.Round(s.gold * 1.5));
                r["entry"] = JsJson.To<ChronEntry>(JsJson.Parse(JsJson.Stringify(e)));
                Sim.bankChronicle(s, meta, e);
                Sim.bankAim(s, meta);
                r["maps"] = Sim.mapsEarned(meta, s.t);
                r["heroesWon"] = Sim.heroesWon(meta, s); r["evos"] = Sim.evolutionsKnown(meta, s); r["beasts"] = Sim.beastsKnown(meta, s); r["witnessed"] = Sim.witnessed(meta);
                r["recs"] = Sim.runRecords(meta); r["heroRecs"] = Sim.heroRecs(meta);
                r["meta"] = JsJson.To<Meta>(JsJson.Parse(JsJson.Stringify(meta)));
                banks.Add(r);
            }
            int steps = inputs.GetArrayLength(), half = steps / 2;
            for (int k = 1; k <= steps && !s.over; k++)
            {
                var inp = inputs[k - 1];
                Sim.stepGame(s, 1.0 / 60, new Input { x = inp[0].GetDouble(), y = inp[1].GetDouble() });
                Driver.Settle(s);
                if (s.won && !s.endless) Sim.enterEndless(s);
                s.events.Clear();
                if (k == half) Bank("quit");
            }
            Bank(s.won ? "night" : "fall");
            var out_ = new JsMap<object>();
            out_["banks"] = banks;
            out_["armsOfRun"] = Sim.armsOfRun(s);
            var plans = new List<object>();
            for (int d = 1; d <= 30; d++) plans.Add(Sim.questPlan("2026-11-" + d.ToString("00"), meta));
            out_["plans"] = plans;
            var bm = new List<object>(); foreach (var id in Config.ENEMIES.Keys) bm.Add(Sim.beastMaps(id));
            out_["beastMaps"] = bm;
            var ranks = new List<object>(); foreach (var n in new double[] { 0, 999, 1000, 4999, 5000, 19999, 20000, 1e6 }) ranks.Add(Sim.masteryRank(n));
            out_["ranks"] = ranks;
            var hs = new List<object>(); foreach (var h in new[] { "", "a", "quests:2026-12-15", "Сумеречный рубеж" }) hs.Add((double)Sim.strHash(h));
            out_["hashes"] = hs;
            var buys = new List<object>();
            meta.gold = 5000;
            foreach (var id in Config.SHRINE.Keys) { buys.Add(Sim.shrineCanBuy(meta, id)); buys.Add(Sim.shrineBuy(meta, id)); buys.Add(Sim.shrineBuy(meta, id)); }
            foreach (var id in Config.MAPS.Keys) { buys.Add(Sim.mapUnlocked(meta, id)); buys.Add(Sim.mapBuy(meta, id)); }
            foreach (var id in Config.HEROES.Keys) { buys.Add(Sim.heroUnlocked(meta, id)); buys.Add(Sim.heroBuy(meta, id)); }
            out_["buys"] = buys;
            out_["metaEnd"] = meta;
            string got = StateDump.Canon(out_), want = File.ReadAllText(refFile);
            if (got == want) { Console.WriteLine($"meta ok ({want.Length} chars; t {JsNum.ToString(s.t)}, gold left {JsNum.ToString(meta.gold)})"); return 0; }
            int i = 0; while (i < got.Length && i < want.Length && got[i] == want[i]) i++;
            int a = Math.Max(0, i - 160);
            Console.WriteLine($"meta differs at {i} of {want.Length}:\n C#: …{got.Substring(a, Math.Min(320, got.Length - a))}\n JS: …{want.Substring(a, Math.Min(320, want.Length - a))}");
            File.WriteAllText(Path.ChangeExtension(refFile, null) + ".cs.json", got);
            return 1;
        }
    }
}
