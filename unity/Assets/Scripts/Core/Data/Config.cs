// The two functions of src/config.js, by hand; the tables themselves are generated (ConfigData.g.cs).
namespace Twilight.Core
{
    public sealed partial class Cfg
    {
        // experience needed to reach the next level from `lvl`
        public double xpForLevel(double lvl) => JsMath.Round(4 + (lvl - 1) * 3 + JsMath.Pow(lvl - 1, 1.45));
    }

    public static partial class Config
    {
        // the price of the shrine upgrade `id` at `level` (1-based)
        public static double shrineCost(string id, double level) => JsMath.Round(SHRINE[id].@base * JsMath.Pow(level, 1.6));
    }
}
