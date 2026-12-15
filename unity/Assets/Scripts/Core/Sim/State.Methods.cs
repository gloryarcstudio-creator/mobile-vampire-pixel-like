// Methods on the state classes (State.cs holds only their fields).
using System.Collections.Generic;

#pragma warning disable IDE1006
namespace Twilight.Core
{
    public sealed partial class Foe
    {
        // { ...e }: a shallow copy, as the spread makes one
        public Foe Clone() => (Foe)MemberwiseClone();
    }
}

namespace Twilight.Core
{
    // a card on the level-up (or chest) choice: a weapon or item at a level, a boon, or the heal when nothing is left
    public sealed class Choice
    {
        public string kind, id;
        public double level = double.NaN, weight = double.NaN;
    }

    // Сухая гроза: one cell of the burning ground, keyed "i,j" in s.thunder.cells
    public sealed class ThunderCell
    {
        public double i = double.NaN, j = double.NaN, at = double.NaN, b = double.NaN, sp = double.NaN;
    }
}

namespace Twilight.Core
{
    // the merchant's stall while it is open: the wares he lays out and the ones sold
    public sealed class Shop { public List<string> wares, sold; }
    // Алтарь обета: the vow sworn at the altar
    public sealed class Vow { public double t = double.NaN, time = double.NaN, need = double.NaN, got = double.NaN, k0 = double.NaN; }
}
