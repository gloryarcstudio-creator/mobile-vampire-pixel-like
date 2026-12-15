// The canonical JSON of a run's state, the same text js/canon.js writes for the JavaScript state:
// keys sorted; NaN, null and false left out (in a list they stay, as null); delegates and the top-level grid left
// out; a set as its sorted members, a map as an object of its sorted keys; an object met a second time as
// {"$ref":id} ({"$ref":"*"} without an id); a row class (fields _0, _1, …) as an array.
using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using System.Text;
using Twilight.Core;

namespace Twilight.Parity
{
    static class StateDump
    {
        static readonly HashSet<string> SkipTop = new HashSet<string> { "grid" };
        static readonly Dictionary<Type, FieldInfo[]> fieldCache = new Dictionary<Type, FieldInfo[]>();

        public static string Canon(object state)
        {
            var sb = new StringBuilder(1 << 16);
            Write(sb, state, new HashSet<object>(ReferenceEqualityComparer.Instance), true);
            return sb.ToString();
        }

        static bool Gone(object v) => v == null || v is Delegate || (v is double d && double.IsNaN(d)) || (v is bool b && !b);

        static FieldInfo[] Fields(Type t)
        {
            if (!fieldCache.TryGetValue(t, out var f))
            {
                f = t.GetFields(BindingFlags.Public | BindingFlags.Instance).OrderBy(x => x.Name, StringComparer.Ordinal).ToArray();
                fieldCache[t] = f;
            }
            return f;
        }

        static void Write(StringBuilder sb, object v, HashSet<object> seen, bool top)
        {
            switch (v)
            {
                case double d: sb.Append(JsNum.ToString(d)); return;
                case string s: Dump.Str(sb, s); return;
                case bool b: sb.Append(b ? "true" : "false"); return;
            }
            if (!seen.Add(v))
            {
                var idf = v.GetType().GetField("id");
                object id = idf?.GetValue(v);
                sb.Append("{\"$ref\":");
                if (id is double di && !double.IsNaN(di)) sb.Append(JsNum.ToString(di)); else sb.Append("\"*\"");
                sb.Append('}');
                return;
            }
            var t = v.GetType();
            if (v is HashSet<double> set)
            {
                var xs = set.ToList(); xs.Sort();
                sb.Append('[');
                for (int i = 0; i < xs.Count; i++) { if (i > 0) sb.Append(','); sb.Append(JsNum.ToString(xs[i])); }
                sb.Append(']'); return;
            }
            if (t.IsGenericType && t.GetGenericTypeDefinition() == typeof(Dictionary<,>))
            {
                var rows = new List<KeyValuePair<string, object>>();
                foreach (DictionaryEntry de in (IDictionary)v)
                {
                    string k = de.Key is double dk ? JsNum.ToString(dk) : (string)de.Key;
                    if (!Gone(de.Value)) rows.Add(new KeyValuePair<string, object>(k, de.Value));
                }
                Obj(sb, rows, seen); return;
            }
            if (t.IsGenericType && t.GetGenericTypeDefinition() == typeof(JsMap<>))
            {
                var rows = new List<KeyValuePair<string, object>>();
                foreach (var o in (IEnumerable)v)
                {
                    var kt = o.GetType();
                    var x = kt.GetProperty("Value").GetValue(o);
                    if (!Gone(x)) rows.Add(new KeyValuePair<string, object>((string)kt.GetProperty("Key").GetValue(o), x));
                }
                Obj(sb, rows, seen); return;
            }
            if (v is IJsArray ja)
            {
                var items = ja.JsItems();
                sb.Append('[');
                for (int i = 0; i < items.Length; i++) { if (i > 0) sb.Append(','); if (Gone(items[i])) sb.Append("null"); else Write(sb, items[i], seen, false); }
                sb.Append(']'); return;
            }
            if (v is IList list)
            {
                sb.Append('[');
                for (int i = 0; i < list.Count; i++) { if (i > 0) sb.Append(','); var x = list[i]; if (Gone(x)) sb.Append("null"); else Write(sb, x, seen, false); }
                sb.Append(']'); return;
            }
            var fields = Fields(t);
            if (fields.Length > 0 && fields.All(f => f.Name.Length > 1 && f.Name[0] == '_' && char.IsDigit(f.Name[1])))
            {
                sb.Append('[');
                var ordered = fields.OrderBy(f => int.Parse(f.Name.Substring(1))).ToArray();
                for (int i = 0; i < ordered.Length; i++) { if (i > 0) sb.Append(','); var x = ordered[i].GetValue(v); if (Gone(x)) sb.Append("null"); else Write(sb, x, seen, false); }
                sb.Append(']'); return;
            }
            var list2 = new List<KeyValuePair<string, object>>();
            foreach (var f in fields)
            {
                if (top && SkipTop.Contains(f.Name)) continue;
                var x = f.GetValue(v);
                if (Gone(x)) continue;
                var jn = f.GetCustomAttribute<JsNameAttribute>();
                string name = jn != null ? jn.Name : f.Name;
                if (jn != null && list2.Exists(kv => kv.Key == name)) continue;   // one JavaScript field split in two: the one set
                list2.Add(new KeyValuePair<string, object>(name, x));
            }
            Obj(sb, list2, seen);
        }

        static void Obj(StringBuilder sb, List<KeyValuePair<string, object>> rows, HashSet<object> seen)
        {
            rows.Sort((a, b) => string.CompareOrdinal(a.Key, b.Key));
            sb.Append('{');
            for (int i = 0; i < rows.Count; i++) { if (i > 0) sb.Append(','); Dump.Str(sb, rows[i].Key); sb.Append(':'); Write(sb, rows[i].Value, seen, false); }
            sb.Append('}');
        }

        // two 32-bit FNV-1a hashes, as js/canon.js
        public static string Hash(string str)
        {
            uint a = 0x811c9dc5, b = 0x01000193 ^ 0x9e3779b9;
            for (int i = 0; i < str.Length; i++) { uint c = str[i]; a = (a ^ c) * 0x01000193; b = (b ^ c) * 0x01000197; }
            return a.ToString("x8") + b.ToString("x8");
        }
    }
}
