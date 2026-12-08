"""v0.6 note 5: any booking that makes sense to repeat can repeat every day, every week or every 2 weeks.
1:1s keep their series (weekly, every 2 weeks, with a topic); every other repeat lives in S.reps."""
from patchlib import rep, after, before, region, done

rep('engine-week.js', "  E.describeBlock = function (S, b) {\n", "  E.validBlock = validBlock;\n  E.describeBlock = function (S, b) {\n", tag='export validBlock')

before('engine-v6.js', "  /*V6-RULES*/", r"""  /* ---------- Note 5: any booking can repeat: every day, every week, every 2 weeks ---------- */
  /* one-offs: decisions, people's own requests, events and fixed meetings */
  var NO_REPEAT = { interview: 1, probation: 1, pay: 1, retain: 1, mediate: 1, grieve: 1, union: 1, prep: 1, diag: 1, mand: 1, event: 1, fix: 1, paycheck: 1, heads: 1, cont: 1, recog: 1, review: 1, promo: 1 };
  E.canRepeat = function (b) { return !!b && !NO_REPEAT[b.t]; };
  E.EVERY = { d: 'Every day', 1: 'Every week', 2: 'Every 2 weeks' };
  function sig(b) { return [b.t, b.pid || '', b.task || '', b.dept || '', b.skill || '', b.how || '', b.loc || '', (b.pids || []).slice().sort().join('+')].join('|'); }
  E.blockSig = sig;
  function clean(b) { var c = copy(b); delete c.series; delete c.span; delete c.rep; delete c.short; delete c.done; if (c.topic && c.topic.k !== 'dash') delete c.topic; return c; }
  E.repeatOf = function (S, b) { return b && b.rep ? (S.reps || []).filter(function (r) { return r.id === b.rep; })[0] || null : null; };
  /* how a block repeats now: 0 (once), 'd', 1 or 2 */
  E.repeatEvery = function (S, b) {
    if (!b) return 0;
    var sr = b.series ? (S.series || []).filter(function (x) { return x.id === b.series; })[0] : null; if (sr) return sr.every;
    var r = E.repeatOf(S, b); return r ? r.every : 0;
  };
  E.stopRepeat = function (S, id) { S.reps = (S.reps || []).filter(function (r) { return r.id !== id; }); S.cal.forEach(function (c) { if (c && c.rep === id) delete c.rep; }); };
  E.stopRepeatAt = function (S, at) {
    var b = S.cal[E.headOf(S, at)]; if (!b) return;
    if (b.series) E.stopSeries(S, b.series);
    if (b.rep) E.stopRepeat(S, b.rep);
  };
  /* the permanent reasons a repeat ends: the person left, the practice is learned, the team or branch is gone */
  function ended(S, b) {
    var gone = function (id) { var p = S.people[id]; return !p || p.status === 'gone'; };
    if (b.pid && gone(b.pid)) return (S.people[b.pid] ? S.people[b.pid].name : 'They') + ' left';
    if (b.t === 'coffee' && (b.pids || []).filter(function (id) { return !gone(id); }).length < 2) return 'fewer than two of the group are still here';
    if (b.t === 'learn' && S.practices[b.skill].tier >= 2) return D.SKILL[b.skill].practice.en + ' is learned';
    if (b.t === 'embed' && S.practices[b.skill].tier >= 3) return D.SKILL[b.skill].practice.en + ' is embedded';
    if (b.t === 'walk' && !S.depts[b.dept]) return 'that team is gone';
    if ((b.t === 'visit' || b.t === 'rollout') && !S.branch) return 'there is no branch';
    if (b.t === 'rollout' && E.rolled(S, b.skill, b.loc)) return 'it is rolled out';
    return '';
  }
  /* put one copy in [lo, hi): first the wanted block, then any free one after it, wrapping round */
  function placeOne(S, r, want, lo, hi) {
    var b = copy(r.b); b.rep = r.id; var s = sig(b), i, k, j, n = hi - lo;
    for (i = lo; i < hi; i++) { var c = S.cal[i]; if (c && c.t !== 'cont' && (!c.rep || c.rep === r.id) && !c.series && sig(c) === s) { c.rep = r.id; return i; } }
    if (!E.validBlock(S, b)) return -2;
    var map = E.slotMap(S, b);
    for (var pass = 0; pass < 2; pass++) for (k = 0; k < n; k++) {
      j = lo + (want - lo + k + n) % n;
      if (map[j] !== (pass ? 'busy' : 'free') || S.cal[j] || E.canPlace(S, b, j).err) continue;
      if (E.setBlock(S, j, b)) return j;
    }
    return -1;
  }
  /* days: which days of this week to fill (all five, or from a given day on) */
  function placeRep(S, r, fromDay) {
    var label = E.describeBlock(S, r.b).label, miss = 0, put = 0;
    if (r.every === 'd') {
      for (var d = fromDay || 0; d < 5; d++) { var at = placeOne(S, r, d * 4 + (r.slot % 4), d * 4, d * 4 + 4); if (at >= 0) put++; else if (d * 4 + 3 >= E.minIndex(S)) miss++; }
    } else { var a1 = placeOne(S, r, r.slot, 0, 20); if (a1 >= 0) put++; else miss++; }
    if (miss && !fromDay) log(S, 'info', 'No room this week for ' + label + (r.every === 'd' ? ' on ' + miss + ' day' + (miss > 1 ? 's' : '') : '') + '.', { ic: D.BLOCK_IC[r.b.t] || 'cal' });
    return put;
  };
  E.placeRepeats = function (S) {
    (S.reps || []).slice().forEach(function (r) {
      if (r.b.t === 'coffee') r.b.pids = (r.b.pids || []).filter(function (id) { return S.people[id] && S.people[id].status !== 'gone'; });
      var why = ended(S, r.b);
      if (why) { E.stopRepeat(S, r.id); log(S, 'info', E.describeBlock(S, r.b).label + ' no longer repeats: ' + why + '.', { ic: D.BLOCK_IC[r.b.t] || 'cal' }); return; }
      if (r.every !== 'd' && (S.week - r.from) % r.every !== 0) return;
      placeRep(S, r, 0);
    });
  };
  /* set how the block at `at` repeats. A 1:1 every week or every 2 weeks stays a series (it keeps its topic). */
  E.addRepeat = function (S, at, every) {
    var hd = E.headOf(S, at), b = S.cal[hd];
    if (!b || !E.canRepeat(b)) return { err: 'This kind of block cannot repeat' };
    every = every === 'd' ? 'd' : every === 2 ? 2 : 1;
    E.stopRepeatAt(S, hd);
    if (b.t === 'one' && every !== 'd') { var sr = E.addSeries(S, b.pid, every, hd, b.topic || null); b.series = sr.id; return { ok: true, series: sr, more: 0 }; }
    S.reps = S.reps || [];
    var r = { id: 'r' + (++S.seq), b: clean(b), every: every, slot: hd, from: S.week };
    S.reps.push(r); b.rep = r.id;
    /* every day starts now: the rest of this week fills straight away */
    var more = every === 'd' ? placeRep(S, r, Math.floor(hd / 4) + 1) : 0;
    return { ok: true, rep: r, more: more };
  };
  var planMore5 = E.planMore;
  E.planMore = function (S) { planMore5(S); E.placeRepeats(S); };

""", tag='n5 rules')

# block window: one control for how it repeats
rep('ui-cal.js', """+ (sr ? '<dt>Repeats</dt><dd>' + (sr.every === 2 ? 'Every 2 weeks' : 'Every week') + '</dd>' : '') + '</dl>' +
      (lock ? '<p class="small muted">This block stays where it is.</p>' : '');
    var foot = (sr ? '<button class="btn" data-act="seriesStop" data-id="' + sr.id + '">Stop repeating</button>' : '') + '<span class="top-gap"></span>' + (lock ? '' :""",
    """+ '</dl>' +
      (lock ? '<p class="small muted">This block stays where it is.</p>' : '') +
      (!lock && E.canRepeat(b) ? (function () { var ev = E.repeatEvery(S, b); return '<h4 class="rep-h">' + ico(IC.repeat || IC.cal, 14) + ' Repeat</h4><div class="seg rep-seg">' + [['0', 'Once'], ['d', 'Every day'], ['1', 'Every week'], ['2', 'Every 2 weeks']].map(function (x) { return '<button data-act="blockRepeat" data-i="' + d.i + '" data-v="' + x[0] + '" aria-pressed="' + (String(ev) === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' + (ev === 'd' ? '<p class="small muted">Same time Monday to Friday. A day with no free block is skipped.</p>' : ''); })() : '');
    var foot = '<span class="top-gap"></span>' + (lock ? '' :""", tag='block window repeat')
rep('ui-cal.js', "  U.ACT.blockCopy = function (d) { var S = U.state, b = S.cal[+d.i]; if (!b) return; var c = JSON.parse(JSON.stringify(b)); delete c.series; delete c.span; UI.dlg = null; startPlace(c, null, 1); };",
    "  U.ACT.blockCopy = function (d) { var S = U.state, b = S.cal[+d.i]; if (!b) return; var c = JSON.parse(JSON.stringify(b)); delete c.series; delete c.span; delete c.rep; UI.dlg = null; startPlace(c, null, 1); };", tag='blockCopy')

# 1:1 options: every day as well
rep('ui-cal.js', "[[0, 'Once'], [1, 'Every week'], [2, 'Every 2 weeks']].map(function (x) { return '<button data-act=\"pickSet\" data-f=\"every\"", "[[0, 'Once'], ['d', 'Every day'], [1, 'Every week'], [2, 'Every 2 weeks']].map(function (x) { return '<button data-act=\"pickSet\" data-f=\"every\"", tag='1:1 often')
rep('ui-cal.js', "    if (then.series && hb && hb.t === 'one') { var sr = E.addSeries(S, hb.pid, then.series, at, hb.topic || null); hb.series = sr.id; }",
    "    if (then.series && hb && hb.t === 'one') { if (then.series === 'd') { var rr = E.addRepeat(S, at, 'd'); if (rr.more) toast('Booked, and on ' + rr.more + ' more day' + (rr.more > 1 ? 's' : '') + ' this week.'); } else { var sr = E.addSeries(S, hb.pid, then.series, at, hb.topic || null); hb.series = sr.id; } }", tag='afterPut daily')

# the side list shows every repeat
region('ui-cal.js', "  function seriesHtml(S) {", "  function backlogWhy(S, x) {", r"""  function seriesHtml(S) {
    var list = (S.series || []).filter(function (x) { return S.people[x.pid]; }), reps = S.reps || [];
    if (!list.length && !reps.length) return '';
    var rows = list.map(function (x) { var p = S.people[x.pid]; return '<div class="sr-row">' + h.avatar(p) + '<span><b>1:1 with ' + esc(p.name) + '</b><small>' + (x.every === 2 ? 'Every 2 weeks' : 'Every week') + ' · ' + esc(slotName(x.slot)) + (x.topic ? ' · ' + esc(x.topic.label) : '') + '</small></span><button class="icon-btn" data-act="seriesStop" data-id="' + x.id + '" data-tip="Stop repeating" aria-label="Stop repeating">' + ico(IC.trash, 15) + '</button></div>'; }).join('') +
      reps.map(function (r) { return '<div class="sr-row rep"><span class="hic">' + ico(IC[D.BLOCK_IC[r.b.t]] || IC.cal, 16) + '</span><span><b>' + esc(E.describeBlock(S, r.b).label) + '</b><small>' + E.EVERY[r.every] + ' · ' + esc(r.every === 'd' ? D.SLOTS[r.slot % 4] : slotName(r.slot)) + '</small></span><button class="icon-btn" data-act="repStop" data-id="' + r.id + '" data-tip="Stop repeating" aria-label="Stop repeating">' + ico(IC.trash, 15) + '</button></div>'; }).join('');
    return '<h3>Repeating <span>' + (list.length + reps.length) + '</span></h3>' + rows;
  }
""", tag='seriesHtml')

before('ui-v6.js', "  /*V6-UI*/", r"""  /* ---------- Note 5: set how a block repeats, from its own window ---------- */
  IC.repeat = IC.repeat || '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 014-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 01-4 4H4"/>';
  U.ACT.blockRepeat = function (d) {
    var S = U.state, i = +d.i;
    if (d.v === '0') { E.stopRepeatAt(S, i); toast('It no longer repeats. This week stays as it is.'); }
    else {
      var r = E.addRepeat(S, i, d.v === 'd' ? 'd' : +d.v); if (r.err) { toast(r.err); return; }
      toast(d.v === 'd' ? 'Every day' + (r.more ? ': on ' + r.more + ' more day' + (r.more > 1 ? 's' : '') + ' this week' : '') + '.' : 'Repeats ' + E.EVERY[d.v].toLowerCase() + ' from next week.');
    }
    save(); render();
  };
  U.ACT.repStop = function (d) { E.stopRepeat(U.state, d.id); toast('It no longer repeats. This week stays as it is.'); save(); render(); };
  /* editing a repeating block changes the repeat too */
  var book5 = U.book;
  U.book = function (b, opt) {
    var S = U.state, P = UI.pick, at = P && P.edit && P.i != null ? E.headOf(S, P.i) : null, old = at != null ? S.cal[at] : null, r = old ? E.repeatOf(S, old) : null;
    book5(b, opt);
    if (r && S.cal[at] && !S.cal[at].rep && E.canRepeat(S.cal[at])) { var c = JSON.parse(JSON.stringify(S.cal[at])); delete c.rep; delete c.span; delete c.series; r.b = c; S.cal[at].rep = r.id; }
  };
  var afterRender5 = U.afterRender;
  U.afterRender = function () {
    if (afterRender5) afterRender5();
    var S = U.state; if (!S || UI.tab !== 'calendar') return;
    document.querySelectorAll('.cal-grid [data-act=slot]').forEach(function (el) { var b = S.cal[+el.getAttribute('data-i')]; if (b && (b.rep || b.series)) el.classList.add('rpt'); });
  };

""", tag='n5 ui')
rep('ui-cal.js', "    book(b, { at: P.i, place: P.i == null, then: then });", "    U.book(b, { at: P.i, place: P.i == null, then: then });", tag='finish via U.book')
done()
