#!/usr/bin/env python3
"""A rough JavaScript → C# converter for porting src/*.js: it does the mechanical part of a line-by-line port
(syntax, Math, strings, object literals of known classes, array methods), and leaves the rest to the compiler.
What it cannot know (a value's type, truthiness of numbers, `undefined`) shows up as C# compile errors, fixed by hand.

    python3 unity/Tools/js2cs.py src/core.js FROM TO > out.cs     (line numbers, 1-based, inclusive)

The output is a fragment of `public static partial class Sim` bodies; review every line of it.
"""
import re, os, json
import sys

MATH = {'hypot': 'Hypot', 'max': 'Max', 'min': 'Min', 'abs': 'Abs', 'floor': 'Floor', 'round': 'Round', 'sin': 'Sin',
        'cos': 'Cos', 'atan2': 'Atan2', 'sqrt': 'Sqrt', 'sign': 'Sign', 'pow': 'Pow', 'exp': 'Exp', 'ceil': 'Ceil',
        'asin': 'Asin', 'imul': 'Imul', 'atan': 'Atan', 'PI': 'PI', 'tan': 'Tan', 'log': 'Log', 'trunc': 'Trunc'}
# object literals pushed onto these lists become these classes
PUSH_CLASS = {'s.hazards': 'Hazard', 's.projectiles': 'Shot', 's.gems': 'Gem', 's.pickups': 'Pickup', 's.fx': 'Fx',
              's.mounds': 'Mound', 's.gas': 'GasCloud', 's.geysers': 'Geyser', 's.jolts': 'Jolt', 's.risers': 'Riser',
              's.props': 'Foe', 's.charms': 'Foe', 's.gyres': 'Foe', 's.enemies': 'Foe'}
TABLES = ['ENEMIES', 'WEAPONS', 'MAPS', 'HEROES', 'PASSIVES', 'OMENS', 'BOONS', 'SHRINE', 'CHALLENGES', 'QUESTS',
          'ACHIEVEMENTS', 'TIPS', 'LORE', 'CONFIG.elite.traits', 'CONFIG.trader.wares']
PARAM = {'s': 'Game', 'dt': 'double', 'e': 'Foe', 'd': 'double', 'dx': 'double', 'dy': 'double', 'spd': 'double',
         'w': 'Weapon', 'ws': 'WNums', 'z': 'Hazard', 'x': 'double', 'y': 'double', 'id': 'string', 'v': 'double',
         'p': 'Shot', 'n': 'double', 'i': 'double', 'vx': 'double', 'vy': 'double', 'type': 'string', 'r': 'double',
         'pad': 'double', 'dmg': 'double', 'a': 'double', 't': 'double', 'seed': 'double', 'o': 'Foe', 'm': 'Foe',
         'k': 'double', 'def': 'EnemyDef', 'h': 'Hero', 'how': 'string', 'force': 'string', 'by': 'string',
         'key': 'string', 'day': 'string', 'ux': 'double', 'uy': 'double', 'ix': 'double', 'iy': 'double',
         'cx': 'double', 'cy': 'double', 'foot': 'double', 'range': 'double', 'nx': 'double', 'ny': 'double',
         'kb': 'double', 'over': 'double', 'hit': 'bool', 'crit': 'bool', 'g': 'Gem', 'ex': 'double', 'ey': 'double',
         'fx': 'double', 'fy': 'double', 'jump': 'bool', 'lord': 'Foe', 'b': 'Foe', 'weaponId': 'string', 'pts': 'List<double[]>'}

RENDER = os.environ.get('JS2CS_MODE') == 'render'
if RENDER:   # render.js: the drawing helpers' usual parameter names
    PARAM.update({'sx': 'double', 'sy': 'double', 'px': 'double', 'py': 'double', 'rx': 'double', 'ry': 'double',
                  'alpha': 'double', 'col': 'string', 'color': 'string', 'X': 'Func<double, double>', 'Y': 'Func<double, double>',
                  'name': 'string', 'fr': 'double', 'flip': 'bool', 'img': 'HtmlCanvas', 'kind': 'string', 'f': 'Fx',
                  'camX': 'double', 'camY': 'double', 'gy': 'double', 'gx': 'double',
                  'ax': 'double', 'ay': 'double', 'bx': 'double', 'by': 'double', 'tr': 'string', 'phase': 'double',
                  'wob': 'double', 'size': 'double', 'scale': 'double', 'len': 'double', 'ang': 'double', 'q': 'double',
                  'c': '/*?*/ object', 'p': '/*?*/ object', 'o': '/*?*/ object', 'm': '/*?*/ object', 'b': '/*?*/ object', 'g': '/*?*/ object'})

def strings(line):
    """'abc' → "abc" (outside existing double-quoted strings and comments)"""
    out, i, n = [], 0, len(line)
    while i < n:
        ch = line[i]
        if line.startswith('//', i):
            out.append(line[i:]); break
        if ch == '"':
            j = i + 1
            while j < n and line[j] != '"':
                j += 2 if line[j] == '\\' else 1
            out.append(line[i:j + 1]); i = j + 1; continue
        if ch == "'":
            j = i + 1; buf = ''
            while j < n and line[j] != "'":
                if line[j] == '\\': buf += line[j:j + 2]; j += 2; continue
                buf += '\\"' if line[j] == '"' else line[j]; j += 1
            out.append('"' + buf + '"'); i = j + 1; continue
        if ch == '`':   # a template string → a concatenation ("" first, so it stays a string)
            j = i + 1; buf = ''; parts = []
            while j < n and line[j] != '`':
                if line.startswith('${', j):
                    depth, k = 1, j + 2
                    while k < n and depth > 0:
                        depth += 1 if line[k] == '{' else -1 if line[k] == '}' else 0
                        k += 1
                    if buf: parts.append('"' + buf + '"'); buf = ''
                    parts.append('(' + strings(line[j + 2:k - 1]) + ')'); j = k; continue
                buf += '\\"' if line[j] == '"' else line[j]; j += 1
            if buf or not parts: parts.append('"' + buf + '"')
            if not parts[0].startswith('"'): parts.insert(0, '""')
            out.append('(' + ' + '.join(parts) + ')'); i = j + 1; continue
        out.append(ch); i += 1
    return ''.join(out)

def find_close(text, i):
    """index of the brace/bracket/paren closing the one at text[i]"""
    pairs = {'{': '}', '(': ')', '[': ']'}
    depth = 0; j = i; instr = None
    while j < len(text):
        c = text[j]
        if instr:
            if c == '\\': j += 2; continue
            if c == instr: instr = None
        elif c == '"': instr = '"'
        elif c in pairs: depth += 1
        elif c in ')]}':
            depth -= 1
            if depth == 0: return j
        j += 1
    return -1

def split_top(text, sep=','):
    parts, depth, cur, instr = [], 0, '', None
    i = 0
    while i < len(text):
        c = text[i]
        if instr:
            cur += c
            if c == '\\': cur += text[i + 1]; i += 2; continue
            if c == instr: instr = None
            i += 1; continue
        if c == '"' or c == "'": instr = c
        if c in '([{': depth += 1
        if c in ')]}': depth -= 1
        if c == sep and depth == 0: parts.append(cur); cur = ''
        else: cur += c
        i += 1
    parts.append(cur)
    return parts

def obj_literal(body):
    """`a: 1, b, ...(x ? {c: 2} : {})` → `a = 1, b = b, /*SPREAD ...*/`"""
    out = []
    for p in split_top(body):
        q = p.strip()
        if not q: continue
        if q.startswith('...'):
            out.append('/*SPREAD ' + q + '*/'); continue
        m = re.match(r'^(@?[A-Za-z_$][\w$]*)\s*:\s*(.*)$', q, re.S)
        if m: out.append(m.group(1) + ' = ' + convert_objects(m.group(2).strip()))
        elif re.match(r'^[A-Za-z_$][\w$]*$', q): out.append(q + ' = ' + q)
        else: out.append('/*?*/ ' + q)
    return ', '.join(out)

def convert_objects(text):
    """object literals: after `addFx(s, ` → new Fx {…}; after `X.push(` of a known list → new Class {…}; others → new OBJ {…}"""
    res = ''; i = 0
    while i < len(text):
        c = text[i]
        if c == '{':
            before = res.rstrip()
            is_expr = bool(re.search(r'(\(|,|[^=!<>]=|\?|:|\breturn|\|\||&&|\[)$', before)) and not re.search(r'\)\s*$', before) \
                and not re.search(r'(\bcase\b[^:\n]*|\bdefault):$', before)   # case 'x': { … } is a block
            if is_expr:
                j = find_close(text, i)
                inner = text[i + 1:j]
                cls = 'OBJ'
                m = re.search(r'addFx\(s,\s*$', before)
                if m: cls = 'Fx'
                m2 = re.search(r'([\w.]+)\.push\($', before)
                if m2 and m2.group(1) in PUSH_CLASS: cls = PUSH_CLASS[m2.group(1)]
                lit = obj_literal(inner)
                res += 'new ' + cls + ' { ' + lit + ' }' if lit else 'new ' + cls + ' { }'
                i = j + 1; continue
        res += c; i += 1
    return res

def decl(line):
    """const a = 1, b = f(x); → var a = 1; var b = f(x);  (numbers get double)"""
    m = re.match(r'^(\s*)(const|let|var) (.*?);(\s*(//.*)?)$', line)
    if not m or line.strip().startswith('for'): return line
    ind, _, body, tail = m.group(1), m.group(2), m.group(3), m.group(4) or ''
    parts = split_top(body)
    out = []
    for p in parts:
        p = p.strip()
        dm = re.match(r'^\[([\w, ]+)\]\s*=\s*(.*)$', p, re.S)
        if dm:   # const [a, b] = f()
            out.append(f'var ({dm.group(1)}) = {dm.group(2)};'); continue
        mm = re.match(r'^(@?[A-Za-z_$][\w$]*)\s*=\s*(.*)$', p, re.S)
        if not mm:
            out.append('double ' + p + ' = double.NaN;')   # let x;
            continue
        name, init = mm.group(1), mm.group(2)
        num = re.match(r'^-?[\d.]+(e-?\d+)?$', init) or re.match(r'^(Math\.|Hypot|Max|Min|Abs|Floor|Round|Sin|Cos|Atan2|Sqrt|Pow|Exp)', init)
        if num and re.search(r'[<>=&|?!]', init): num = None   # Math.hypot(…) < r is a flag
        typ = 'double' if num else ('bool' if init in ('true', 'false') else 'var')
        out.append(f'{typ} {name} = {init};')
    return ind + ' '.join(out) + tail

def line_rules(l):
    l = strings(l)
    code, sep, comment = l.partition('//') if '"' not in l.split('//')[0] or l.count('"') % 2 == 0 else (l, '', '')
    c = code
    c = c.replace('===', '==').replace('!==', '!=')
    c = re.sub(r'\bMath\.(\w+)', lambda m: MATH.get(m.group(1), 'Math_' + m.group(1)), c)
    for t in TABLES:
        c = re.sub(re.escape(t) + r'\.([A-Za-z_]\w*)\b(?!\s*\()', lambda m: t + '["' + m.group(1) + '"]', c)
    c = re.sub(r'\.push\(', '.Add(', c)
    if RENDER:
        c = c.replace('performance.now()', 'Now()').replace('Math.random()', 'Rand()')
        c = c.replace('document.createElement("canvas")', 'new HtmlCanvas()')
    c = re.sub(r'\.length\b', '.Count', c)
    c = re.sub(r'\.filter\(', '.FindAll(', c)
    c = re.sub(r'\.find\(', '.Find(', c)
    c = re.sub(r'\.findIndex\(', '.FindIndex(', c)
    c = re.sub(r'\.some\(', '.Exists(', c)
    c = re.sub(r'\.every\(', '.TrueForAll(', c)
    c = re.sub(r'\.includes\(', '.Contains(', c)
    c = re.sub(r'\.forEach\(', '.ForEach(', c)
    c = re.sub(r'\.indexOf\(', '.IndexOf(', c)
    c = re.sub(r'\.splice\((\w+), 1\)', r'.RemoveAt(\1)', c)
    c = re.sub(r'\s*\|\|\s*null\b', '', c)
    c = re.sub(r'\bfor \((?:const|let) (\w+) of ', r'foreach (var \1 in ', c)
    def destr_for(m):   # for (const [a, b] of [[1, 2], [3, 4]]) → foreach (var (a, b) in new (double, double)[] { (1, 2), (3, 4) })
        names, expr = m.group(1), m.group(2)
        lit = re.match(r'^\[(\[.*\])\]$', expr.strip())
        if lit:
            rows = [r.strip()[1:-1] for r in split_top(lit.group(1))]
            first = split_top(rows[0])
            types = ', '.join('string' if x.strip().startswith('"') else 'double' for x in first)
            items = ', '.join('(' + r + ')' for r in rows)
            expr = f'new ({types})[] {{ {items} }}'
        return f'foreach (var ({names}) in {expr})'
    c = re.sub(r'\bfor \((?:const|let) \[([\w, ]+)\] of (.*)\)(?=\s*(\{|$|[a-zA-Z]))', lambda m: destr_for(re.match(r'(.*?)\x00(.*)', m.group(1) + '\x00' + m.group(2))), c)
    if RENDER:   # a loop over screen cells starts at Math.floor(…): a double, as JS has it
        c = re.sub(r'\bfor \(let (\w+) = (?=Math\.floor|Floor|-Floor|-Math\.floor)', r'for (double \1 = ', c)
        c = re.sub(r'\bSP\.(\w+)', r'SP["\1"]', c)
        c = re.sub(r'\bfor \(let (\w+) = (?=[^;]*;[^;]*; \1 \+= (?!\d+\)))', r'for (double \1 = ', c)   # steps by a fraction
        c = re.sub(r'\bin \[(-?[\d.]+(?:, -?[\d.]+)*)\]\)', r'in new double[] { \1 })', c)
    c = re.sub(r'\bfor \(let (\w+) = ', r'for (int \1 = ', c)
    c = re.sub(r'\bundefined\b', 'UNDEF', c)
    c = re.sub(r'(?<=[{;] )(const|let) (\w+) = ', r'var \2 = ', c)   # a declaration inside a one-line block
    c = re.sub(r'\bT\b(?!\()', 'Tr', c)   # a local `T` would hide Js.T
    c = re.sub(r'(^\s*|[{;] )\[([\w.]+), ([\w.]+)\] = ', r'\1(\2, \3) = ', c)
    c = re.sub(r'(?<=[{;] )(?:const|let) \[(\w+), (\w+)\] = ', r'var (\1, \2) = ', c)
    c = c.replace('new Set()', 'new HashSet<double>()').replace('new Map()', 'new Dictionary<double, double>()')
    c = re.sub(r'\.has\(', '.Contains(', c); c = re.sub(r'\.add\(', '.Add(', c); c = re.sub(r'\.delete\(', '.Remove(', c)
    c = ''.join(seg if seg.startswith('"') else re.sub(r'\.in\b', '.@in', seg) for seg in re.split(r'("(?:[^"\\]|\\.)*")', c))   # a field named `in`
    c = re.sub(r'([{,] )in: ', r'\1@in: ', c)
    def kw(c):
        return re.sub(r'(?<![@\w])(base|out|float|params|event|lock|fixed|checked|operator|ref|char|decimal|internal|sealed|struct|unchecked|virtual|volatile|readonly|override|sizeof|ushort|ulong|uint|sbyte|short|long|byte|goto|extern|delegate|abstract|object|string|int|double|bool)\b(?!\s*[\w(<\[])', lambda m: m.group(0) if m.group(1) in ('int', 'double', 'bool', 'string', 'object') and not re.match(r'\.', c[max(0, m.start() - 1):m.start()]) else '@' + m.group(1), c)
    c = ''.join(seg if seg.startswith('"') else kw(seg) for seg in re.split(r'("(?:[^"\\]|\\.)*")', c))
    return c + sep + comment

def func_header(l):
    m = re.match(r'^(\s*)(?:function (\w+)\((.*)\)|const (\w+) = \((.*?)\) =>|const (\w+) = (\w+) =>) \{(.*)$', l)
    if not m: return None
    ind = m.group(1)
    name = m.group(2) or m.group(4) or m.group(6)
    params = m.group(3) if m.group(2) else (m.group(5) if m.group(4) else m.group(7))
    rest = m.group(8)
    ps = []
    for p in [x.strip() for x in params.split(',') if x.strip()]:
        if '=' in p:
            pn, dv = [x.strip() for x in p.split('=', 1)]
            ps.append(f'{PARAM.get(pn, "/*?*/ object")} {pn} = {dv}')
        else:
            ps.append(f'{PARAM.get(p, "/*?*/ object")} {p}')
    return f'{ind}{"" if ind else "static "}RET {name}({", ".join(ps)})\n{ind}{{{rest}'

CS_KEYWORDS = {'catch', 'out', 'in', 'base', 'float', 'lock', 'fixed', 'event', 'params', 'ref', 'object', 'string', 'is', 'as', 'default', 'checked', 'operator'}

def cs_num(v):
    return repr(float(v)) if isinstance(v, float) else str(v)

def const_class(name, obj):
    """const NAME = { a: 1, b: [2, 3], c: { d: 4 } } → a class with readonly fields (and one per nested object)"""
    cls = ''.join(w[:1].upper() + w[1:].lower() for w in name.split('_')) + 'K'
    out, fields = [], []
    for k, v in obj.items():
        f = '@' + k if k in CS_KEYWORDS else k
        if isinstance(v, bool): fields.append(f'public readonly bool {f} = {str(v).lower()};')
        elif isinstance(v, (int, float)): fields.append(f'public readonly double {f} = {cs_num(v)};')
        elif isinstance(v, list): fields.append(f'public readonly double[] {f} = new double[] {{ {", ".join(cs_num(x) for x in v)} }};')
        elif isinstance(v, dict):
            sub, subcls = const_class(name + '_' + k, v)
            out.append(sub); fields.append(f'public readonly {subcls} {f} = new {subcls}();')
    out.append(f'sealed class {cls} {{ {" ".join(fields)} }}')
    return '\n'.join(out), cls

def cs_str(v):
    return '"' + v.replace('\\', '\\\\').replace('"', '\\"') + '"'

def render_table(name, val, tail):
    """render.js tables keyed by kind: strings, numbers or lists of them → JsMap / arrays"""
    try: obj = json.loads(re.sub(r'([{,]\s*)(\w+):', r'\1"\2":', val.replace("'", '"')))
    except Exception: return None
    if isinstance(obj, list):
        if all(isinstance(x, str) for x in obj): return f'static readonly string[] {name} = new[] {{ {", ".join(cs_str(x) for x in obj)} }};{tail}'
        if all(isinstance(x, (int, float)) for x in obj): return f'static readonly double[] {name} = new double[] {{ {", ".join(cs_num(x) for x in obj)} }};{tail}'
        return None
    if not isinstance(obj, dict) or not obj: return None
    vs = list(obj.values())
    if all(isinstance(x, str) for x in vs): t, f = 'string', cs_str
    elif all(isinstance(x, (int, float)) and not isinstance(x, bool) for x in vs): t, f = 'double', cs_num
    elif all(isinstance(x, list) and all(isinstance(y, str) for y in x) for x in vs): t, f = 'string[]', lambda x: 'new[] { ' + ', '.join(cs_str(y) for y in x) + ' }'
    elif all(isinstance(x, list) and all(isinstance(y, (int, float)) for y in x) for x in vs): t, f = 'double[]', lambda x: 'new double[] { ' + ', '.join(cs_num(y) for y in x) + ' }'
    else: return None
    items = ', '.join('[' + cs_str(k) + '] = ' + f(v) for k, v in obj.items())
    return f'static readonly JsMap<{t}> {name} = new JsMap<{t}> {{ {items} }};{tail}'

def top_const(l):
    if RENDER:   # const A = 'x', B = 2; → C# consts
        m = re.match(r"^const ((?:[A-Z][A-Z0-9_]* = (?:'[^']*'|-?[\d.]+)(?:, )?)+);(\s*//.*)?$", l)
        if m:
            parts = re.findall(r"([A-Z][A-Z0-9_]*) = ('[^']*'|-?[\d.]+)", m.group(1))
            return ' '.join(f'const string {n} = {cs_str(v[1:-1])};' if v.startswith("'") else f'const double {n} = {v};' for n, v in parts) + (m.group(2) or '')
    m = re.match(r'^const ([A-Z][A-Z0-9_]*) = (.*?);(\s*//.*)?$', l)
    if not m: return None
    name, val, tail = m.group(1), m.group(2), m.group(3) or ''
    if RENDER and (val.startswith('{') or val.startswith('[')):
        r = render_table(name, val, tail)
        if r: return r
    if re.match(r'^-?[\d.]+(e-?\d+)?$', val): return f'const double {name} = {val};{tail}'
    if val.startswith('{'):
        try: obj = json.loads(re.sub(r'([{,]\s*)(\w+):', r'\1"\2":', val))
        except Exception: return None
        src, cls = const_class(name, obj)
        return f'{src}\nstatic readonly {cls} {name} = new {cls}();{tail}'
    return None

def main():
    src = open(sys.argv[1], encoding='utf8').read().split('\n')
    a, b = int(sys.argv[2]), int(sys.argv[3])
    text = '\n'.join(src[a - 1:b])
    lines = []
    for l in text.split('\n'):   # a one-line body, function f(x) { a; return b; } → one statement a line
        m = re.match(r'^(\s*)(function \w+\(.*?\)|const \w+ = \([\w, ]*\) =>|const \w+ = \w+ =>) \{ (.*) \};?(\s*//.*)?$', l)
        if m and m.group(3).count('{') == m.group(3).count('}'):
            ind = m.group(1)
            lines.append(f'{ind}{m.group(2)} {{{m.group(4) or ""}')
            lines += [f'{ind}  {st.strip()};' for st in split_top(m.group(3), ';') if st.strip()]
            lines.append(f'{ind}}}')
        else: lines.append(l)
    out = []
    for l in lines:
        tc = top_const(l)
        if tc:
            out.append(tc); continue
        fh = func_header(l)
        if fh:
            out.append(line_rules(fh)); continue
        l2 = line_rules(l)
        l2 = decl(l2)
        if RENDER and re.match(r'^(var|double|bool|const double) ', l2):
            l2 = re.sub(r'(^|; )(var|double|bool|const double) ', lambda m: m.group(1) + ('static ' if m.group(2) != 'const double' else '') + m.group(2) + ' ', l2)
        out.append(l2)
    joined = '\n'.join(out)
    joined = convert_objects(joined)
    # a one-line arrow const: const f = (x) => expr;
    def arrow(m):
        ps = ', '.join(f'{PARAM.get(p.strip(), "/*?*/ object")} {p.strip()}' for p in m.group(3).split(',') if p.strip())
        return f'{m.group(1)}{"" if m.group(1) else "static "}RET {m.group(2)}({ps}) => {m.group(4)};'
    joined = re.sub(r'^(\s*)var (\w+) = \(?([\w, ]*)\)? => (.*);$', arrow, joined, flags=re.M)
    # a function that returns no value is void
    def fix_ret(m):
        start = m.start(); body_start = joined.index('{', m.end() - 1) if False else m.end()
        return m.group(0)
    parts = re.split(r'(?m)^(?=static RET )', joined)
    res = []
    for part in parts:
        if part.startswith('static RET ') and '=>' not in part.split('\n')[0]:
            body = part[part.index('\n'):]
            if not re.search(r'\breturn [^;]', body): part = part.replace('static RET ', 'static void ', 1)
        res.append(part)
    print(''.join(res))

main()
