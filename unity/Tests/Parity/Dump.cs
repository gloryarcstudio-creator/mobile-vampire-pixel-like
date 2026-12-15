// Canonical JSON of C# objects, matching js/datadump.js and (later) the state dumps: keys sorted (a JsMap keeps its order), NaN, null and
// false left out, numbers as JavaScript writes them, row classes (fields _0, _1, …) as arrays.
using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using System.Text;
using Twilight.Core;

namespace Twilight.Parity
{
    static class Dump
    {
        public static string Canon(object v) { var sb = new StringBuilder(); Write(sb, v); return sb.ToString(); }

        // false for values the dump leaves out
        static bool Present(object v) => v != null && !(v is double d && double.IsNaN(d)) && !(v is bool b && !b);

        public static void Write(StringBuilder sb, object v)
        {
            switch (v)
            {
                case double d: sb.Append(JsNum.ToString(d)); return;
                case string s: Str(sb, s); return;
                case bool b: sb.Append(b ? "true" : "false"); return;
            }
            var t = v.GetType();
            if (t.IsGenericType && t.GetGenericTypeDefinition() == typeof(JsMap<>))
            {
                var rows = new List<KeyValuePair<string, object>>();
                foreach (var o in (IEnumerable)v)
                {
                    var kt = o.GetType();
                    var k = (string)kt.GetProperty("Key").GetValue(o);
                    var x = kt.GetProperty("Value").GetValue(o);
                    if (Present(x)) rows.Add(new KeyValuePair<string, object>(k, x));
                }
                Obj(sb, rows, false); return;   // a table keeps its key order
            }
            if (v is IList list)
            {
                sb.Append('[');
                for (int i = 0; i < list.Count; i++) { if (i > 0) sb.Append(','); Write(sb, list[i]); }
                sb.Append(']'); return;
            }
            var fields = t.GetFields(BindingFlags.Public | BindingFlags.Instance);
            if (fields.Length > 0 && fields.All(f => f.Name.StartsWith("_") && char.IsDigit(f.Name[1])))
            {
                sb.Append('[');
                var ordered = fields.OrderBy(f => int.Parse(f.Name.Substring(1))).ToArray();
                for (int i = 0; i < ordered.Length; i++) { if (i > 0) sb.Append(','); Write(sb, ordered[i].GetValue(v)); }
                sb.Append(']'); return;
            }
            Obj(sb, fields.Select(f => new KeyValuePair<string, object>(f.Name, f.GetValue(v))).Where(kv => Present(kv.Value)).ToList());
        }

        static void Obj(StringBuilder sb, List<KeyValuePair<string, object>> rows, bool sort = true)
        {
            if (sort) rows.Sort((a, b) => string.CompareOrdinal(a.Key, b.Key));
            sb.Append('{');
            for (int i = 0; i < rows.Count; i++) { if (i > 0) sb.Append(','); Str(sb, rows[i].Key); sb.Append(':'); Write(sb, rows[i].Value); }
            sb.Append('}');
        }

        // JSON.stringify's escaping
        public static void Str(StringBuilder sb, string s)
        {
            sb.Append('"');
            for (int i = 0; i < s.Length; i++)
            {
                char c = s[i];
                switch (c)
                {
                    case '"': sb.Append("\\\""); break;
                    case '\\': sb.Append("\\\\"); break;
                    case '\b': sb.Append("\\b"); break;
                    case '\f': sb.Append("\\f"); break;
                    case '\n': sb.Append("\\n"); break;
                    case '\r': sb.Append("\\r"); break;
                    case '\t': sb.Append("\\t"); break;
                    default:
                        bool lone = char.IsSurrogate(c) && !(char.IsHighSurrogate(c) && i + 1 < s.Length && char.IsLowSurrogate(s[i + 1]))
                            && !(char.IsLowSurrogate(c) && i > 0 && char.IsHighSurrogate(s[i - 1]));
                        if (c < 0x20 || lone) sb.Append("\\u").Append(((int)c).ToString("x4"));
                        else sb.Append(c);
                        break;
                }
            }
            sb.Append('"');
        }
    }
}
