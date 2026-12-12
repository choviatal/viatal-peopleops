/* Writes docs/THEORY-ENGINE.md from the theory registry (src/theory-registry.js) and the weights in the rules (E.THEORY, E.W13, E.LEAD13).
   Run: node scripts/theory-doc.js          writes the file
        node scripts/theory-doc.js check    exits 1 if the file on disk is out of date (test/theory.js runs this) */
'use strict';
var fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
var E = require('../test/baseline.js').E, D = require('../src/data.js'), REG = require('../src/theory-registry.js');
var LENS = { time: 'Lens 1 Time', deleg: 'Lens 2 Delegation', judge: 'Lens 3 Diagnosis', dev: 'Lens 4 Developing people', rel: 'Lens 5 Relationships', fair: 'Lens 6 Fair process' };
function flat(o, pre) { var out = []; Object.keys(o).forEach(function (k) { var v = o[k], n = (pre ? pre + '.' : '') + k; if (v && typeof v === 'object') out = out.concat(flat(v, n)); else out.push([n, v]); }); return out; }
function build() {
  var L = ['# People Ops: the hidden people engine (v0.13)', '',
    'This file is written by `node scripts/theory-doc.js` from `src/theory-registry.js` and the weights in `src/engine-theory.js`. Do not edit it by hand: a test fails when it is out of date.', '',
    'Nothing in this file is shown to a player, a tester or a report reader. The game shows the results as plain facts inside the six existing lenses; theory names live in the source and in this file only.', ''];
  Object.keys(E.THEORY).forEach(function (id) {
    var T = E.THEORY[id], R = REG[id];
    L.push('## ' + id + ' ' + R.name + (T.deferred ? ' (deferred)' : ''), '', '**Source:** ' + R.source, '', R.plain, '');
    if (T.deferred) { L.push(R.notes, ''); return; }
    L.push('**Formula**', ''); R.formula.forEach(function (f) { L.push('- `' + f + '`'); });
    L.push('', '**Variables on a person or the game:** ' + R.variables.map(function (v) { return '`' + v + '`'; }).join(', '), '', '**In the code:** ' + R.code.map(function (v) { return '`' + v + '`'; }).join(', '), '',
      '**Shows up in:** ' + T.lenses.map(function (l) { return LENS[l]; }).join(', '), '');
    R.facts.forEach(function (f) { L.push('- ' + f); });
    L.push('', R.notes, '', '**Weights (final values)**', '', '| Weight | Value |', '|---|---|');
    flat(T.weights).forEach(function (w) { L.push('| `' + id + '.' + w[0] + '` | ' + w[1] + ' |'); });
    L.push('');
  });
  if (E.W13.ORG) {
    L.push('## Departments and desks (v0.13.1)', '', 'Not a theory of its own: the rules for a second head in a department and for how many desks an office holds. Crowding itself is part of T4 (the unmet need for space: `T4.crowd1`, `T4.crowd2`, `T4.crowdStep`).', '', '| Weight | Value |', '|---|---|');
    flat(E.W13.ORG).forEach(function (w) { L.push('| `ORG.' + w[0] + '` | ' + w[1] + ' |'); });
    L.push('', '`limit`: desks may reach this many times the office capacity (24 to 30, 38 to 47, 60 to 75). `twoAlign`, `twoUnc`: what two heads in one department cost each week (alignment points, uncertainty points). `passed*`: what the head already there feels when a second head is opened. `tie`: how the two heads start with each other.', '');
  }
  L.push('## Lead times', '', 'Paid when ordered; working, and costing upkeep, from the ready week. No lead time is above ' + E.LEAD13.max + ' weeks.', '', '| What | Weeks |', '|---|---|');
  Object.keys(E.LEAD13.up).forEach(function (k) { L.push('| ' + D.UPGRADE[k].en + ' | ' + E.LEAD13.up[k] + ' |'); });
  Object.keys(E.LEAD13.office).forEach(function (k) { L.push('| Office move to ' + D.OFFICES[k].en + ' | ' + E.LEAD13.office[k] + ' |'); });
  L.push('| New branch | ' + E.LEAD13.branch + ' |', '| Hire, staff | ' + E.LEAD13.hire.staff.join(' to ').replace(/^(\d+) to \1$/, '$1') + ' |', '| Hire, senior | ' + E.LEAD13.hire.senior.join(' to ') + ' |', '| Hire, manager | ' + E.LEAD13.hire.manager.join(' to ') + ' |',
    '| Let go with notice | ' + E.LEAD13.letGoNotice + ' (or leaves now; for cause, the same week) |', '');
  return L.join('\n');
}
var file = path.join(ROOT, 'docs', 'THEORY-ENGINE.md'), text = build();
if (process.argv[2] === 'check') { var cur = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''; if (cur !== text) { console.error('docs/THEORY-ENGINE.md is out of date: run node scripts/theory-doc.js'); process.exit(1); } console.log('docs/THEORY-ENGINE.md is up to date'); }
else if (require.main === module) { fs.writeFileSync(file, text); console.log('wrote docs/THEORY-ENGINE.md, ' + text.split('\n').length + ' lines'); }
module.exports = { build: build, file: file };
