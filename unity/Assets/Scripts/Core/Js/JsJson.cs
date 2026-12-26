// JsJson: JSON.stringify and JSON.parse for the game's own classes, by their fields, as the JavaScript version saves a
// run (saveRun) and the progress (sr_meta): public fields under their own names, NaN and the infinities as null (which
// reads back as NaN), delegates left out. Shared objects are written once per place, as JSON.stringify does, so after a
// load two places hold two copies; a loop of references is an error (JSON.stringify throws on it too).
//
// Reading fills a new object of the field's type: what the text lacks keeps the class's own default (NaN for numbers),
// what the class lacks is skipped. Lists, arrays, JsMap, Dictionary (string or number keys) and HashSet<double> come
// back as such.
using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.Reflection;
using System.Text;

namespace Twilight.Core
{
    // a non-public field that is part of a saved run nonetheless (a C#-only flag the simulation reads)
    [AttributeUsage(AttributeTargets.Field)]
    public sealed class JsSaveAttribute : Attribute { }

    // a parsed JSON object: its keys in order, as JavaScript keeps them
    public sealed class JsonObj
    {
        public readonly List<string> keys = new List<string>();
        public readonly Dictionary<string, object> map = new Dictionary<string, object>();
        public object this[string k] => map.TryGetValue(k, out var v) ? v : null;
        public bool Has(string k) => map.ContainsKey(k);
        public void Set(string k, object v) { if (!map.ContainsKey(k)) keys.Add(k); map[k] = v; }
    }

    public static class JsJson
    {
        const int MaxDepth = 96;
        static readonly Dictionary<Type, FieldInfo[]> fieldCache = new Dictionary<Type, FieldInfo[]>();

        static FieldInfo[] Fields(Type t)
        {
            lock (fieldCache)
            {
                if (fieldCache.TryGetValue(t, out var f)) return f;
                var list = new List<FieldInfo>();
                // base classes first (Body's x, y, r before Foe's own), then each class's fields in their order
                var chain = new List<Type>();
                for (var c = t; c != null && c != typeof(object); c = c.BaseType) chain.Insert(0, c);
                foreach (var c in chain)
                    foreach (var fi in c.GetFields(BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.DeclaredOnly))
                    {
                        if (typeof(Delegate).IsAssignableFrom(fi.FieldType)) continue;
                        if (!fi.IsPublic && fi.GetCustomAttribute<JsSaveAttribute>() == null) continue;
                        if (fi.IsInitOnly || fi.IsLiteral) continue;
                        list.Add(fi);
                    }
                f = list.ToArray();
                fieldCache[t] = f;
                return f;
            }
        }

        // ---------- writing ----------
        public static string Stringify(object v, ICollection<string> skipTop = null)
        {
            var sb = new StringBuilder(1 << 14);
            Write(sb, v, 0, skipTop);
            return sb.ToString();
        }

        public static void Write(StringBuilder sb, object v, int depth = 0, ICollection<string> skip = null)
        {
            if (depth > MaxDepth) throw new InvalidOperationException("JsJson: the objects loop back on themselves");
            switch (v)
            {
                case null: sb.Append("null"); return;
                case double d: Num(sb, d); return;
                case float f: Num(sb, f); return;
                case int i: sb.Append(i.ToString(CultureInfo.InvariantCulture)); return;
                case long l: sb.Append(l.ToString(CultureInfo.InvariantCulture)); return;
                case bool b: sb.Append(b ? "true" : "false"); return;
                case string s: Str(sb, s); return;
                case Delegate _: sb.Append("null"); return;
            }
            var t = v.GetType();
            if (t.IsGenericType && t.GetGenericTypeDefinition() == typeof(JsMap<>))
            {
                sb.Append('{');
                bool first = true;
                foreach (var o in (IEnumerable)v)
                {
                    var kt = o.GetType();
                    var x = kt.GetProperty("Value").GetValue(o);
                    if (x is Delegate) continue;
                    if (!first) sb.Append(',');
                    first = false;
                    Str(sb, (string)kt.GetProperty("Key").GetValue(o)); sb.Append(':'); Write(sb, x, depth + 1);
                }
                sb.Append('}');
                return;
            }
            if (v is IDictionary dict)
            {
                sb.Append('{');
                bool first = true;
                foreach (DictionaryEntry de in dict)
                {
                    if (de.Value is Delegate) continue;
                    if (!first) sb.Append(',');
                    first = false;
                    Str(sb, de.Key is double dk ? JsNum.ToString(dk) : Convert.ToString(de.Key, CultureInfo.InvariantCulture)); sb.Append(':'); Write(sb, de.Value, depth + 1);
                }
                sb.Append('}');
                return;
            }
            if (v is IEnumerable seq && !(v is string))
            {
                sb.Append('[');
                bool first = true;
                foreach (var x in seq) { if (!first) sb.Append(','); first = false; Write(sb, x, depth + 1); }
                sb.Append(']');
                return;
            }
            sb.Append('{');
            bool any = false;
            foreach (var fi in Fields(t))
            {
                if (skip != null && skip.Contains(fi.Name)) continue;
                var x = fi.GetValue(v);
                if (any) sb.Append(',');
                any = true;
                Str(sb, fi.Name); sb.Append(':'); Write(sb, x, depth + 1);
            }
            sb.Append('}');
        }

        static void Num(StringBuilder sb, double d)
        {
            if (double.IsNaN(d) || double.IsInfinity(d)) sb.Append("null");
            else sb.Append(JsNum.ToString(d));
        }

        static void Str(StringBuilder sb, string s)
        {
            sb.Append('"');
            foreach (char c in s)
            {
                switch (c)
                {
                    case '"': sb.Append("\\\""); break;
                    case '\\': sb.Append("\\\\"); break;
                    case '\n': sb.Append("\\n"); break;
                    case '\r': sb.Append("\\r"); break;
                    case '\t': sb.Append("\\t"); break;
                    case '\b': sb.Append("\\b"); break;
                    case '\f': sb.Append("\\f"); break;
                    default:
                        if (c < 0x20) sb.Append("\\u").Append(((int)c).ToString("x4"));
                        else sb.Append(c);
                        break;
                }
            }
            sb.Append('"');
        }

        // ---------- parsing ----------
        // null, bool, double, string, List<object> or JsonObj; a malformed text throws FormatException
        public static object Parse(string text)
        {
            int p = 0;
            var v = Value(text, ref p);
            Ws(text, ref p);
            if (p != text.Length) throw new FormatException("JSON: text after the value at " + p);
            return v;
        }

        static void Ws(string s, ref int p) { while (p < s.Length && (s[p] == ' ' || s[p] == '\n' || s[p] == '\r' || s[p] == '\t')) p++; }

        static object Value(string s, ref int p)
        {
            Ws(s, ref p);
            if (p >= s.Length) throw new FormatException("JSON: unexpected end");
            char c = s[p];
            if (c == '{')
            {
                p++;
                var o = new JsonObj();
                Ws(s, ref p);
                if (p < s.Length && s[p] == '}') { p++; return o; }
                while (true)
                {
                    Ws(s, ref p);
                    if (p >= s.Length || s[p] != '"') throw new FormatException("JSON: a key expected at " + p);
                    string k = StrVal(s, ref p);
                    Ws(s, ref p);
                    if (p >= s.Length || s[p] != ':') throw new FormatException("JSON: ':' expected at " + p);
                    p++;
                    o.Set(k, Value(s, ref p));
                    Ws(s, ref p);
                    if (p < s.Length && s[p] == ',') { p++; continue; }
                    if (p < s.Length && s[p] == '}') { p++; return o; }
                    throw new FormatException("JSON: ',' or '}' expected at " + p);
                }
            }
            if (c == '[')
            {
                p++;
                var l = new List<object>();
                Ws(s, ref p);
                if (p < s.Length && s[p] == ']') { p++; return l; }
                while (true)
                {
                    l.Add(Value(s, ref p));
                    Ws(s, ref p);
                    if (p < s.Length && s[p] == ',') { p++; continue; }
                    if (p < s.Length && s[p] == ']') { p++; return l; }
                    throw new FormatException("JSON: ',' or ']' expected at " + p);
                }
            }
            if (c == '"') return StrVal(s, ref p);
            if (Lit(s, ref p, "true")) return true;
            if (Lit(s, ref p, "false")) return false;
            if (Lit(s, ref p, "null")) return null;
            int st = p;
            while (p < s.Length && "+-0123456789.eE".IndexOf(s[p]) >= 0) p++;
            if (st == p || !double.TryParse(s.Substring(st, p - st), NumberStyles.Float, CultureInfo.InvariantCulture, out var d))
                throw new FormatException("JSON: unexpected '" + c + "' at " + st);
            return d;
        }

        static bool Lit(string s, ref int p, string w)
        {
            if (string.CompareOrdinal(s, p, w, 0, w.Length) != 0) return false;
            p += w.Length;
            return true;
        }

        static string StrVal(string s, ref int p)
        {
            p++;   // the opening quote
            var sb = new StringBuilder();
            while (p < s.Length)
            {
                char c = s[p++];
                if (c == '"') return sb.ToString();
                if (c != '\\') { sb.Append(c); continue; }
                if (p >= s.Length) break;
                char e = s[p++];
                switch (e)
                {
                    case 'n': sb.Append('\n'); break;
                    case 'r': sb.Append('\r'); break;
                    case 't': sb.Append('\t'); break;
                    case 'b': sb.Append('\b'); break;
                    case 'f': sb.Append('\f'); break;
                    case 'u':
                        if (p + 4 > s.Length) throw new FormatException("JSON: short \\u escape");
                        sb.Append((char)int.Parse(s.Substring(p, 4), NumberStyles.HexNumber, CultureInfo.InvariantCulture));
                        p += 4;
                        break;
                    default: sb.Append(e); break;
                }
            }
            throw new FormatException("JSON: unterminated string");
        }

        // ---------- the parsed tree into the game's classes ----------
        public static T To<T>(object node) => (T)To(typeof(T), node);

        public static object To(Type t, object node)
        {
            if (t == typeof(double)) return node is double d ? d : node is bool b ? (b ? 1.0 : 0.0) : double.NaN;
            if (t == typeof(bool)) return node is bool bb ? bb : node is double dd ? dd != 0 && !double.IsNaN(dd) : node is string ss ? ss.Length > 0 : false;
            if (t == typeof(string)) return node is string s ? s : node is double sd ? JsNum.ToString(sd) : null;
            if (t == typeof(int)) return node is double di && !double.IsNaN(di) ? (int)di : 0;
            if (t == typeof(float)) return node is double df ? (float)df : float.NaN;
            if (t == typeof(long)) return node is double dl && !double.IsNaN(dl) ? (long)dl : 0L;
            if (node == null) return t.IsValueType ? Activator.CreateInstance(t) : null;
            if (t == typeof(object)) return node;
            if (t.IsArray)
            {
                if (!(node is List<object> la)) return null;
                var et = t.GetElementType();
                var arr = Array.CreateInstance(et, la.Count);
                for (int i = 0; i < la.Count; i++) arr.SetValue(To(et, la[i]), i);
                return arr;
            }
            if (t.IsGenericType)
            {
                var g = t.GetGenericTypeDefinition();
                var args = t.GetGenericArguments();
                if (g == typeof(List<>))
                {
                    if (!(node is List<object> ll)) return null;
                    var list = (IList)Activator.CreateInstance(t);
                    foreach (var x in ll) list.Add(To(args[0], x));
                    return list;
                }
                if (g == typeof(HashSet<>))
                {
                    if (!(node is List<object> lh)) return null;
                    var set = Activator.CreateInstance(t);
                    var add = t.GetMethod("Add");
                    foreach (var x in lh) add.Invoke(set, new[] { To(args[0], x) });
                    return set;
                }
                if (g == typeof(JsMap<>))
                {
                    if (!(node is JsonObj om)) return null;
                    var m = Activator.CreateInstance(t);
                    var add = t.GetMethod("Add");
                    foreach (var k in om.keys) add.Invoke(m, new[] { k, To(args[0], om.map[k]) });
                    return m;
                }
                if (g == typeof(Dictionary<,>))
                {
                    if (!(node is JsonObj od)) return null;
                    var m = (IDictionary)Activator.CreateInstance(t);
                    foreach (var k in od.keys)
                    {
                        object key = args[0] == typeof(double) ? (object)double.Parse(k, CultureInfo.InvariantCulture) : k;
                        m[key] = To(args[1], od.map[k]);
                    }
                    return m;
                }
            }
            if (!(node is JsonObj o)) return null;
            var obj = Activator.CreateInstance(t);
            Fill(obj, o);
            return obj;
        }

        // sets the fields the object has from the parsed object (the rest keep their values)
        public static void Fill(object obj, JsonObj o)
        {
            foreach (var fi in Fields(obj.GetType()))
            {
                if (!o.Has(fi.Name)) continue;
                fi.SetValue(obj, To(fi.FieldType, o.map[fi.Name]));
            }
        }
    }
}
