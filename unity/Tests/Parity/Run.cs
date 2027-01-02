// Replays a scenario written by js/trace.js in the C# simulation and compares the canonical state after every step
// with the hashes the JavaScript run left. On the first difference it stops and, with a dump step, writes the C# state
// at that step beside the trace (…cs.stateK.json) to diff with the JavaScript one (js/trace.js --dump K).
using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;
using Twilight.Core;

namespace Twilight.Parity
{
    static class Run
    {
        public static int Replay(string file, int dumpAt)
        {
            var doc = JsonDocument.Parse(File.ReadAllText(file)).RootElement;
            var s = Start(doc);
            var hashes = doc.GetProperty("hashes");
            var inputs = doc.GetProperty("inputs");
            string Dump(int k)
            {
                string text = StateDump.Canon(s);
                if (k == dumpAt) File.WriteAllText(Path.ChangeExtension(file, null) + $".cs.state{k}.json", text);
                return StateDump.Hash(text);
            }
            return Steps(s, inputs, hashes, Dump);
        }

        // the run a trace starts from
        public static Game Start(JsonElement doc)
        {
            var sc = doc.GetProperty("scenario");
            var chal = new List<string>();
            foreach (var c in sc.GetProperty("challenges").EnumerateArray()) chal.Add(c.GetString());
            var s = Sim.createGame(sc.GetProperty("seed").GetDouble(), new GameOpts
            {
                map = sc.GetProperty("map").GetString(), hero = sc.GetProperty("hero").GetString(), challenges = chal, god = sc.GetProperty("god").GetBoolean(),
            });
            var view = sc.GetProperty("view");
            s.view = new View { w = view[0].GetDouble(), h = view[1].GetDouble() };
            foreach (var g in sc.GetProperty("give").EnumerateArray()) Driver.Give(s, g.GetString());
            return s;
        }

        static int Steps(Game s, JsonElement inputs, JsonElement hashes, Func<int, string> Dump)
        {
            int steps = inputs.GetArrayLength();
            for (int k = 0; k <= steps; k++)
            {
                if (k > 0)
                {
                    var inp = inputs[k - 1];
                    Sim.stepGame(s, 1.0 / 60, Driver.In(inp));
                    Driver.Settle(s);
                    if (s.won && !s.endless) Sim.enterEndless(s);
                }
                string want = hashes[k].GetString(), got = Dump(k);
                s.events.Clear();
                if (want != got)
                {
                    Console.WriteLine($"step {k} (t {JsNum.ToString(s.t)}): the state differs from JavaScript's. Diff: node js/trace.js T.json … --dump {k}, Parity run T.json {k}");
                    return 1;
                }
                if (k > 0 && k % 3600 == 0) Console.WriteLine($"  {k / 60} s ok");
            }
            Console.WriteLine($"{steps} steps, every state the same as JavaScript's (t {JsNum.ToString(s.t)}, foes {s.enemies.Count}, kills {JsNum.ToString(s.kills)})");
            return 0;
        }
    }

    // what js/sim.js's driver does between steps, in C#
    static class Driver
    {
        // a step's recorded input: the stick, and a third number where he dashed
        public static Input In(JsonElement inp) => new Input { x = inp[0].GetDouble(), y = inp[1].GetDouble(), dash = inp.GetArrayLength() > 2 };
        public static void Give(Game s, string g)
        {
            var parts = g.Split(':');
            if (parts[0] == "find") { var P = Config.CONFIG.props; P.drops = new[] { new CfgPropsDrop { _0 = parts[1], _1 = 1 } }; P.first = 5; P.every = 8; P.max = 5; return; }   // --give find:seine: every lantern holds this find, and there are many
            if (parts[0] == "soon") { Config.ENEMIES[parts[1]].from = 5; Config.ENEMIES[parts[1]].weight *= 4; return; }   // --give soon:castle: this foe from the start, and often
            if (parts[0] == "tough") { Config.CONFIG.elite.hpMul = double.Parse(parts[1], System.Globalization.CultureInfo.InvariantCulture); return; }   // --give tough:30: elites with 30 times the health
            if (parts[0] == "often") { Config.CONFIG.elite.every = double.Parse(parts[1], System.Globalization.CultureInfo.InvariantCulture); s.nextElite = Config.CONFIG.elite.every; return; }   // --give often:15: an elite every 15 s
            if (parts[0] == "trait") { foreach (var k in new List<string>(Config.CONFIG.elite.traits.Keys)) if (k != parts[1] && k != "ward") Config.CONFIG.elite.traits.Remove(k); return; }   // --give trait:rewind: elites get only this gift (or the ward, where it can't)
            if (parts[0] == "omen") { s.omenOffer = new List<string> { parts[1] }; Sim.takeOmen(s, 0); s.events.Clear(); return; }   // --give omen:strew: an omen kept from the start
            string id = parts[0]; double lv = parts.Length > 1 ? double.Parse(parts[1]) : double.NaN;
            bool weapon = Config.WEAPONS[id] != null;
            double top = Js.Or(lv, 1);
            for (double l = weapon ? 1 : top; l <= top; l++) Sim.applyUpgrade(s, new Choice { kind = weapon ? "weapon" : "passive", id = id, level = l });
        }

        public static void Settle(Game s)
        {
            if (s.shop != null) Sim.closeShop(s);
            while (Js.T(s.pendingLevels) || Js.T(s.pendingChests))
            {
                if (Js.T(s.pendingLevels))
                {
                    double n = s.stats.luck > 0 && s.rng() < s.stats.luck ? 4 : 3;
                    Sim.applyUpgrade(s, Sim.getUpgradeChoices(s, n)[0]); s.pendingLevels--; s.kitTurn = false;
                }
                else
                {
                    var ev = Sim.getEvolutions(s);
                    Sim.applyUpgrade(s, ev.Count > 0 ? ev[0] : Sim.getUpgradeChoices(s, 3)[0]);
                    s.pendingChests--;
                }
            }
            if (s.omenOffer != null) Sim.takeOmen(s, 0);
        }
    }
}
