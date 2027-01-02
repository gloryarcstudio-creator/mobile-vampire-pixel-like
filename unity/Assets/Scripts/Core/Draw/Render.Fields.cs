// What render.js writes onto the simulation's objects for itself: internal, so the state dumps of the parity checks
// (public fields only) never see them.
using System.Collections.Generic;

#pragma warning disable IDE1006
namespace Twilight.Core
{
    public sealed partial class Fx
    {
        internal bool seen;                        // a death the renderer has already broken into chunks
        internal List<List<double[]>> lines;       // a hammer blow's cracks, made the first time they are drawn
    }

    public sealed partial class Jolt
    {
        internal double hx = double.NaN, hy = double.NaN;   // where a flying spark is on screen, for the thread behind it
    }

    public sealed partial class EnemyDef
    {
        // render.js `{ ...ENEMIES[type], sprite }`: the same foe drawn with another sprite (Рудоед grows into bigger ones)
        internal EnemyDef WithSprite(string sprite) { var c = (EnemyDef)MemberwiseClone(); c.sprite = sprite; return c; }
    }

    public static partial class Render
    {
        // a find off screen that may get an arrow at the edge (drawEdges): the pickup, the arrow's colour, its rank
        sealed class FindMark { public Pickup p; public string col; public double d; }

        static readonly Dictionary<string, EnemyDef> spreadCache = new Dictionary<string, EnemyDef>();
        static EnemyDef spreadSprite(string type, string sprite)
        {
            var key = type + "|" + sprite;
            if (!spreadCache.TryGetValue(key, out var d)) spreadCache[key] = d = Config.ENEMIES[type].WithSprite(sprite);
            return d;
        }

        // render.js l[i ? 'lineTo' : 'moveTo'](x, y)
        static void lineOrMove(bool line, double x, double y) { if (line) l.lineTo(x, y); else l.moveTo(x, y); }

        // Вечная ночь: this map's night colour ("r,g,b") moved `red` of the way to CRIMSON, as render.js does it
        static string crimsonNight(string night, double red)
        {
            var p = night.Split(',');
            for (int i = 0; i < p.Length; i++)
            {
                var v = double.Parse(p[i].Trim(), System.Globalization.CultureInfo.InvariantCulture);
                p[i] = JsNum.ToString(JsMath.Round(v + ((i < CRIMSON.Length ? CRIMSON[i] : double.NaN) - v) * red));
            }
            return string.Join(",", p);
        }
    }
}
