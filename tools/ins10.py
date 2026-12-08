"""Insert a file's text before a v0.10 marker. Usage: python3 tools/ins10.py engine|ui|css <file>"""
import io, sys
T = {'engine': ('src/engine-v10.js', '/*V10-RULES*/'), 'ui': ('src/ui-v10.js', '/*V10-UI*/'), 'css': ('src/style.css', '/*V10-CSS*/')}
f, m = T[sys.argv[1]]
f = '/home/claude/peopleops/' + f
t = io.open(f, encoding='utf8').read(); add = io.open(sys.argv[2], encoding='utf8').read()
assert t.count(m) == 1, 'marker'
assert '—' not in add and '–' not in add, 'long dash in the text'
io.open(f, 'w', encoding='utf8').write(t.replace(m, add.rstrip('\n') + '\n\n' + ('  ' if sys.argv[1] != 'css' else '') + m))
print('inserted', len(add), 'chars into', f.split('/')[-1])
