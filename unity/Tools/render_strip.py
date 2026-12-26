#!/usr/bin/env python3
# render_strip.py FILE [fn ...]: in a file port_render.sh wrote, comment out the closure's variables (they live in
# Render.Base.cs, typed by hand: each is left as a `// FIELD:` line to port) and drop the named functions (ported by hand)
import re, sys
p = sys.argv[1]; drop = set(sys.argv[2:])
lines = open(p, encoding='utf8').read().split('\n')
out, i = [], 0
while i < len(lines):
    l = lines[i]
    m = re.match(r'^        (?:static )?(?:RET|void|\w+) (\w+)\(', l)
    if m and m.group(1) in drop and not l.rstrip().endswith(';'):
        # skip to the end of this function: the line "        }" at the same indent
        j = i + 1
        while j < len(lines) and lines[j] != '        }': j += 1
        i = j + 1; continue
    if re.match(r'^        (static (var|double|bool) |const double |sealed class SpK|static readonly SpK)', l):
        out.append('        // FIELD: ' + l.strip()); i += 1; continue
    out.append(l); i += 1
open(p, 'w', encoding='utf8').write('\n'.join(out))
