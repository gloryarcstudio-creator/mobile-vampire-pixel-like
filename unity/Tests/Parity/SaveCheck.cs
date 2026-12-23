// Checks saveRun / loadRun on a trace from js/trace.js: the run goes on as the trace says (so saving must not change
// it: every state still matches JavaScript's), and every N steps it is saved and loaded back. The loaded run must
// equal the saved one in every field but those loadRun resets on purpose, a second save and load must change nothing,
// and the loaded run must play on (with its fresh random numbers) for a while without an error.
using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;
using Twilight.Core;

namespace Twilight.Parity
{
    static class SaveCheck
    {
        // what loadRun sets anew, so the loaded run may differ there from the saved one
        static readonly HashSet<string> Reset = new HashSet<string> { "weapons", "jolts", "hero", "murkCue", "killsSeen", "buildVersion", "wisps", "joltHop", "pureHit", "fx", "projectiles", "events" };

        public static int Check(string file, int every, int playOn)
        {
            var doc = JsonDocument.Parse(File.ReadAllText(file)).RootElement;
            var s = Run.Start(doc);
            var hashes = doc.GetProperty("hashes");
            var inputs = doc.GetProperty("inputs");
            int steps = inputs.GetArrayLength(), saves = 0, bad = 0;
            long bytes = 0;
            for (int k = 1; k <= steps && !s.over; k++)
            {
                var inp = inputs[k - 1];
                Sim.stepGame(s, 1.0 / 60, Driver.In(inp));
                Driver.Settle(s);
                if (s.won && !s.endless) Sim.enterEndless(s);
                if (k % every == 0 && !s.over)
                {
                    saves++;
                    string text = Sim.saveRun(s);
                    bytes = Math.Max(bytes, text.Length);
                    var l1 = Sim.loadRun(text);
                    if (l1 == null) { Console.WriteLine($"step {k}: loadRun gave nothing back"); return 1; }
                    // loadRun lets go of a gem eater's chosen gem (a copy after the load): compare without them
                    var held = new List<KeyValuePair<Foe, Gem>>();
                    foreach (var e in s.enemies) if (e.gem != null) { held.Add(new KeyValuePair<Foe, Gem>(e, e.gem)); e.gem = null; }
                    // two arrows in the air share the config's `stick` (and two hexes its `numb`); loaded, each has its own copy: compare with copies here too
                    var sticks = new List<KeyValuePair<Hazard, EnemyDefRangedStick>>();
                    foreach (var z in s.hazards) if (z.stick != null) { sticks.Add(new KeyValuePair<Hazard, EnemyDefRangedStick>(z, z.stick)); z.stick = new EnemyDefRangedStick { mul = z.stick.mul, kb = z.stick.kb }; }
                    var numbs = new List<KeyValuePair<Hazard, EnemyDefNumb>>();
                    foreach (var z in s.hazards) if (z.numb != null) { numbs.Add(new KeyValuePair<Hazard, EnemyDefNumb>(z, z.numb)); z.numb = new EnemyDefNumb { t = z.numb.t, rate = z.numb.rate }; }
                    // a lantern broken in this very step still lies in the list until the next one; loadRun leaves it out
                    var props = s.props; if (props.Exists(p => p.dead)) s.props = props.FindAll(p => !p.dead);
                    string before = StateDump.Canon(s);
                    s.props = props;
                    foreach (var kv in held) kv.Key.gem = kv.Value;
                    foreach (var kv in sticks) kv.Key.stick = kv.Value;
                    foreach (var kv in numbs) kv.Key.numb = kv.Value;
                    var diff = TopDiff(before, StateDump.Canon(l1));
                    diff.RemoveAll(Reset.Contains);
                    if (diff.Count > 0)
                    {
                        Console.WriteLine($"step {k}: the loaded run differs in {string.Join(", ", diff)}"); bad++;
                        string stem = Path.ChangeExtension(file, null);
                        File.WriteAllText(stem + $".save{k}.json", StateDump.Canon(s)); File.WriteAllText(stem + $".load{k}.json", StateDump.Canon(l1));
                    }
                    string text2 = Sim.saveRun(l1);
                    var l2 = Sim.loadRun(text2);
                    l2.buildVersion = l1.buildVersion;
                    if (Sim.saveRun(l2) != text2) { Console.WriteLine($"step {k}: a second save and load changed the run"); bad++; }
                    // the loaded run plays on
                    try
                    {
                        for (int j = 0; j < playOn && k + j < steps && !l1.over; j++)
                        {
                            var ip = inputs[k + j];
                            Sim.stepGame(l1, 1.0 / 60, Driver.In(ip));
                            Driver.Settle(l1);
                            if (l1.won && !l1.endless) Sim.enterEndless(l1);
                            l1.events.Clear();
                        }
                    }
                    catch (Exception e) { Console.WriteLine($"step {k}: the loaded run failed playing on: {e}"); return 1; }
                    if (bad > 3) return 1;
                }
                if (StateDump.Hash(StateDump.Canon(s)) != hashes[k].GetString())
                {
                    Console.WriteLine($"step {k}: saving changed the run (its state no longer matches JavaScript's)");
                    return 1;
                }
                s.events.Clear();
            }
            Console.WriteLine($"{saves} saves and loads ({bytes / 1024} KB at most), {(bad == 0 ? "all equal" : bad + " differ")}; the run itself still matches JavaScript's");
            return bad == 0 ? 0 : 1;
        }

        // the top-level keys whose canonical JSON differs
        static List<string> TopDiff(string a, string b)
        {
            var out_ = new List<string>();
            var ja = JsonDocument.Parse(a).RootElement; var jb = JsonDocument.Parse(b).RootElement;
            var keys = new SortedSet<string>(StringComparer.Ordinal);
            foreach (var p in ja.EnumerateObject()) keys.Add(p.Name);
            foreach (var p in jb.EnumerateObject()) keys.Add(p.Name);
            foreach (var key in keys)
            {
                string va = ja.TryGetProperty(key, out var x) ? x.GetRawText() : "", vb = jb.TryGetProperty(key, out var y) ? y.GetRawText() : "";
                if (va != vb) out_.Add(key);
            }
            return out_;
        }
    }
}
