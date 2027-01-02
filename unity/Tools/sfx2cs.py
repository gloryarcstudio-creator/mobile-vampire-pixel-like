#!/usr/bin/env python3
"""audio.js's SFX table and its mix sets (BUSY, WOBBLE, CUE) as C#: Core/Sound/Audio.Sfx.cs.
  python3 unity/Tools/sfx2cs.py
A rough transpile with the known hand fixes applied (FIX below); run it again when audio.js's sounds change and
build (dotnet build unity/Tests/Standard): a new sound that keeps state may need a FIX of its own."""
import re, sys, os
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
src = open(os.path.join(ROOT, 'src', 'audio.js'), encoding='utf8').read()
a = src.index('  const SFX = {') + len('  const SFX = {')
b = src.index('\n  };\n\n  let songBus = null')
body = src[a:b]

def match(s, i):
    """index of the bracket closing the one at s[i] (strings and comments skipped)"""
    pairs = {'(': ')', '[': ']', '{': '}'}
    stack, q, j = [], None, i
    while j < len(s):
        c = s[j]
        if q:
            if c == '\\': j += 2; continue
            if c == q: q = None
        elif c in '\'"`': q = c
        elif c == '/' and s[j+1:j+2] == '/': j = s.index('\n', j); continue
        elif c in pairs: stack.append(pairs[c])
        elif c in ')]}':
            stack.pop()
            if not stack: return j
        j += 1
    raise ValueError('unmatched at %d' % i)

def conv(code):
    """a JS expression or statement list as C#"""
    code = re.sub(r"'([^'\\]*)'", r'"\1"', code)
    code = code.replace('===', '==').replace('!==', '!=')
    code = re.sub(r'\bfor \(let ', 'for (int ', code)
    code = re.sub(r'\bconst ', 'double ', code)
    code = code.replace('Math.random()', 'Rand()')
    for js, cs in [('min', 'Min'), ('max', 'Max'), ('floor', 'Floor'), ('pow', 'Pow'), ('sin', 'Sin'), ('cos', 'Cos'), ('abs', 'Abs'), ('exp', 'Exp'), ('sqrt', 'Sqrt')]:
        code = code.replace('Math.%s(' % js, 'Math.%s(' % cs)
    code = code.replace('Math.round(', 'JsMath.Round(')
    # [..].forEach(...) → Each(new double[] {..}, ...); nested [[..]] with a destructured parameter
    while True:
        m = re.search(r'\]\.forEach\(', code)
        if not m: break
        close = m.start()
        # the array's opening bracket
        depth, k = 0, close
        while True:
            if code[k] == ']': depth += 1
            elif code[k] == '[':
                depth -= 1
                if depth == 0: break
            k -= 1
        arr = code[k + 1:close]
        call_open = m.end() - 1
        call_close = match(code, call_open)
        fn = code[call_open + 1:call_close]
        dm = re.match(r'\s*\(\[([^\]]*)\]\)\s*=>\s*', fn)
        if dm:   # ([m, d, a]) => body
            names = [n.strip() for n in dm.group(1).split(',')]
            rest = fn[dm.end():].strip()
            inner = ' '.join('double %s = z[%d];' % (n, i) for i, n in enumerate(names))
            stmt = rest[1:-1].strip() if rest.startswith('{') else rest + ';'
            rows = re.findall(r'\[([^\[\]]*)\]', arr)
            arr_cs = 'new[] { %s }' % ', '.join('new double[] { %s }' % r for r in rows)
            new = 'Each(%s, z => { %s %s })' % (arr_cs, inner, stmt)
        else:
            new = 'Each(new double[] { %s }, %s)' % (arr, fn)
        code = code[:k] + new + code[call_close + 1:]
    return code

out = []
i = 0
ent = re.compile(r'([A-Za-z0-9]+):\s*\[')
while True:
    m = ent.search(body, i)
    if not m: break
    # comment lines between entries are kept
    pre = body[i:m.start()]
    for line in pre.split('\n'):
        if line.strip().startswith('//'): out.append('            ' + line.strip())
    name = m.group(1)
    o = m.end() - 1
    c = match(body, o)
    inner = body[o + 1:c]
    ms, fn = inner.split(',', 1)
    fn = fn.strip()
    assert fn.startswith('() =>'), name
    fb = fn[5:].strip()
    fb = conv(fb)
    tail = body[c + 1:body.index('\n', c) if '\n' in body[c:] else len(body)]
    cm = re.search(r'//.*', tail)
    out.append('            [%s] = (%s, () => %s),%s' % ('"%s"' % name, ms.strip(), fb, ('   ' + cm.group(0)) if cm else ''))
    i = c + 1

# the few lines the rough transpile gets wrong: indices are doubles here, the counters' state, the song's bus
FIX = [
    ('GEM_SCALE.length', 'GEM_SCALE.Length'), ('TWANG.length', 'TWANG.Length'), ('WISP_SCALE.length', 'WISP_SCALE.Length'),
    ('GEM_SCALE[gemStep]', 'GEM_SCALE[(int)gemStep]'),
    ('TWANG[twangN++ % TWANG.Length]', 'TWANG[(int)(twangN++ % TWANG.Length)]'),
    ('WISP_SCALE[Math.Min(WISP_SCALE.Length - 1, wispStep++)]', 'WISP_SCALE[(int)Math.Min(WISP_SCALE.Length - 1, wispStep++)]'),
    ('if (streakN) ', 'if (streakN != 0) '), ('if (songBus) ', 'if (songBus != null) '),
    ('songBus = ctx.createGain();', 'songBus = ctx.createGain();'),
]
text = '\n'.join(out)
for a, b in FIX: text = text.replace(a, b)

def js_list(name):
    m = re.search(r'const %s = new Set\(\[(.*?)\]\);' % name, src, re.S)
    return re.findall(r"'([^']+)'", m.group(1))
def js_map(name):
    m = re.search(r'const %s = \{(.*?)\};' % name, src, re.S)
    return re.findall(r'(\w+): ([0-9.]+)', m.group(1))
def js_arr(name):
    m = re.search(r'const %s = \[([^\]]*)\]' % name, src)
    return m.group(1).strip()

busy = js_list('BUSY')
wob = js_map('WOBBLE')
cue = js_map('CUE')
def wrap(items, per=8):
    return ',\n'.join('            ' + ', '.join(items[i:i + per]) for i in range(0, len(items), per))
res = """// Generated by unity/Tools/sfx2cs.py from src/audio.js: do not edit, run the tool again.
// The sound effects: name → (throttle in ms, what it plays), and the sets the mix sorts them by.
using System;
using System.Collections.Generic;

#pragma warning disable IDE1006
namespace Twilight.Core.Sound
{
    public sealed partial class Audio
    {
        GainNode songBus; double gemStep, gemAt = -1;
        double wispStep;   // Болотные огни: the lights caught in this chain, for the rising notes
        static readonly double[] WISP_SCALE = { %s };
        double streakN;   // Серия: marks the running streak has reached
        double poiseN;   // Без царапины: how many sparks have ticked since the ring last broke or filled
        static readonly double[] GEM_SCALE = { %s };   // A major pentatonic, two octaves
        static readonly double[] TWANG = { %s };   // Серебряная нить's strings: up a pentatonic run and back
        double twangN;

        static readonly HashSet<string> BUSY = new HashSet<string>
        {
%s
        };
        static readonly Dictionary<string, double> WOBBLE = new Dictionary<string, double>
        {
%s
        };
        static readonly Dictionary<string, double> CUE = new Dictionary<string, double>
        {
%s
        };

        Dictionary<string, (double ms, Action fn)> SFX;
        public bool HasSound(string name) => SFX.ContainsKey(name);
        public IEnumerable<string> SoundNames => SFX.Keys;
        void InitSfx()
        {
            SFX = new Dictionary<string, (double ms, Action fn)>
            {
%s
            };
        }
    }
}
""" % (js_arr('WISP_SCALE'), js_arr('GEM_SCALE'), js_arr('TWANG'),
       wrap(['"%s"' % b for b in busy]), wrap(['["%s"] = %s' % kv for kv in wob], 6), wrap(['["%s"] = %s' % kv for kv in cue], 6),
       '\n'.join(('    ' + l) if l.strip() else l for l in text.split('\n')))
open(os.path.join(ROOT, 'unity', 'Assets', 'Scripts', 'Core', 'Sound', 'Audio.Sfx.cs'), 'w', encoding='utf8').write(res)
print('%d sounds, %d busy, %d wobble, %d cues' % (text.count('] = ('), len(busy), len(wob), len(cue)))
