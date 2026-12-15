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
            Console.WriteLine("usage: math <file>");
            return 2;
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
