// JsNum: a double written as JavaScript's String(n) writes it ("0.1", "1e-7", "123456789012345680000", "1e+21").
// .NET's shortest round-trip format finds the same digits; only where the point goes and when to switch to an
// exponent differ, and those rules are below (ECMA-262, Number::toString).
using System.Globalization;
using System.Text;

namespace Twilight.Core
{
    public static class JsNum
    {
        // a JavaScript array in a string ("rgba(" + [255, 205, 100] + ")"): its items joined with commas
        public static string Join(System.Collections.Generic.IEnumerable<double> a)
        {
            var sb = new StringBuilder(); bool first = true;
            foreach (var x in a) { if (!first) sb.Append(','); sb.Append(ToString(x)); first = false; }
            return sb.ToString();
        }
        public static string Join(System.Collections.Generic.IEnumerable<string> a) => string.Join(",", a);
        // true / false as JavaScript writes them
        public static string ToString(bool b) => b ? "true" : "false";

        public static string ToString(double x)
        {
            if (double.IsNaN(x)) return "NaN";
            if (x == 0) return "0";   // -0 too
            if (double.IsPositiveInfinity(x)) return "Infinity";
            if (double.IsNegativeInfinity(x)) return "-Infinity";
            string r = x.ToString("R", CultureInfo.InvariantCulture);
            bool neg = r[0] == '-';
            if (neg) r = r.Substring(1);
            // split into the digits and the exponent: value = 0.d1d2… × 10^n
            int e = 0, ei = r.IndexOfAny(new[] { 'E', 'e' });
            if (ei >= 0) { e = int.Parse(r.Substring(ei + 1), CultureInfo.InvariantCulture); r = r.Substring(0, ei); }
            int dot = r.IndexOf('.');
            string digits = dot >= 0 ? r.Remove(dot, 1) : r;
            int n = (dot >= 0 ? dot : r.Length) + e;
            int lead = 0;
            while (lead < digits.Length - 1 && digits[lead] == '0') { lead++; n--; }
            digits = digits.Substring(lead).TrimEnd('0');
            if (digits.Length == 0) return "0";
            int k = digits.Length;
            var sb = new StringBuilder();
            if (neg) sb.Append('-');
            if (k <= n && n <= 21) { sb.Append(digits); sb.Append('0', n - k); }
            else if (0 < n && n <= 21) { sb.Append(digits, 0, n); sb.Append('.'); sb.Append(digits, n, k - n); }
            else if (-6 < n && n <= 0) { sb.Append("0."); sb.Append('0', -n); sb.Append(digits); }
            else
            {
                sb.Append(digits[0]);
                if (k > 1) { sb.Append('.'); sb.Append(digits, 1, k - 1); }
                sb.Append('e'); sb.Append(n - 1 >= 0 ? '+' : '-'); sb.Append(System.Math.Abs(n - 1).ToString(CultureInfo.InvariantCulture));
            }
            return sb.ToString();
        }
    }
}
