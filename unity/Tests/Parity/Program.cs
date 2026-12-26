using System;
using System.IO;
using Twilight.Core;

namespace Twilight.Parity
{
    static class Program
    {
        static int Main(string[] args)
        {
            if (args.Length >= 2 && args[0] == "math") return MathCheck(args[1]);
            if (args.Length >= 2 && args[0] == "data") return DataCheck(args[1]);
            if (args.Length >= 3 && args[0] == "canvas") return Pixels.CanvasCheck(args[1], args[2], args.Length >= 4 ? args[3] : null);
            if (args.Length >= 2 && args[0] == "run") return Run.Replay(args[1], args.Length >= 3 ? int.Parse(args[2]) : -1);
            if (args.Length >= 3 && args[0] == "meta") return MetaCheck.Check(args[1], args[2]);
            if (args.Length >= 2 && args[0] == "save") return SaveCheck.Check(args[1], args.Length >= 3 ? int.Parse(args[2]) : 1800, args.Length >= 4 ? int.Parse(args[3]) : 600);
            if (args.Length >= 1 && args[0] == "drawperf") return Perf.Draw(args.Length >= 2 ? int.Parse(args[1]) : 36000, args.Length >= 3 ? double.Parse(args[2]) : 1, args.Length >= 4 ? args[3] : "forest", args.Length >= 5 ? args[4] : null);
            if (args.Length >= 3 && args[0] == "drawcmp") return Perf.Compare(args[1], args[2]);
            if (args.Length >= 1 && args[0] == "soundperf") return SoundCheck.Perf(args.Length >= 2 ? double.Parse(args[1]) : 20);
            if (args.Length >= 2 && args[0] == "sound") return SoundCheck.Check(args[1], args.Length >= 3 ? args[2] : null);
            if (args.Length >= 2 && args[0] == "frames") return Frames.Check(args[1], args.Length >= 3 ? args[2] : null);
            if (args.Length >= 2 && args[0] == "appicon") return Icon.Write(args[1], args.Length >= 3 ? args[2] : "hero");
            Console.WriteLine("usage: math <file> | data <file> | run <trace.json> [dumpStep] | save <trace.json> [every] [playOn] | meta <trace.json> <metacheck.json> | canvas <scene.json> <ref.json> [out.png] | frames <frames.json> [outdir] | sound <sound.json> [outdir] | soundperf [seconds] | drawperf [steps] [seed] [map] [out] | drawcmp <outA> <outB> | appicon <outdir> [hero]");
            return 2;
        }

        // the C# tables against js/datadump.js's dump of config.js, plus the two hand-ported functions
        static int DataCheck(string file)
        {
            string want = File.ReadAllText(file);
            var rows = new System.Collections.Generic.List<System.Collections.Generic.KeyValuePair<string, object>>();
            var sb = new System.Text.StringBuilder("{");
            var fields = typeof(Config).GetFields(System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Static);
            System.Array.Sort(fields, (a, b) => string.CompareOrdinal(a.Name, b.Name));
            bool firstField = true;
            foreach (var f in fields)
            {
                if (!firstField) sb.Append(',');
                firstField = false;
                Dump.Str(sb, f.Name); sb.Append(':'); Dump.Write(sb, f.GetValue(null));
            }
            sb.Append('}');
            string got = sb.ToString();
            int bad = 0;
            if (got != want)
            {
                int i = 0; while (i < got.Length && i < want.Length && got[i] == want[i]) i++;
                int a = Math.Max(0, i - 120);
                Console.WriteLine($"tables differ at {i} of {want.Length}:\n C#: …{got.Substring(a, Math.Min(240, got.Length - a))}\n JS: …{want.Substring(a, Math.Min(240, want.Length - a))}");
                bad++;
            }
            else Console.WriteLine($"tables ok ({want.Length} chars of JSON)");
            // xpForLevel and shrineCost at every level the game can reach
            var xp = new System.Text.StringBuilder();
            for (int l = 1; l <= 400; l++) xp.Append(JsNum.ToString(Config.CONFIG.xpForLevel(l))).Append(',');
            foreach (var id in Config.SHRINE.Keys) for (int l = 1; l <= 12; l++) xp.Append(JsNum.ToString(Config.shrineCost(id, l))).Append(',');
            string fnFile = Path.ChangeExtension(file, ".fn");
            if (File.Exists(fnFile))
            {
                if (xp.ToString() != File.ReadAllText(fnFile)) { Console.WriteLine("xpForLevel / shrineCost differ"); bad++; }
                else Console.WriteLine("xpForLevel / shrineCost ok");
            }
            return bad == 0 ? 0 : 1;
        }

        static int MathCheck(string file)
        {
            var b = File.ReadAllBytes(file);
            const int K = 14; int n = b.Length / (8 * K);
            string[] names = { "sin", "cos", "atan2", "exp", "pow", "asin", "hypot(a,b)", "hypot(b,d)", "round", "imul" };
            var bad = new int[names.Length]; var first = new string[names.Length];
            double D(int i, int k) => BitConverter.ToDouble(b, (i * K + k) * 8);
            for (int i = 0; i < n; i++)
            {
                double a = D(i, 0), bb = D(i, 1), c = D(i, 2), d = D(i, 3);
                double[] mine = { JsMath.Sin(a), JsMath.Cos(a), JsMath.Atan2(a, bb), JsMath.Exp(-c), JsMath.Pow(c, d * 3), JsMath.Asin(d),
                    JsMath.Hypot(a, bb), JsMath.Hypot(bb, d), JsMath.Round(a * 7.3), JsMath.Imul(a * 1e4, bb * 1e4) };
                for (int k = 0; k < mine.Length; k++)
                {
                    double want = D(i, 4 + k);
                    bool same = BitConverter.DoubleToInt64Bits(mine[k]) == BitConverter.DoubleToInt64Bits(want) || (double.IsNaN(mine[k]) && double.IsNaN(want));
                    if (!same) { if (bad[k]++ == 0) first[k] = $"a={a:R} b={bb:R} c={c:R} d={d:R}: {mine[k]:R} vs {want:R}"; }
                }
            }
            int total = 0;
            for (int k = 0; k < names.Length; k++) { total += bad[k]; Console.WriteLine($"{names[k],-11} {(bad[k] == 0 ? "ok" : bad[k] + " differ, first " + first[k])}"); }
            Console.WriteLine($"{n} records, {total} differences");
            return total == 0 ? 0 : 1;
        }
    }
}
