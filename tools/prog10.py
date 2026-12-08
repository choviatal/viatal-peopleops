"""Add one row to the status table in V010-PROGRESS.md. Usage: python3 tools/prog.py "<note>" "<state>" "<what was done>" """
import io, sys
f = '/home/claude/peopleops/V010-PROGRESS.md'
t = io.open(f, encoding='utf8').read()
row = '| %s | %s | %s |\n' % (sys.argv[1], sys.argv[2], sys.argv[3])
io.open(f, 'w', encoding='utf8').write(t.rstrip('\n') + '\n' + row)
print('logged', sys.argv[1])
