// Js: the few JavaScript rules the ported simulation leans on that C# spells differently.
//
// A number the JavaScript code never set is `undefined` there; here it is double.NaN, which behaves the same in
// arithmetic (NaN) and in every comparison (false). What differs is truthiness and `??`, so those go through here:
//   if (e.slowT)          → if (T(e.slowT))
//   e.hitN || 0           → Or(e.hitN, 0)
//   d.weight ?? 1         → Nz(d.weight, 1)
// A field the JavaScript code sets to null where it otherwise holds a number is NaN as well.
using System;
using System.Collections.Generic;

namespace Twilight.Core
{
    public static class Js
    {
        // truthiness
        public static bool T(double x) => x != 0 && !double.IsNaN(x);
        public static bool T(string x) => !string.IsNullOrEmpty(x);
        public static bool T(bool x) => x;
        public static bool T(object x) => x != null;

        // a || b
        public static double Or(double a, double b) => T(a) ? a : b;
        public static string Or(string a, string b) => T(a) ? a : b;
        // a ?? b, for a number that may be undefined (NaN)
        public static double Nz(double a, double b) => double.IsNaN(a) ? b : a;
        // +bool
        public static double Num(bool b) => b ? 1 : 0;

        // arr[i] for numbers: undefined (NaN) past the end, as in JavaScript
        public static double At(double[] a, double i) => i >= 0 && i < a.Length ? a[(int)i] : double.NaN;
        public static double At(List<double> a, double i) => i >= 0 && i < a.Count ? a[(int)i] : double.NaN;

        // list.splice(i, 1)[0]
        // list[0] of a list that may be empty: undefined (null) then
        public static T First<T>(List<T> list) where T : class => list.Count > 0 ? list[0] : null;
        public static T TakeAt<T>(List<T> list, double i) { var x = list[(int)i]; list.RemoveAt((int)i); return x; }

        // a === b for numbers where null and undefined are NaN here (NaN itself never turns up in those fields)
        public static bool Eq(double a, double b) => a == b || double.IsNaN(a) && double.IsNaN(b);

        // `x === undefined` for a number
        public static bool Undef(double x) => double.IsNaN(x);

        // arr.includes(x) for numbers (NaN never equals NaN here, as with ===; includes would find it, but the game
        // never looks for NaN)
        public static bool Has(List<double> list, double x) { for (int i = 0; i < list.Count; i++) if (list[i] == x) return true; return false; }
        public static bool Has(List<string> list, string x) { for (int i = 0; i < list.Count; i++) if (list[i] == x) return true; return false; }
        public static bool Has(string[] arr, string x) { if (arr == null) return false; for (int i = 0; i < arr.Length; i++) if (arr[i] == x) return true; return false; }

        // a stable sort, as Array.prototype.sort is (List.Sort is not)
        public static void StableSort<T>(List<T> list, Comparison<T> cmp)
        {
            var idx = new List<KeyValuePair<int, T>>(list.Count);
            for (int i = 0; i < list.Count; i++) idx.Add(new KeyValuePair<int, T>(i, list[i]));
            idx.Sort((a, b) => { int c = cmp(a.Value, b.Value); return c != 0 ? c : a.Key.CompareTo(b.Key); });
            for (int i = 0; i < list.Count; i++) list[i] = idx[i].Value;
        }

        // the comparator result JavaScript takes from a number: its sign, NaN as 0
        public static int Cmp(double d) => d > 0 ? 1 : d < 0 ? -1 : 0;
    }
}

namespace Twilight.Core
{
    // the JavaScript name of a field the C# port had to split (one name held a number in one place and a flag in another)
    [AttributeUsage(AttributeTargets.Field)]
    public sealed class JsNameAttribute : Attribute
    {
        public readonly string Name;
        public JsNameAttribute(string name) { Name = name; }
    }

    // Number.prototype methods the renderer calls on doubles
    public static class JsNumberExt
    {
        // x.toFixed(d): d decimals, rounded half away from zero (the exact binary value, as JavaScript does)
        public static string toFixed(this double v, double digits)
        {
            int d = (int)digits;
            if (double.IsNaN(v)) return "NaN";
            decimal m;
            try { m = Math.Round((decimal)v, d, MidpointRounding.AwayFromZero); }
            catch (OverflowException) { return JsNum.ToString(v); }
            var s = m.ToString("F" + d, System.Globalization.CultureInfo.InvariantCulture);
            if (s.StartsWith("-") && m == 0) s = s.Substring(1);   // (-0.0001).toFixed(2) is "-0.00" in JS, but nothing here reads the sign
            return s;
        }
    }
}
