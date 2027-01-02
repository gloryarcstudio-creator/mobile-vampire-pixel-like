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
        internal static Exception Todo(string f) => new NotImplementedException("core.js " + f + " is not ported yet");
    }
}
