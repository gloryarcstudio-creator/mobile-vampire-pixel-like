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

namespace Twilight.Core
{
    // an object JavaScript keeps as an array of mixed values ([t, 'boss', 'ogre']): its items as JavaScript has them
    public interface IJsArray { object[] JsItems(); }

    // Ход забега: a turning point [time, kind, id?]
    public sealed class Mark : IJsArray
    {
        public double t; public string k, id;
        public object[] JsItems() => id != null ? new object[] { t, k, id } : new object[] { t, k };
    }
}

namespace Twilight.Core
{
    // Тень-спутница: a point of the hero's path [t, x, y, facing left, moving]
    public sealed class UmbraPt : IJsArray
    {
        public double t, x, y; public bool flip, moving;
        public object[] JsItems() => new object[] { t, x, y, flip, moving };
    }
}

namespace Twilight.Core
{
    // what draws walkers off their way (enemySystem's lures): an armed rune or a risen idol, the watch fire, the mirage
    // what has a place on the field: the hero, a foe, a shot (core.js hands any of them to the same helpers)
    public abstract class Body
    {
        public double x = double.NaN, y = double.NaN, r = double.NaN;
    }

    public abstract class LureSpot : Body
    {
        public double lureR = double.NaN, pull = double.NaN, lured = double.NaN;
    }
}
