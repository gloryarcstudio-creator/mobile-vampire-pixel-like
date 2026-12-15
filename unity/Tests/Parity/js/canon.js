// Canonical JSON of the simulation state, the same text Parity's C# dump writes for the same state:
// keys sorted; undefined, null, false and NaN left out (C# cannot tell them from a missing field); functions and the
// spatial grid (rebuilt every step) left out; a Set as its sorted members, a Map as an object of its sorted keys;
// an object met a second time as {"$ref":id} (or {"$ref":"*"} if it has no id).
'use strict';
const SKIP = new Set(['grid']);
const gone = v => v === undefined || v === null || v === false || typeof v === 'function' || (typeof v === 'number' && Number.isNaN(v));
function canon(v, seen = new Set(), top = true) {
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string' || typeof v === 'boolean') return JSON.stringify(v);
  if (seen.has(v)) return '{"$ref":' + (typeof v.id === 'number' ? String(v.id) : '"*"') + '}';
  seen.add(v);
  if (Array.isArray(v)) return '[' + v.map(x => gone(x) ? 'null' : canon(x, seen, false)).join(',') + ']';
  if (v instanceof Set) return '[' + [...v].sort((a, b) => a < b ? -1 : a > b ? 1 : 0).map(x => canon(x, seen, false)).join(',') + ']';
  if (v instanceof Map) {
    const ks = [...v.keys()].map(String).sort();
    const m = new Map([...v].map(([k, x]) => [String(k), x]));
    return '{' + ks.filter(k => !gone(m.get(k))).map(k => JSON.stringify(k) + ':' + canon(m.get(k), seen, false)).join(',') + '}';
  }
  const ks = Object.keys(v).filter(k => !gone(v[k]) && !(top && SKIP.has(k))).sort();
  return '{' + ks.map(k => JSON.stringify(k) + ':' + canon(v[k], seen, false)).join(',') + '}';
}
// two 32-bit FNV-1a hashes of the text, as 16 hex digits
function hash(str) {
  let a = 0x811c9dc5, b = 0x01000193 ^ 0x9e3779b9;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x01000197); }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}
module.exports = { canon, hash };
