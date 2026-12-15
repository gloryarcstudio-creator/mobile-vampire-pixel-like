// Functions of core.js not ported yet: each throws, so a replay that reaches one says which.
using System;
using System.Collections.Generic;

#pragma warning disable IDE1006
namespace Twilight.Core
{
    // the stick (or keys) this step: a vector of length ≤ 1, and a dash asked for
    public sealed class Input { public double x, y; public bool dash; }

    public static partial class Sim
    {
        static Exception Todo(string f) => new NotImplementedException("core.js " + f + " is not ported yet");
        public static void stepGame(Game s, double dt, Input input) => throw Todo("stepGame");
        public static void applyUpgrade(Game s, Choice c) => throw Todo("applyUpgrade");
        public static List<Choice> getUpgradeChoices(Game s, double n = 3, List<string> avoid = null, bool strict = false) => throw Todo("getUpgradeChoices");
        public static List<Choice> getEvolutions(Game s) => throw Todo("getEvolutions");
        public static void takeOmen(Game s, int i) => throw Todo("takeOmen");
        public static void closeShop(Game s) => throw Todo("closeShop");
        public static void enterEndless(Game s) => throw Todo("enterEndless");
    }
}
