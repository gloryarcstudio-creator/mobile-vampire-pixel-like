#!/usr/bin/env node
// Writes the game's data tables (src/config.js) as C#: typed classes and their values.
//
//   node unity/Tools/datagen.js            (from the repository root)
//
// Output: unity/Assets/Scripts/Core/Data/ConfigTypes.g.cs and ConfigData.g.cs. Do not edit those by hand: change
// src/config.js and run this again. The two functions in config.js (CONFIG.xpForLevel, shrineCost) are ported by hand
// in Data/Config.cs.
//
// How JavaScript values become C#:
// - a number is a double; a number some entries of a table leave out is double.NaN there (JS `undefined`: falsy,
//   NaN in arithmetic, false in every comparison, as NaN is);
// - a flag left out is false, a string or object left out is null;
// - every entry of one table shares one class with the union of all their fields (ENEMIES.* → EnemyDef);
// - a table keyed by id is a JsMap<T> (key order kept); a nested object gets its own class named after the path;
// - an array of mixed scalars ([['coin', 12], …]) is a row class with positional fields _0, _1, …
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

const ROOT = path.join(__dirname, '..', '..');
const SRC = path.join(ROOT, 'src', 'config.js');
const OUT = path.join(ROOT, 'unity', 'Assets', 'Scripts', 'Core', 'Data');

// ---------- what the tables are ----------
// tables keyed by id: their entries share one class
const COLL = {
  WEAPONS: 'WeaponDef', WEAPONS_EVOLVED: 'WeaponDef', PASSIVES: 'PassiveDef', SHRINE: 'ShrineDef', ENEMIES: 'EnemyDef',
  LORE: 'string', MAPS: 'MapDef', HEROES: 'HeroDef', OMENS: 'OmenDef', BOONS: 'BoonDef', TIPS: 'TipDef',
  QUESTS: 'QuestDef', ACHIEVEMENTS: 'AchDef', CHALLENGES: 'ChalDef',
  'CfgElite.traits': 'TraitDef', 'CfgTrader.wares': 'WareDef',
};
// classes shared by several places (a weapon's base numbers and a level's changes to them; the hero's stats and
// the hero and omen changes to them), or named by hand
const CLASS = {
  CONFIG: 'Cfg', BASE_STATS: 'Stats', HEAL_OPTION: 'HealOption',
  'WeaponDef.base': 'WNums', 'WeaponDefLevel.mod': 'WNums', 'HeroDef.mods': 'Stats', 'OmenDef.mods': 'Stats',
};
// classes that get a string indexer and a Keys list, for `st[p.stat] += …` and `for (const k in mod)`
const INDEXED = new Set(['Stats', 'WNums', 'ChalDefMods', 'MapDefFrom']);
// a field that is one string or an array of them ([].concat(x) everywhere it is read): always an array here
const STRING_OR_LIST = new Set(['PassiveDef.with']);
// function fields, ported by hand
const FUNCS = new Set(['Cfg.xpForLevel']);

// ---------- load config.js ----------
const src = fs.readFileSync(SRC, 'utf8');
const names = [...src.matchAll(/^const ([A-Za-z_][A-Za-z_0-9]*)/gm)].map(m => m[1]);
const ctx = {}; vm.createContext(ctx);
vm.runInContext(src + '\n;this.__ = {' + names.join(',') + '};', ctx);
const C = ctx.__;

const kind = v => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v;
const pascal = s => s[0].toUpperCase() + s.slice(1);
const singular = s => /ies$/.test(s) ? s.slice(0, -3) + 'y' : /ss$/.test(s) ? s : /s$/.test(s) ? s.slice(0, -1) : s;
const IDENT = /^[A-Za-z_][A-Za-z_0-9]*$/;
const KEYWORDS = new Set(('abstract as base bool break byte case catch char checked class const continue decimal default delegate do double '
  + 'else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long '
  + 'namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof '
  + 'stackalloc static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using virtual void volatile while').split(' '));
const field = k => KEYWORDS.has(k) ? '@' + k : k;

// ---------- pass 1: gather every value each class field takes ----------
const classes = new Map();   // name -> Map(field -> values[])
const tupleClasses = new Set();
const seen = new Map();      // object -> first path, to spot an object used twice
function cls(name) { if (!classes.has(name)) classes.set(name, new Map()); return classes.get(name); }
function childName(owner, k) { return CLASS[owner + '.' + k] || owner + pascal(k); }
function isTuple(arr) { const ks = new Set(arr.map(kind)); return ks.size > 1 && [...ks].every(x => x === 'string' || x === 'number' || x === 'boolean'); }

function reg(name, obj, where) {
  if (seen.has(obj)) throw new Error(`${where} is the same object as ${seen.get(obj)}: give it one place`);
  seen.set(obj, where);
  const F = cls(name);
  for (const [k, v] of Object.entries(obj)) {
    if (!IDENT.test(k)) throw new Error(`${where}: key '${k}' is not an identifier; make this a table (COLL)`);
    if (!F.has(k)) F.set(k, []);
    F.get(k).push(v);
    const at = `${where}.${k}`, key = name + '.' + k;
    if (COLL[key]) { regColl(COLL[key], v, at); continue; }
    if (kind(v) === 'object') reg(childName(name, k), v, at);
    else if (kind(v) === 'array') regArray(childName(name, singular(k)), v, at);
  }
}
function regColl(elem, obj, where) {
  for (const [k, v] of Object.entries(obj)) {
    if (elem === 'string') { if (typeof v !== 'string') throw new Error(`${where}.${k}: expected a string`); continue; }
    if (kind(v) !== 'object') throw new Error(`${where}.${k}: table entries must be objects`);
    if (seen.has(v) && (where.startsWith('WEAPONS') && seen.get(v).startsWith('WEAPONS'))) continue;   // evolved weapons sit in both tables
    reg(elem, v, `${where}.${k}`);
  }
}
function regArray(elemName, arr, where) {
  arr.forEach((v, i) => {
    const at = `${where}[${i}]`;
    if (kind(v) === 'object') reg(elemName, v, at);
    else if (kind(v) === 'array') {
      if (isTuple(v)) { tupleClasses.add(elemName); reg(elemName, Object.fromEntries(v.map((x, j) => ['_' + j, x])), at); }
      else regArray(elemName, v, at);
    }
  });
}
for (const n of names) {
  const v = C[n];
  if (n === 'WEAPONS') continue;   // after Object.assign it holds the evolved weapons too: walked below
  if (COLL[n]) regColl(COLL[n], v, n);
  else if (kind(v) === 'object') reg(CLASS[n] || pascal(n), v, n);
}
// WEAPONS: the plain weapons first, then (as in JavaScript) the evolved ones already registered
regColl('WeaponDef', C.WEAPONS, 'WEAPONS');

// ---------- pass 2: a C# type for every field ----------
function scalarType(vals, where) {
  const ks = new Set(vals.map(kind));
  if (ks.size !== 1) throw new Error(`${where}: mixed ${[...ks]}`);
  const k = [...ks][0];
  if (k === 'number') return 'double';
  if (k === 'string') return 'string';
  if (k === 'boolean') return 'bool';
  throw new Error(`${where}: ${k}`);
}
function arrayType(elemName, arrays, where) {
  const items = arrays.flat(1);
  if (!items.length) return 'double[]';   // only empty arrays seen: numbers by guess (none in config.js today)
  const ks = new Set(items.map(kind));
  if (ks.size === 1 && ks.has('object')) return elemName + '[]';
  if (ks.size === 1 && ks.has('array')) {
    if (items.every(isTuple)) return elemName + '[]';
    if (items.some(isTuple)) throw new Error(`${where}: some rows mixed, some not`);
    return arrayType(elemName, items, where) + '[]';
  }
  return scalarType(items, where) + '[]';
}
const types = new Map();   // class -> [[field, type]]
for (const [name, F] of classes) {
  const out = [];
  for (const [k, vals] of F) {
    const key = name + '.' + k, where = key;
    let t;
    if (FUNCS.has(key)) continue;
    if (vals.some(v => kind(v) === 'function')) throw new Error(`${where}: a function; add it to FUNCS and port it by hand`);
    if (STRING_OR_LIST.has(key)) t = 'string[]';
    else if (COLL[key]) t = `JsMap<${COLL[key]}>`;
    else {
      const ks = new Set(vals.map(kind));
      if (ks.size > 1) throw new Error(`${where}: mixed ${[...ks]}`);
      const k0 = [...ks][0];
      if (k0 === 'object') t = childName(name, k);
      else if (k0 === 'array') t = arrayType(childName(name, singular(k)), vals, where);
      else t = scalarType(vals, where);
    }
    out.push([k, t]);
  }
  types.set(name, out);
}

// ---------- emit ----------
const num = n => {
  if (Number.isNaN(n)) return 'double.NaN';
  if (n === Infinity) return 'double.PositiveInfinity';
  if (n === -Infinity) return 'double.NegativeInfinity';
  if (Object.is(n, -0)) return '-0.0';
  const s = String(n);
  return /^-?\d+$/.test(s) ? s + '.0' : s;
};
const LS = String.fromCharCode(0x2028), PS = String.fromCharCode(0x2029);   // line breaks to C#: escape them
const str = s => JSON.stringify(s).split(LS).join('\\u2028').split(PS).join('\\u2029');
const defOf = t => t === 'double' ? ' = double.NaN' : '';

function value(t, v, ind) {
  if (t === 'double') return num(v);
  if (t === 'string') return str(v);
  if (t === 'bool') return v ? 'true' : 'false';
  if (t.startsWith('JsMap<')) {
    const et = t.slice(6, -1);
    const rows = Object.entries(v).map(([k, x]) => `{ ${str(k)}, ${value(et, x, ind + '    ')} }`);
    return block(`new ${t}`, rows, ind);
  }
  if (t.endsWith('[]')) {
    const et = t.slice(0, -2);
    if (!Array.isArray(v)) v = [v];   // STRING_OR_LIST
    if (!v.length) return `new ${et.replace(/\[\]/g, '[0]').replace(/^([^[]*)/, '$1')}[0]`.replace(/\[0\]\[0\]$/, '[0][]');
    const rows = v.map(x => value(et, x, ind + '    '));
    return block(`new ${t}`, rows, ind);
  }
  // a class
  if (tupleClasses.has(t) && Array.isArray(v)) v = Object.fromEntries(v.map((x, j) => ['_' + j, x]));
  const fts = new Map(types.get(t));
  const rows = Object.entries(v).filter(([k]) => fts.has(k)).map(([k, x]) => `${field(k)} = ${value(fts.get(k), x, ind + '    ')}`);
  return block(`new ${t}`, rows, ind);
}
function block(head, rows, ind) {
  const one = `${head} { ${rows.join(', ')} }`;
  if (!rows.length) return `${head} { }`;
  if (one.length + ind.length <= 150 && !rows.some(r => r.includes('\n'))) return one;
  return `${head}\n${ind}{\n${rows.map(r => ind + '    ' + r + ',').join('\n')}\n${ind}}`;
}

const HEAD = '// Generated by unity/Tools/datagen.js from src/config.js. Do not edit: change config.js and run it again.\n'
  + '// Field names are the JavaScript ones, so ported code reads like the original.\n'
  + '#pragma warning disable IDE1006   // lower-case names, as in config.js\n';

let ty = HEAD + 'namespace Twilight.Core\n{\n';
for (const [name, fs_] of types) {
  ty += `    public sealed partial class ${name}\n    {\n`;
  for (const [k, t] of fs_) ty += `        public ${t} ${field(k)}${defOf(t)};\n`;
  if (INDEXED.has(name)) {
    const nums = fs_.filter(([, t]) => t === 'double').map(([k]) => k);
    if (nums.length !== fs_.length) throw new Error(`${name}: an indexed class must hold only numbers`);
    ty += `\n        // the field names in order, for \`for (const k in obj)\` (skip the NaN ones: those are not set)\n`;
    ty += `        public static readonly string[] Keys = { ${nums.map(str).join(', ')} };\n\n`;
    ty += `        // obj[key]: an unknown key reads NaN (undefined) and cannot be written\n`;
    ty += `        public double this[string key]\n        {\n            get\n            {\n                switch (key)\n                {\n`;
    for (const k of nums) ty += `                    case ${str(k)}: return ${field(k)};\n`;
    ty += `                    default: return double.NaN;\n                }\n            }\n            set\n            {\n                switch (key)\n                {\n`;
    for (const k of nums) ty += `                    case ${str(k)}: ${field(k)} = value; return;\n`;
    ty += `                    default: throw new System.ArgumentException("${name} has no field " + key);\n                }\n            }\n        }\n\n`;
    ty += `        // { ...obj }\n        public ${name} Clone() => (${name})MemberwiseClone();\n`;
  }
  ty += '    }\n\n';
}
ty = ty.replace(/\n\n$/, '\n') + '}\n';

// the values: one method per table, called in config.js order
let da = HEAD + 'namespace Twilight.Core\n{\n    public static partial class Config\n    {\n';
const order = [];
for (const n of names) {
  const v = C[n];
  if (kind(v) === 'function') continue;   // shrineCost: by hand
  let t;
  if (COLL[n]) t = `JsMap<${COLL[n]}>`;
  else if (kind(v) === 'object') t = CLASS[n] || pascal(n);
  else if (kind(v) === 'array') t = arrayType(pascal(singular(n.toLowerCase())), [v], n);
  else t = scalarType([v], n);
  order.push([n, t]);
  da += `        public static readonly ${t} ${n} = Make_${n}();\n`;
}
da += '\n';
for (const [n, t] of order) {
  let body;
  if (n === 'WEAPONS') {
    // Object.assign(WEAPONS, WEAPONS_EVOLVED): the same objects, after the plain weapons
    const plain = Object.fromEntries(Object.entries(C.WEAPONS).filter(([k]) => !(k in C.WEAPONS_EVOLVED)));
    body = `var m = ${value(t, plain, '            ')};\n            foreach (var kv in WEAPONS_EVOLVED) m[kv.Key] = kv.Value;\n            return m;`;
  } else body = `return ${value(t, C[n], '            ')};`;
  da += `        static ${t} Make_${n}()\n        {\n            ${body}\n        }\n\n`;
}
da = da.replace(/\n\n$/, '\n') + '    }\n}\n';

// WEAPONS must be made after WEAPONS_EVOLVED: static fields initialise in textual order
if (names.indexOf('WEAPONS') < names.indexOf('WEAPONS_EVOLVED')) {
  const line = n => `        public static readonly ${order.find(o => o[0] === n)[1]} ${n} = Make_${n}();\n`;
  da = da.replace(line('WEAPONS'), '').replace(line('WEAPONS_EVOLVED'), line('WEAPONS_EVOLVED') + line('WEAPONS'));
}

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'ConfigTypes.g.cs'), ty);
fs.writeFileSync(path.join(OUT, 'ConfigData.g.cs'), da);
console.log(`classes ${types.size}, fields ${[...types.values()].reduce((a, f) => a + f.length, 0)}, tables ${order.length}`);
