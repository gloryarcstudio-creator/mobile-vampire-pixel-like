// JsMap: a string-keyed map that remembers the order its keys came in, as a JavaScript object does.
//
// The game picks from its tables by position (a random hero is Object.keys(HEROES)[k]) and builds its card pools by
// walking them in order, so the order is part of what a seed means. .NET's Dictionary keeps insertion order only by
// accident of its implementation, and loses it after a removal; this one keeps it on purpose.
using System.Collections;
using System.Collections.Generic;

namespace Twilight.Core
{
    public sealed class JsMap<T> : IEnumerable<KeyValuePair<string, T>>
    {
        readonly List<string> keys = new List<string>();
        readonly Dictionary<string, T> map = new Dictionary<string, T>();

        public int Count => keys.Count;
        // the keys in the order they were first set (Object.keys)
        public IReadOnlyList<string> Keys => keys;

        // a missing key reads as undefined does in JavaScript: null for objects and strings, NaN for a number
        static readonly T Missing = typeof(T) == typeof(double) ? (T)(object)double.NaN : default;
        public T this[string key]
        {
            get => key != null && map.TryGetValue(key, out var v) ? v : Missing;
            set { if (!map.ContainsKey(key)) keys.Add(key); map[key] = value; }
        }

        // { ...obj }: a copy with the same keys in the same order
        public JsMap<T> Copy()
        {
            var c = new JsMap<T>();
            foreach (var k in keys) c[k] = map[k];
            return c;
        }

        // `key in obj`
        public bool Has(string key) => key != null && map.ContainsKey(key);
        public bool TryGet(string key, out T value) => map.TryGetValue(key, out value);
        // for collection initializers: setting a key again keeps its first place, as in JavaScript
        public void Add(string key, T value) => this[key] = value;

        // `delete obj[key]`
        public bool Remove(string key)
        {
            if (!map.Remove(key)) return false;
            keys.Remove(key);
            return true;
        }

        public void Clear() { keys.Clear(); map.Clear(); }

        public IEnumerable<T> Values { get { foreach (var k in keys) yield return map[k]; } }

        public IEnumerator<KeyValuePair<string, T>> GetEnumerator()
        {
            foreach (var k in keys) yield return new KeyValuePair<string, T>(k, map[k]);
        }
        IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();
    }
}
