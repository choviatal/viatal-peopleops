"""Append a block of rules tests to test/actions.js at the v0.6 marker. Usage: python3 tools/addtest.py file-with-js"""
import io, sys
f = '/home/claude/peopleops/test/actions.js'
t = io.open(f, encoding='utf8').read()
js = io.open(sys.argv[1], encoding='utf8').read()
m = '/*V10-TESTS*/'
assert t.count(m) == 1
tag = js.strip().split('\n')[0]
assert tag.startswith('// 16') and tag not in t, 'section exists or bad tag: ' + tag
io.open(f, 'w', encoding='utf8').write(t.replace(m, js.rstrip('\n') + '\n' + m))
print('added', tag)
