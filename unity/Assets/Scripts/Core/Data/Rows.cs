// Table rows that JavaScript keeps as small mixed arrays (['grass', 2]): `const [name, n] = row` and
// `for (const [name, n] of rows)` work on them as they do there.
#pragma warning disable IDE1006
namespace Twilight.Core
{
    public sealed partial class CfgPropsDrop { public void Deconstruct(out string a, out double b) { a = _0; b = _1; } }
    public sealed partial class EnemyDefWatchCall { public void Deconstruct(out string a, out double b) { a = _0; b = _1; } }
    public sealed partial class EnemyDefEatStage { public void Deconstruct(out double a, out string b, out double c) { a = _0; b = _1; c = _2; } }
    public sealed partial class MapDefLookBlade { public void Deconstruct(out string a, out double b) { a = _0; b = _1; } }
    public sealed partial class MapDefLookDecor { public void Deconstruct(out string a, out double b) { a = _0; b = _1; } }
    public sealed partial class QuestDefGoal { public void Deconstruct(out double a, out double b, out string c) { a = _0; b = _1; c = _2; } }
}
