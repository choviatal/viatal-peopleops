/* People Ops v0.4 - screens, part 2: booking (what, who, when), placing on the calendar, drag and drop, Calendar. */
(function () {
  'use strict';
  var D = window.PO_DATA, E = window.PO, U = window.PO_UI, UI = U.UI, h = U.h, IC = U.IC;
  var esc = h.esc, baht = h.baht, full = h.full, pc = h.pc, unit = h.unit, dots = h.dots, meter = h.meter, dlg = h.dlg, toast = h.toast, save = h.save, slotName = h.slotName, ico = h.ico;
  function render() { U.render(); }

  /* ---------- placing a block ---------- */
  function needsTime(S, b) { return E.blockPeople(S, b).length > 0 || b.t === 'interview'; }
  function windowNote(S, b) {
    if (b.t !== 'review' && b.t !== 'promo') return '';
    var p = S.people[b.pid], l = E.locOf(S, p); if (E.inWindow(S, l)) return '';
    var w = E.nextWindow(S, l);
    return 'Outside the review period' + (w ? ' (next: weeks ' + w[0] + ' to ' + w[1] + ')' : '') + ': ' + (b.t === 'review' ? 'it will read as a sign that something is wrong.' : 'word gets round and they will expect an answer within 8 weeks.');
  }
  /* a skip-level chat can sting the manager in between */
  function skipNote(S, b) {
    if (b.t !== 'one' && b.t !== 'coffee') return '';
    var ms = [];
    E.blockPeople(S, b).forEach(function (id) { var m = E.skipRisk(S, S.people[id]); if (m && ms.indexOf(m.name) < 0 && E.blockPeople(S, b).indexOf(m.id) < 0) ms.push(m.name); });
    return ms.length ? 'Skip-level: ' + ms.join(' and ') + ' may notice you went over their head. How they take it depends on who they are.' : '';
  }
  /* started on the Calendar: pick the time in place. Started anywhere else: a calendar window opens on top, and you stay where you were. */
  function startPlace(b, from, n, then) {
    var modal = UI.tab !== 'calendar';
    UI.place = { b: b, from: from == null ? null : from, left: n || 1, modal: modal, then: then || null }; UI.pick = null;
    UI.dlg = modal ? { type: 'placeAt' } : null; render();
    if (!modal) { var el = document.querySelector('.place-bar'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }
  }
  /* what follows a booking: a 1:1 that repeats becomes a series; a payroll check shows what it found */
  function afterPut(S, at, then) {
    if (!then) return;
    var hb = S.cal[at];
    if (then.series && hb && hb.t === 'one') { if (then.series === 'd') { var rr = E.addRepeat(S, at, 'd'); if (rr.more) toast('Booked, and on ' + rr.more + ' more day' + (rr.more > 1 ? 's' : '') + ' this week.'); } else { var sr = E.addSeries(S, hb.pid, then.series, at, hb.topic || null); hb.series = sr.id; } }
    if (then.pay) { E.payCheck(S); UI.dlg = { type: 'payroll' }; }
    if (then.heads && then.heads.length) {
      var free = false; for (var fi = E.minIndex(S); fi < at; fi++) if (!S.cal[fi]) free = true;
      if (!free) { toast('No free block before the session for the heads-up. You go in unannounced.'); return; }
      var hb2 = { t: 'heads', pid: then.heads[0], before: at }; if (then.heads.length > 1) hb2.pids = then.heads.slice(1);
      startPlace(hb2, null, 1); toast('Now the heads-up: pick a time before the session.');
    }
  }
  U.startPlace = startPlace;
  function putAt(S, b, i) {
    var chk = E.canPlace(S, b, i);
    if (chk.err) { toast(chk.err); return false; }
    if (!E.setBlock(S, i, b)) { toast(E.spanOf(b) === 2 ? 'A double block needs two free blocks in the same half of the day' : 'That time is not free'); return false; }
    var at = E.spanOf(b) === 2 ? i - (i % 2) : i;
    toast('Booked: ' + E.describeBlock(S, b).label + ' (' + slotName(at) + ')' + (chk.warn ? '. ' + chk.warn + '.' : ''));
    return true;
  }
  /* book from anywhere. With a time: put it there. Started outside the Calendar, or with someone else involved: you pick the time on the Calendar. */
  function book(b, opt) {
    var S = U.state; opt = opt || {};
    if (opt.at != null) { if (putAt(S, b, opt.at)) { UI.dlg = null; UI.pick = null; afterPut(S, E.spanOf(b) === 2 ? opt.at - (opt.at % 2) : opt.at, opt.then); } save(); render(); return; }
    if (opt.place || opt.then || needsTime(S, b) || UI.tab !== 'calendar') { startPlace(b, null, opt.n || 1, opt.then); return; }
    var n = opt.n || 1, at = [];
    for (var i = 0; i < n; i++) { var idx = E.addBlock(S, b); if (idx >= 0) at.push(slotName(idx)); }
    toast(at.length ? 'Booked: ' + E.describeBlock(S, b).label + ' (' + at.join(', ') + ')' : b.t === 'prep' ? E.prepWhyNot(S, b) : 'No free block left this week');
    UI.dlg = null; UI.pick = null; save(); render();
  }
  U.book = book;
  U.ACT.book = function (d) {
    var b = { t: d.t };
    ['pid', 'pid2', 'skill', 'dept', 'cid', 'item', 'task', 'how', 'loc'].forEach(function (k) { if (d[k]) b[k] = d[k]; });
    if (d.t === 'diag') b.id = d.id;
    if (d.t === 'fix') b.n = +d.n;
    if (d.grant != null) b.grant = d.grant === '1'; if (d.counter != null) b.counter = d.counter === '1';
    book(b, { n: +d.n || 1 });
  };
  U.ACT.placeCancel = function () { if (UI.dlg && UI.dlg.type === 'placeAt') UI.dlg = null; UI.place = null; render(); };
  U.ACT.slot = function (d) {
    var S = U.state, i = +d.i, P = UI.place, cur = S.cal[i];
    if (P) {
      if (i < E.minIndex(S)) return;
      if (P.from != null) {
        var r = E.moveBlock(S, P.from, i);
        if (r.err) { toast(r.err); return; }
        toast('Moved' + (r.warn ? '. ' + r.warn + '.' : '.') + (S.phase === 'run' && (P.b.pid || P.b.pids) ? ' Short notice: some people mind.' : ''));
        UI.place = null; if (UI.dlg && UI.dlg.type === 'placeAt') UI.dlg = null; save(); render(); return;
      }
      if (E.spanOf(P.b) === 1 && cur) { toast('That time is taken. Tap a free one.'); return; }
      if (putAt(S, P.left > 1 ? JSON.parse(JSON.stringify(P.b)) : P.b, i)) {
        P.left = (P.left || 1) - 1;
        if (P.left <= 0) { UI.place = null; if (UI.dlg && UI.dlg.type === 'placeAt') UI.dlg = null; }
        afterPut(S, E.spanOf(P.b) === 2 ? i - (i % 2) : i, P.then);
      }
      save(); render(); return;
    }
    if (i < E.minIndex(S) || (cur && cur.t === 'event')) return;
    i = E.headOf(S, i); cur = S.cal[i];
    if (cur && cur.t === 'mand') { toast('Fixed by a ' + E.mandSource(cur) + ': you can move it, not cancel it. Tap its new time.'); startPlace(cur, i); return; }
    if (cur) { UI.dlg = { type: 'block', i: i }; render(); return; }
    UI.pick = { i: i, step: 'what', k: null, grp: 'direct' }; UI.dlg = { type: 'pick' }; render();
  };
  /* ---------- a block you booked: edit, copy, move, remove ---------- */
  var NO_COPY = { interview: 1, fix: 1, paycheck: 1, prep: 1, pay: 1, retain: 1, probation: 1, grieve: 1 }, NO_EDIT = { fix: 1, paycheck: 1, prep: 1, pay: 1, retain: 1, probation: 1, grieve: 1, mediate: 1, union: 1, diag: 1 };
  U.dialogs.block = function (S, d) {
    var b = S.cal[d.i]; if (!b) return '';
    var ds = E.describeBlock(S, b), names = E.blockPeople(S, b).map(function (id) { return S.people[id].name; }), sr = b.series ? (S.series || []).filter(function (x) { return x.id === b.series; })[0] : null, lock = E.fixedAt(S, d.i);
    var body = '<div class="blk-info"><span class="hic">' + ico(IC[U.blockIc ? U.blockIc(b) : D.BLOCK_IC[b.t]] || IC.cal, 18) + '</span><div><b>' + esc(ds.label) + '</b><small>' + esc(D.BLOCK_TYPES[ds.type] ? D.BLOCK_TYPES[ds.type].en : '') + (E.spanOf(b) === 2 ? ' · double block' : '') + '</small></div></div>' +
      '<dl class="kv">' + (names.length ? '<dt>With</dt><dd>' + esc(names.join(', ')) + '</dd>' : '') + (b.topic ? '<dt>About</dt><dd>' + esc(b.topic.label) + '</dd>' : '') + '</dl>' +
      (lock ? '<p class="small muted">This block stays where it is.</p>' : '') +
      (!lock && E.canRepeat(b) ? (function () { var ev = E.repeatEvery(S, b); return '<h4 class="rep-h">' + ico(IC.repeat || IC.cal, 14) + ' Repeat</h4><div class="seg rep-seg">' + [['0', 'Once'], ['d', 'Every day'], ['1', 'Every week'], ['2', 'Every 2 weeks']].map(function (x) { return '<button data-act="blockRepeat" data-i="' + d.i + '" data-v="' + x[0] + '" aria-pressed="' + (String(ev) === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' + (ev === 'd' ? '<p class="small muted">Same time Monday to Friday. A day with no free block is skipped.</p>' : ''); })() : '');
    var foot = '<span class="top-gap"></span>' + (lock ? '' :
      (NO_EDIT[b.t] ? '' : '<button class="btn" data-act="blockEdit" data-i="' + d.i + '" data-ic="pen">Edit</button>') + (NO_COPY[b.t] ? '' : '<button class="btn" data-act="blockCopy" data-i="' + d.i + '" data-ic="copy" data-tip="One copy. Ctrl+C copies it as often as you like.">Copy</button>') +
      '<button class="btn" data-act="moveFrom" data-i="' + d.i + '" data-ic="move">Move</button><button class="btn danger" data-act="blockRemove" data-i="' + d.i + '" data-ic="trash">Remove</button>');
    return dlg(slotName(d.i), '', body, foot);
  };
  U.ACT.blockRemove = function (d) { var S = U.state; E.setBlock(S, +d.i, null); UI.dlg = null; save(); render(); };
  U.ACT.blockCopy = function (d) { var S = U.state, b = S.cal[+d.i]; if (!b) return; var c = JSON.parse(JSON.stringify(b)); delete c.series; delete c.span; delete c.rep; UI.dlg = null; startPlace(c, null, 1); };
  U.ACT.blockEdit = function (d) {
    var S = U.state, i = +d.i, b = S.cal[i]; if (!b) return;
    var P = { i: i, step: 'what', k: null, grp: 'direct', edit: true };
    if (b.t === 'one') { var sr = b.series ? (S.series || []).filter(function (x) { return x.id === b.series; })[0] : null; P.k = 'one'; P.pid = b.pid; P.skip = b.skip || null; P.opts = 1; P.topic = b.topic || null; P.every = sr ? sr.every : 0; P.hadSeries = !!sr; P.step = 'topic'; }
    else if (b.t === 'coach') { P.k = 'coach'; P.pid = b.pid; P.step = 'detail'; }
    else if (b.t === 'coffee') { P.k = 'coffee'; P.pids = (b.pids || []).slice(); P.step = 'who'; }
    else if (b.t === 'recog' || b.t === 'review' || b.t === 'promo') { P.k = b.t; P.step = 'who'; }
    else if (b.t === 'walk' || b.t === 'learn' || b.t === 'train' || b.t === 'embed') { P.k = b.t; P.step = 'detail'; }
    UI.pick = P; UI.dlg = { type: 'pick' }; render();
  };
  U.ACT.seriesStop = function (d) { E.stopSeries(U.state, d.id); UI.dlg = null; toast('The 1:1 no longer repeats'); save(); render(); };
  U.ACT.addAny = function () { UI.pick = { i: null, step: 'what', k: null, grp: 'direct' }; UI.dlg = { type: 'pick' }; render(); };
  U.dialogs.mand = function (S, d) {
    var b = S.cal[d.i]; if (!b || b.t !== 'mand') return '';
    var src = E.mandSource(b);
    return dlg(E.mandLabel(S, b), slotName(d.i) + ' · fixed by a ' + src, '<p>This block is on your calendar because you enforce the ' + src + '. You can move it to another time this week. You cannot cancel it.</p><p class="small muted">To remove it for good, switch the ' + src + ' off in Company Hub. If an event takes this time, the block moves to your next free time. If the week ends without it, people notice.</p>',
      '<button class="btn" data-act="tab" data-tab="company-hub" data-sub="' + (src === 'policy' ? 'policies' : 'practices') + '">Open Company Hub</button><button class="btn primary" data-act="moveFrom" data-i="' + d.i + '">Move it…</button>');
  };
  U.ACT.moveFrom = function (d) { var S = U.state, i = +d.i; if (S.cal[i]) startPlace(S.cal[i], i); };

  /* ---------- the booking steps: what, who, details ---------- */
  function picks(S) {
    return [
      { grp: 'Own work', type: 'own', items: D.CEO_TASKS.map(function (ct) { return { k: 'own:' + ct.id, label: ct.name, sub: 'Needs ' + ct.need + ' a week', ic: 'brief' }; }).concat((S.legacy9 ? [] : D.OWN_FREE10 || []).map(function (f) { return { k: 'own:' + f.id, label: f.name, sub: 'No weekly need', ic: 'brief' }; })).concat(S.diag.filter(function (x) { return !x.done && x.owner === 'ceo'; }).map(function (x) { return { k: 'diag:' + x.id, label: 'Dig into a problem', sub: E.diagTitle(x), ic: 'search' }; })) },
      { grp: 'For yourself', type: 'self', items: [{ k: 'learn', label: 'Learn', sub: 'A practice, or your own skill', ic: 'book' }, { k: 'relax', label: 'Relax', sub: 'Lowers your stress', ic: 'smile' }] },
      { grp: 'Care', type: 'care', items: [{ k: 'one', label: '1:1', sub: 'One person', ic: 'one' }, { k: 'coffee', label: 'Coffee chat', sub: '2 to 8 people', ic: 'coffee' }, { k: 'walk', label: 'Walk the floor', sub: 'A whole team', ic: 'walk' }, { k: 'recog', label: 'Recognise', sub: 'Morale', ic: 'recog' }].concat(S.branch ? [{ k: 'visit', label: 'Visit the branch', sub: 'Double block', ic: 'pin' }] : []) },
      { grp: 'Develop', type: 'develop', items: [{ k: 'coach', label: 'Coach', sub: 'Grow one skill', ic: 'coach' }, { k: 'review', label: 'Performance review', sub: 'How they really do', ic: 'review' }, { k: 'promo', label: 'Promotion review', sub: 'Before a manager seat', ic: 'promo' }] },
      { grp: 'Organisation', type: 'org', items: [{ k: 'townhall', label: 'Town hall', sub: 'Double block', ic: 'mega' }, { k: 'embed', label: 'Embed a practice', sub: S.branch ? 'Into policy, or at the branch' : 'Into policy', ic: 'pen' }] }
    ];
  }
  /* v0.5: what a manager can do for you, below your direct reports */
  var ORDERABLE = { coach: 1, recog: 1, review: 1, promo: 1 };
  function isSkip(S, pid) { return !!(S.people[pid] && E.skipRisk(S, S.people[pid])); }
  function skipChoice(S, P, pids) {
    var ms = E.skipMgrs(S, pids); if (!ms.length) return '';
    var names = ms.map(function (id) { return S.people[id].name.split(' ')[0]; }).join(' and ');
    var canSend = pids.every(function (id) { return isSkip(S, id); });
    /* v0.6: the heads-up takes one block before the session. With the time already set, it has to exist. */
    var noTell = P.i == null ? '' : P.i <= E.minIndex(S) ? 'Too early in the week: there is no block before this one.' : !E.freeBefore(S, P.i) ? 'No free block before this time.' : '';
    if (noTell && P.skip === 'tell') P.skip = 'alone';
    var cur = P.skip || 'alone';
    var opts = [['alone', 'user', 'Go alone', '1 block. ' + names + ' may notice.'], ['tell', 'chat', 'Tell ' + names + ' first', P.i == null ? '2 blocks: one before the session. Pick a time with a free block before it.' : '2 blocks: one before the session. No surprise, and you learn everything.'],
      ['with', 'people', 'Bring ' + names, '1 block. No upset, but you learn far less.'], ['send', 'send', 'Send ' + names, 'No block. You get only what comes back.']];
    return '<h4>Below your direct reports</h4><div class="skip-grid">' + opts.map(function (o) {
      var why = o[0] === 'send' && !canSend ? 'Only when everyone picked sits below a manager.' : o[0] === 'tell' && noTell ? noTell : '';
      return '<button class="skipc' + (cur === o[0] ? ' on' : '') + '" data-act="pickSet" data-f="skip" data-v="' + o[0] + '"' + (why ? ' disabled' : '') + '>' + ico(IC[o[1]], 18) + '<b>' + esc(o[2]) + '</b><small>' + esc(why || o[3]) + '</small></button>';
    }).join('') + '</div>';
  }
  function sendMgr(S, P) {
    var ids = P.k === 'one' ? [P.pid] : P.pids.slice(), by = {}, errs = [], ok = [];
    ids.forEach(function (id) { var m = E.skipRisk(S, S.people[id]); if (m) (by[m.id] = by[m.id] || []).push(id); });
    Object.keys(by).forEach(function (mid) { var r = E.order(S, P.k, by[mid][0], P.k === 'coffee' ? { pids: by[mid] } : null); if (r.err) errs.push(r.err); else ok.push(S.people[mid].name); });
    toast(ok.length ? 'Asked ' + ok.join(' and ') + '. No block of yours.' : errs[0] || 'Nobody to send');
    if (ok.length) { UI.pick = null; UI.dlg = null; }
    save(); render();
  }
  var NEED_WHO = { one: 1, recog: 1, review: 1, promo: 1, coach: 1, coffee: 1 };
  var NEED_DETAIL = { coach: 1, learn: 1, train: 1, walk: 1, interview: 1, embed: 1, rollout: 1 };
  var TITLE = { one: '1:1', recog: 'Recognise', review: 'Performance review', promo: 'Promotion review', coach: 'Coach', learn: 'Learn', train: 'Learn', walk: 'Walk the floor', interview: 'Interview', embed: 'Embed a practice', rollout: 'Embed a practice', townhall: 'Town hall', visit: 'Visit the branch', coffee: 'Coffee chat', relax: 'Relax' };
  function blockOf(P) {
    var k = P.k;
    if (k.indexOf('own:') === 0) return { t: 'own', task: k.slice(4) };
    if (k.indexOf('diag:') === 0) return { t: 'diag', id: k.slice(5) };
    if (k === 'coffee') { var cb = { t: 'coffee', pids: (P.pids || []).slice() }; if (P.skip === 'with') cb.skip = 'with'; return cb; }
    if (k === 'townhall' || k === 'visit' || k === 'relax') return { t: k };
    if (k === 'one') { var ob = { t: 'one', pid: P.pid }; if (P.topic) ob.topic = { k: P.topic.k, v: P.topic.v, label: P.topic.label }; if (P.skip === 'with') { var wm0 = E.skipRisk(U.state, U.state.people[P.pid]); if (wm0) { ob.skip = 'with'; ob.pid2 = wm0.id; } } return ob; }
    if (k === 'recog' || k === 'review' || k === 'promo') return { t: k, pid: P.pid };
    if (k === 'coach') return { t: 'coach', pid: P.pid, skill: P.skill };
    if (k === 'walk') return { t: 'walk', dept: P.dept };
    if (k === 'learn') return { t: 'learn', skill: P.skill, how: P.how };
    if (k === 'train' || k === 'embed') return { t: k, skill: P.skill };
    if (k === 'rollout') return { t: 'rollout', skill: P.skill, loc: 'br1' };
    if (k === 'interview') return { t: 'interview', cid: P.cid };
    return null;
  }
  function finish() {
    var S = U.state, P = UI.pick, b = blockOf(P); if (!b) return;
    if ((P.k === 'one' || P.k === 'coffee') && P.skip === 'send') { sendMgr(S, P); return; }
    if (!P.confirmed && windowNote(S, b)) { P.step = 'confirm'; render(); return; }
    if (P.k === 'one' && !P.every && P.hadSeries) { var old = E.seriesFor(S, P.pid); if (old) E.stopSeries(S, old.id); }
    var then = P.k === 'one' && P.every ? { series: P.every } : null;
    if ((P.k === 'one' || P.k === 'coffee') && P.skip === 'tell') { var hm = E.skipMgrs(S, P.k === 'one' ? [P.pid] : P.pids); if (hm.length) { then = then || {}; then.heads = hm; } }
    U.book(b, { at: P.i, place: P.i == null, then: then });
  }
  function nextStep() {
    var P = UI.pick, k = P.k, S0 = U.state;
    if (k === 'coffee') { if (!P.ready) { P.pids = P.pids || []; P.step = 'who'; render(); return; } if (!P.skipOk && E.skipMgrs(S0, P.pids).length) { P.step = 'skip'; render(); return; } finish(); return; }
    if (NEED_WHO[k] && !P.pid) { P.step = 'who'; render(); return; }
    /* a 1:1 books with defaults; the options screen shows when asked for, or below your direct reports */
    if (k === 'one' && !P.topicOk && (P.opts || P.edit || isSkip(S0, P.pid))) { P.step = 'topic'; render(); return; }
    if (k === 'coach' && !P.skill) { P.step = 'detail'; render(); return; }
    if (k === 'learn' && !P.skill) { P.step = 'detail'; render(); return; }
    if (k === 'learn' && !P.how) { P.step = 'how'; render(); return; }
    if (k === 'train' && !P.skill) { P.step = 'detail'; render(); return; }
    if (k === 'walk' && !P.dept) { P.step = 'detail'; render(); return; }
    if (k === 'interview' && !P.cid) { P.step = 'detail'; render(); return; }
    if ((k === 'embed' || k === 'rollout') && !P.skill) { P.step = 'detail'; render(); return; }
    finish();
  }
  U.ACT.pickAct = function (d) { var P = UI.pick; P.k = d.k; P.pids = []; P.ready = false; P.pid = P.pid && NEED_WHO[d.k] ? P.pid : null; P.skill = null; P.how = null; P.dept = null; P.cid = null; P.confirmed = false; P.topic = null; P.topicOk = false; P.every = 0; P.skip = null; P.skipOk = false; P.by = 'me'; P.opts = 0; nextStep(); };
  U.ACT.pickSet = function (d) { UI.pick[d.f] = isNaN(+d.v) ? d.v : +d.v; render(); };
  U.ACT.pickTopic = function (d) { var P = UI.pick; P.topic = d.k ? { k: d.k, v: d.k === 'log' ? +d.v : d.v, label: d.label } : null; render(); };
  U.ACT.pickTopicOk = function () { UI.pick.topicOk = true; nextStep(); };
  U.ACT.oneAsk = function (d) { UI.pick = { i: null, step: 'topic', k: 'one', pid: d.pid, fixedPid: true, direct: true, grp: 'direct', every: 0, opts: d.opts === '1' || isSkip(U.state, d.pid) ? (d.opts === '1' ? 1 : 0) : 0 }; if (d.opts !== '1' && !isSkip(U.state, d.pid)) { UI.pick.topicOk = true; finish(); return; } UI.dlg = { type: 'pick' }; render(); };
  U.ACT.pickSkipOk = function () { UI.pick.skipOk = true; nextStep(); };
  U.ACT.pickKind = function (d) { var P = UI.pick; P.k = d.k; P.skill = null; P.how = null; P.step = 'detail'; render(); };
  U.ACT.pickWho = function (d) {
    var P = UI.pick;
    if (P.k === 'coffee') { var i = P.pids.indexOf(d.id); if (i >= 0) P.pids.splice(i, 1); else if (P.pids.length < E.COFFEE_MAX) P.pids.push(d.id); else toast('Eight people at most'); render(); return; }
    if (P.by === 'mgr' && ORDERABLE[P.k]) {
      var S1 = U.state, ro = E.order(S1, P.k, d.id); if (ro.err) { toast(ro.err); return; }
      toast('Asked ' + S1.people[ro.order.mgr].name + '. It happens this week, with no block of yours.'); UI.pick = null; UI.dlg = null; save(); render(); return;
    }
    P.pid = d.id; nextStep();
  };
  U.ACT.pickMulti = function () { var P = UI.pick; if (P.pids.length < 2) return; P.ready = true; nextStep(); };
  U.ACT.pickVal = function (d) { UI.pick[d.f] = d.v; nextStep(); };
  U.ACT.pickGrp = function (d) { UI.pick.grp = d.v; render(); };
  U.ACT.pickOk = function () { UI.pick.confirmed = true; finish(); };
  U.ACT.pickBack = function () {
    var P = UI.pick;
    if (P.step === 'skip') { P.step = 'who'; P.ready = false; P.skipOk = false; render(); return; }
    if (P.step === 'topic') { P.topicOk = false; if (P.fixedPid || P.edit) { UI.dlg = P.edit ? { type: 'block', i: P.i } : null; UI.pick = null; render(); return; } P.step = 'who'; P.pid = null; render(); return; }
    if (P.step === 'confirm') { P.step = NEED_DETAIL[P.k] ? 'detail' : 'who'; if (P.k === 'coach') P.skill = null; else P.pid = P.fixedPid ? P.pid : null; }
    else if (P.step === 'how') { P.step = 'detail'; P.skill = null; P.how = null; }
    else if (P.step === 'detail' && P.k === 'coach' && !P.fixedPid) { P.step = 'who'; P.pid = null; P.skill = null; }
    else { P.step = 'what'; P.k = null; P.pid = null; P.skill = null; P.pids = []; P.ready = false; }
    if (P.step === 'what' && P.direct) { UI.dlg = null; UI.pick = null; }
    render();
  };
  U.ACT.pickClear = function () { var S = U.state, P = UI.pick; if (P && P.i != null) E.setBlock(S, P.i, null); UI.pick = null; UI.dlg = null; save(); render(); };
  U.ACT.coachAsk = function (d) { UI.pick = { i: null, step: 'detail', k: 'coach', pid: d.pid, fixedPid: true, direct: true, grp: 'direct' }; UI.dlg = { type: 'pick' }; render(); };
  U.ACT.learnAsk = function (d) { UI.pick = { i: null, step: 'how', k: 'learn', skill: d.skill, direct: true, grp: 'direct' }; UI.dlg = { type: 'pick' }; render(); };
  U.ACT.pickBacklog = function (d) {
    var S = U.state, x = S.backlog.filter(function (y) { return y.id === d.id; })[0]; if (!x) return;
    if (x.kind === 'payroll') { UI.pick = null; UI.dlg = { type: 'payroll' }; render(); return; }
    if (x.kind === 'pay' || x.kind === 'retention') { UI.dlg = { type: 'choice', id: x.id, i: UI.pick ? UI.pick.i : null }; render(); return; }
    book(E.backlogBlock(S, x), { at: UI.pick ? UI.pick.i : null });
  };
  U.ACT.pickPrep = function (d) { book({ t: 'prep', item: d.id }, { at: UI.pick ? UI.pick.i : null }); };

  function row(act, attrs, left, title, sub, right, cls) {
    return '<button class="row' + (cls ? ' ' + cls : '') + '" data-act="' + act + '" ' + attrs + '>' + (left || '') + '<span class="row-m"><b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + (right ? '<span class="row-r">' + right + '</span>' : '') + '</button>';
  }
  function coachSkills(S, p) {
    var ids = [], q = E.posOf(S, p);
    if (q) q.tasks.forEach(function (t) { if (ids.indexOf(t.skill) < 0) ids.push(t.skill); });
    D.SKILLS.forEach(function (s) { if ((s.cat === 'lead' || p.skills[s.id]) && ids.indexOf(s.id) < 0) ids.push(s.id); });
    return ids;
  }
  function whoStep(S, P) {
    var dr = E.directReports(S).map(function (p) { return p.id; }), byMgr = ORDERABLE[P.k] && P.by === 'mgr', grp = P.grp || 'direct';
    if (byMgr && grp === 'direct') grp = h.units()[0];
    var top = '';
    if (ORDERABLE[P.k]) top += '<div class="seg small io" style="margin-bottom:8px">' + [['me', 'I do it', 'user'], ['mgr', 'Their manager does it', 'send']].map(function (x) { return '<button data-act="pickSet" data-f="by" data-v="' + x[0] + '" data-ic="' + x[2] + '" aria-pressed="' + ((P.by || 'me') === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      (byMgr ? '<p class="small muted" style="margin:0 0 8px">No block of yours. It uses the manager\'s skill and adds to their load. One order per manager a week.</p>' : '');
    if (P.k === 'one') top += '<button class="chip opt-chip' + (P.opts ? ' on' : '') + '" data-act="pickSet" data-f="opts" data-v="' + (P.opts ? 0 : 1) + '" style="margin-bottom:8px">' + ico(IC.refresh, 13) + ' Set a topic or make it repeat</button>';
    var seg = '<div class="seg small" style="margin-bottom:10px">' + (byMgr ? [] : [['direct', 'Your direct reports']]).concat(h.units().map(function (u) { return [u, unit(u).en]; })).map(function (x) { return '<button data-act="pickGrp" data-v="' + x[0] + '" aria-pressed="' + (grp === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>';
    var list = E.people(S).filter(function (p) { return E.working(p) && (grp === 'direct' ? dr.indexOf(p.id) >= 0 : p.dept === grp) && (!byMgr || dr.indexOf(p.id) < 0); }).sort(function (a, b) { return b.lvl - a.lvl; });
    var multi = P.k === 'coffee', skipK = P.k === 'one' || multi;
    var rows = list.map(function (p) {
      var busyNow = P.i != null && p.busy && p.busy.indexOf(P.i) >= 0, on = multi && P.pids.indexOf(p.id) >= 0, sm = skipK || byMgr ? E.skipRisk(S, p) : null, taken = byMgr && E.canOrder(S, P.k, p.id).err;
      var right = byMgr ? (taken ? '<span class="pill mixed">Manager busy with an order</span>' : '<span class="pill good" data-ic="send">' + esc(sm ? sm.name.split(' ')[0] : '') + ' does it</span>')
        : (multi ? '<span class="chk' + (on ? ' on' : '') + '">' + (on ? '✓' : '') + '</span>' : '') + (P.i != null ? '<span class="pill ' + (busyNow ? 'mixed' : 'good') + '">' + (busyNow ? 'Busy then' : 'Free then') + '</span>' : '');
      return row('pickWho', 'data-id="' + p.id + '"', h.avatar(p), esc(p.name), esc(E.posOf(S, p).title) + ' · ' + esc(unit(p.dept).en) + (sm && !byMgr ? ' · <span class="warn-t">below ' + esc(sm.name.split(' ')[0]) + '</span>' : ''), right, on ? 'sel' : '');
    }).join('') || '<div class="empty">Nobody here.</div>';
    if (multi) rows += '</div><p class="small muted coffee-n" style="margin-top:8px">2 to 8 people, any team (<b>' + P.pids.length + '</b> picked). ' + (P.pids.length > 4 ? '<span class="warn-t">Above four you learn less about each person.</span> ' : 'Above four you learn less about each person. ') + 'Teammates left out may mind.</p><div>';
    return top + seg + '<div class="rows">' + rows + '</div>';
  }
  /* the 1:1 screen: the skip-level choice when it applies, and the options only when asked for */
  function topicStep(S, P) {
    var skip = skipChoice(S, P, [P.pid]), open = P.opts || P.edit || !skip;
    return skip + (open ? topicCore(S, P) : '<button class="chip opt-chip" data-act="pickSet" data-f="opts" data-v="1" style="margin-top:12px">' + ico(IC.refresh, 13) + ' Set a topic or make it repeat</button>');
  }
  function detailStep(S, P) {
    var k = P.k, seg = '';
    if (k === 'learn' || k === 'train') seg = [['learn', 'A company practice', 'book'], ['train', 'One of my own skills', 'dumbbell']];
    if ((k === 'embed' || k === 'rollout') && S.branch) seg = [['embed', 'Write into policy', 'pen'], ['rollout', 'Roll out at the branch', 'rocket']];
    return (seg ? '<div class="seg small io" style="margin-bottom:10px">' + seg.map(function (x) { return '<button data-act="pickKind" data-k="' + x[0] + '" data-ic="' + x[2] + '" aria-pressed="' + (k === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' : '') + detailCore(S, P);
  }
  function topicCore(S, P) {
    var p = S.people[P.pid], tp = E.topicsFor(S, p), cur = P.topic, ev = P.every || 0;
    function on(k, v) { return !!cur && cur.k === k && String(cur.v) === String(v); }
    function trow(x, icon) { return '<button class="row' + (on(x.k, x.v) ? ' sel' : '') + '" data-act="pickTopic" data-k="' + x.k + '" data-v="' + x.v + '" data-label="' + esc(x.label) + '"><span class="f-ic f-' + (x.tone || 'info') + '">' + ico(IC[icon] || IC.info, 15) + '</span><span class="row-m"><b>' + esc(x.label) + '</b></span></button>'; }
    var often = '<h4>How often</h4><div class="seg">' + [[0, 'Once'], ['d', 'Every day'], [1, 'Every week'], [2, 'Every 2 weeks']].map(function (x) { return '<button data-act="pickSet" data-f="every" data-v="' + x[0] + '" aria-pressed="' + (ev === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
    var mkk = D.MARKET_KEYS || [];
    function tchips(list) { return '<div class="chips topic-chips">' + list.map(function (x) { return '<button class="chip' + (on('dash', x.v) ? ' on' : '') + '" data-act="pickTopic" data-k="dash" data-v="' + x.v + '" data-label="' + esc(x.label) + '">' + esc(x.label) + '</button>'; }).join('') + '</div>'; }
    var dash = '<h4>A figure from the dashboard</h4>' + tchips(tp.dash.filter(function (x) { return mkk.indexOf(x.v) < 0; })) + '<h4>The market, outside your control</h4>' + tchips(tp.dash.filter(function (x) { return mkk.indexOf(x.v) >= 0; }));
    var own = tp.own.length ? '<h4>About ' + esc(p.name.split(' ')[0]) + '</h4><div class="rows">' + tp.own.map(function (x) { return trow(x, x.tone === 'bad' ? 'warn' : 'check'); }).join('') + '</div>' : '';
    var team = tp.team.length ? '<h4>In their team</h4><div class="rows">' + tp.team.map(function (x) { return trow(x, x.tone === 'bad' ? 'warn' : 'people'); }).join('') + '</div>' : '';
    var evs = tp.events.length ? '<h4>A recent event</h4><div class="rows">' + tp.events.map(function (x) { return trow(x, 'flag'); }).join('') + '</div>' : '';
    var grow = '<button class="row' + (on('grow', 'grow') ? ' sel' : '') + '" data-act="pickTopic" data-k="grow" data-v="grow" data-label="Develop yourself"><span class="f-ic">' + ico(IC.review, 15) + '</span><span class="row-m"><b>Develop yourself</b><small>Ask them to take their own growth in hand. They may, or may not.</small></span></button>';
    if (U.one13) return U.one13(S, P, p, tp, often);   /* v0.13.1: the 1:1 window is laid out in ui-people13.js */
    return often + '<h4>Talk about</h4><div class="rows"><button class="row' + (!cur ? ' sel' : '') + '" data-act="pickTopic" data-k=""><span class="f-ic">' + ico(IC.one, 15) + '</span><span class="row-m"><b>Nothing special</b><small>Trust, and you learn who they are</small></span></button>' + grow + '</div>' + (U.topics13 ? U.topics13(S, P, p) : '') + dash + own + team + evs;
  }
  function detailCore(S, P) {
    var k = P.k, c = S.people.ceo;
    if (k === 'coach') {
      var p = S.people[P.pid];
      return '<div class="rows">' + coachSkills(S, p).map(function (id) { var need = 0, q = E.posOf(S, p); if (q) q.tasks.forEach(function (t) { if (t.skill === id) need = Math.max(need, t.req); }); return row('pickVal', 'data-f="skill" data-v="' + id + '"', '', esc(D.SKILL[id].en) + ' <span class="th">' + esc(D.SKILL[id].th) + '</span>', need ? 'Their seat needs level ' + need : (D.SKILL[id].cat === 'lead' ? 'Grooms them for a manager seat' : ''), dots(E.sk(p, id), need)); }).join('') + '</div>';
    }
    if (k === 'learn') {
      var ls = D.SKILLS.filter(function (s) { return S.practices[s.id].tier === 1; });
      return '<div class="rows">' + (ls.map(function (s) { var en = E.enablerFor(S, s.id), pr = S.practices[s.id]; return row('pickVal', 'data-f="skill" data-v="' + s.id + '"', '', esc(s.practice.en) + ' <span class="th">' + esc(s.en) + '</span>', esc(s.practice.fx), (pr.learn > 0 ? '<span class="pill mixed">' + Math.round(pr.learn * 100) + '% learned</span> ' : '') + (en ? '<span class="pill good">' + esc(en.name) + ' can teach</span>' : '<span class="pill">Course only</span>')); }).join('') || '<div class="empty">Every practice is already Trained or Embedded.</div>') + '</div>';
    }
    if (k === 'train') {
      var cs = D.SKILLS.filter(function (s) { return s.cat !== 'func' || c.skills[s.id]; });
      return '<div class="rows">' + cs.map(function (s) { return row('pickVal', 'data-f="skill" data-v="' + s.id + '"', '', esc(s.en) + ' <span class="th">' + esc(s.th) + '</span>', '', dots(E.sk(c, s.id))); }).join('') + '</div>';
    }
    if (k === 'walk') {
      if (E.walkTargets && E.walkWhole(S)) return '<div class="rows">' + E.walkTargets(S).map(function (t) { return row('pickVal', 'data-f="dept" data-v="' + t.dept + '"', ico(IC.walk || IC.people, 16), esc(t.en), t.dept === 'all' ? 'One walk sees every team while the office is small' : 'Your branch', ''); }).join('') + '</div>';
      return '<div class="rows">' + D.DEPT_ORDER.map(function (u) { var al = S.depts[u].align; return row('pickVal', 'data-f="dept" data-v="' + u + '"', '<span class="grp-dot" style="background:' + unit(u).color + '"></span>', esc(unit(u).en) + ' <span class="th">' + esc(unit(u).th) + '</span>', E.deptMembers(S, u).length + ' people', 'Alignment ' + Math.round(al) + ' ' + meter(al, al >= 55 ? 'good' : al >= 40 ? 'warn' : 'bad')); }).join('') + '</div>' + (S.branch ? '<p class="small muted" style="margin-top:8px">The branch is too far to walk through: book a branch visit instead.</p>' : '');
    }
    if (k === 'interview') {
      return '<p class="small muted">Interview quality right now: <b>' + D.TIERS[E.tierOf(S, 'tal')].en + '</b>.</p><div class="rows">' + (S.cands.map(function (x) { var q = S.pos[x.forPos]; return row('pickVal', 'data-f="cid" data-v="' + x.id + '"', h.avatar(x.person), esc(x.person.name), 'for ' + esc(q ? q.title : '') + ' · asks ' + full(x.ask), x.interviewed ? '<span class="pill good">Interviewed</span>' : '<span class="pill unk">Not yet</span>'); }).join('') || '<div class="empty">There are no candidates right now.</div>') + '</div>';
    }
    if (k === 'embed') {
      var es = D.SKILLS.filter(function (s) { return S.practices[s.id].tier === 2 && E.tierOf(S, s.id) === 2; });
      return '<div class="rows">' + (es.map(function (s) { var pr = S.practices[s.id]; return row('pickVal', 'data-f="skill" data-v="' + s.id + '"', '', esc(s.practice.en), esc(s.practice.fx), Math.round(pr.embed * D.EMBED_BLOCKS) + ' of ' + D.EMBED_BLOCKS + ' blocks'); }).join('') || '<div class="empty">Nothing is at full Trained level yet. It needs a practice you have learned and someone in the company who holds the skill.</div>') + '</div>';
    }
    if (k === 'rollout') {
      var rs = D.SKILLS.filter(function (s) { return S.practices[s.id].tier === 2 && !E.rolled(S, s.id, 'br1'); });
      return '<div class="rows">' + (rs.map(function (s) { return row('pickVal', 'data-f="skill" data-v="' + s.id + '"', '', esc(s.practice.en), esc(s.practice.fx), Math.round((S.locs.br1.roll[s.id] || 0) * 2) + ' of 2 blocks'); }).join('') || '<div class="empty">Nothing to roll out. Embedded practices already apply at the branch.</div>') + '</div>';
    }
    return '';
  }
  function howStep(S, P) {
    var s = D.SKILL[P.skill], pr = S.practices[P.skill], en = E.enablerFor(S, P.skill);
    var cards = ['peer', 'online', 'onsite'].map(function (how) {
      var L = D.LEARN[how], left = Math.max(1, Math.ceil((1 - pr.learn) * L.blocks - 1e-6)), cost = E.courseCost(S, how), paid = pr.paid && pr.paid[how], off = how === 'peer' && !en;
      return '<button class="how' + (off ? ' off' : '') + '" data-act="pickVal" data-f="how" data-v="' + how + '"' + (off ? ' disabled' : '') + '><b>' + esc(L.en) + '</b><span class="th">' + esc(L.th) + '</span>' +
        '<span class="how-n">' + (how === 'peer' ? 'Free' : paid ? 'Already paid' : full(cost)) + '</span><small>' + left + ' more block' + (left > 1 ? 's' : '') + ' of your time (' + L.blocks + ' in all)</small>' +
        '<small>' + (how === 'peer' ? (en ? 'Teacher: ' + esc(en.name) + '. ' : 'Nobody holds ' + esc(s.en) + ' at level 3' + (s.also ? ' with ' + esc(D.SKILL[s.also].en) + ' at level 2' : '') + ' yet. ') : '') + esc(L.note) + '</small></button>';
    }).join('');
    return '<p><b>' + esc(s.practice.en) + '</b> <span class="th">' + esc(s.practice.th) + '</span>: ' + esc(s.practice.fx) + '</p>' + (pr.learn > 0 ? '<div class="small muted" style="margin-bottom:8px">Learned so far ' + meter(pr.learn * 100, 'good') + ' ' + Math.round(pr.learn * 100) + '%</div>' : '') +
      '<div class="how-grid">' + cards + '</div>' +
      '<div class="note">' + (en ? 'Once Trained it works at full strength, because ' + esc(en.name) + ' holds the skill.' : 'Learned by course alone it works at <b>half strength</b> until someone in the company holds ' + esc(s.en) + ' at level 3. Hire them or coach someone up.') + ' Course fees are paid when the first block happens. Each choice books one block: book again for the next.</div>';
  }
  U.dialogs.pick = function (S) {
    var P = UI.pick; if (!P) return '';
    var cur = P.i != null ? S.cal[P.i] : null, step = P.step, body = '', foot = '', title = P.i != null ? slotName(P.i) : 'Book your time';
    var trail = '<div class="trail"><span class="' + (step === 'what' ? 'on' : 'done') + '">1 What</span><i>›</i><span class="' + (step === 'what' ? '' : 'on') + '">2 ' + (NEED_WHO[P.k] && step === 'who' ? 'Who' : 'Details') + '</span><i>›</i><span>3 ' + (P.i != null ? 'Done' : 'When') + '</span></div>';
    if (step === 'what') {
      var grid = picks(S).map(function (g) {
        return '<h4>' + g.grp + '</h4><div class="pick-grid">' + g.items.map(function (it) { return '<button class="pick" style="border-left-color:' + D.BLOCK_TYPES[g.type].color + '" data-act="pickAct" data-k="' + it.k + '">' + ico(IC[it.ic] || IC.cal, 17) + '<span>' + esc(it.label) + '<small>' + esc(it.sub) + '</small></span></button>'; }).join('') + '</div>';
      }).join('');
      var bl = S.backlog.filter(function (x) { return x.kind !== 'support' && !(E.ASK13 && E.ASK13[x.kind]); }).map(function (x) { return '<button class="pick" style="border-left-color:var(--gap)" data-act="pickBacklog" data-id="' + x.id + '">' + ico(IC.clock, 17) + '<span>' + esc(E.backlogTitle(S, x)) + '<small>Due week ' + x.due + '</small></span></button>'; }).join('');
      var evs = S.inbox.filter(function (x) { return !x.done && x.mode !== 'skip' && E.prepCount(S, x) < 2; }).map(function (x) { return '<button class="pick" style="border-left-color:var(--gap)" data-act="pickPrep" data-id="' + x.id + '">' + ico(IC.review, 17) + '<span>Prepare: ' + esc(D.EVENT[x.ev].title) + '<small>Better odds</small></span></button>'; }).join('');
      body = trail + (bl || evs ? '<h4>Waiting on you</h4><div class="pick-grid">' + bl + evs + '</div>' : '') + (P.i == null && U.presetsHtml ? U.presetsHtml(S) : '') + grid;
      foot = '<button class="btn" data-act="closeDlg">Cancel</button>';
      return dlg(title, cur ? 'Replace: ' + esc(E.describeBlock(S, cur).label) : '', body, foot, true);
    }
    var back = '<button class="btn" data-act="pickBack">‹ Back</button><button class="btn" data-act="closeDlg">Cancel</button>';
    var name = TITLE[P.k] || 'Book', who = P.pid && S.people[P.pid] ? S.people[P.pid].name : '';
    var sendL = P.skip === 'send' ? 'Send the manager' : (P.i != null ? 'Book it' : 'Pick the time');
    if (step === 'topic') return dlg('1:1 with ' + esc(who), P.skip === 'send' ? 'No block of yours' : P.i != null ? esc(slotName(P.i)) : 'Then you pick the time', trail + topicStep(S, P), back + '<button class="btn primary" data-act="pickTopicOk"' + (P.skip === 'send' ? ' data-ic="send"' : '') + '>' + sendL + '</button>', true);
    if (step === 'skip') return dlg('Coffee chat', P.pids.length + ' people', trail + skipChoice(S, P, P.pids), back + '<button class="btn primary" data-act="pickSkipOk"' + (P.skip === 'send' ? ' data-ic="send"' : '') + '>' + sendL + '</button>', true);
    if (step === 'who') return dlg(name + ': with whom?', P.i != null ? esc(slotName(P.i)) : 'Then you pick the time', trail + whoStep(S, P), back + (P.k === 'coffee' ? '<button class="btn primary" data-act="pickMulti"' + (P.pids.length >= 2 ? '' : ' disabled') + '>Continue with ' + P.pids.length + '</button>' : ''), true);
    if (step === 'detail') {
      var sub = { coach: 'Coach ' + esc(who) + ' on which skill?', learn: 'Which practice?', train: 'Which of your own skills?', walk: 'Which team?', interview: 'Which candidate?', embed: 'Which practice goes into policy?', rollout: 'Which practice goes to the branch?' }[P.k];
      return dlg(name, sub, trail + detailStep(S, P), back, true);
    }
    if (step === 'how') return dlg('Learn: how?', 'Three ways to learn a practice', trail + howStep(S, P), back, true);
    if (step === 'confirm') {
      var b = blockOf(P);
      return dlg(name + ': ' + who, 'Before you book it', '<div class="note bad">' + esc(windowNote(S, b)) + '</div><p class="small muted">Inside the review period the same conversation raises no eyebrows.</p>',
        '<button class="btn" data-act="pickBack">‹ Back</button><button class="btn primary" data-act="pickOk">Book it anyway</button>');
    }
    return '';
  };

  /* ---------- pay talk and retention talk: decide before you walk in ---------- */
  U.dialogs.choice = function (S, d) {
    var x = S.backlog.filter(function (y) { return y.id === d.id; })[0]; if (!x) return '';
    var p = S.people[x.pid], gap = E.payGap(S, p);
    var body = x.kind === 'pay'
      ? '<p>' + esc(p.name) + ' earns ' + full(p.salary) + ' a month. With benefits counted, their package is ' + (gap < 0 ? pc(-gap) + ' under' : pc(gap) + ' over') + ' the market for the seat. Decide before you walk in.</p>'
      : '<p>' + esc(p.name) + ' has resigned. A counter-offer of 12% makes staying far more likely, and costs ' + full(p.salary * .12) + ' a month. Without one it rests on how much they trust you.</p>';
    var a = x.kind === 'pay' ? ['grant', 'Grant an 8% raise', 'Decline and explain'] : ['counter', 'Talk with a counter-offer', 'Talk without one'];
    return dlg(E.backlogTitle(S, x), 'One block. Next you pick the time.', body,
      '<button class="btn" data-act="choiceDo" data-id="' + x.id + '" data-v="0">' + a[2] + '</button><button class="btn primary" data-act="choiceDo" data-id="' + x.id + '" data-v="1">' + a[1] + '</button>');
  };
  U.ACT.choiceDo = function (d) {
    var S = U.state, x = S.backlog.filter(function (y) { return y.id === d.id; })[0]; if (!x) { UI.dlg = null; render(); return; }
    book(E.backlogBlock(S, x, { grant: d.v === '1', counter: d.v === '1' }), { at: UI.dlg.i });
  };
  U.ACT.blSchedule = function (d) {
    var S = U.state, x = S.backlog.filter(function (y) { return y.id === d.id; })[0]; if (!x) return;
    if (x.kind === 'payroll') { UI.dlg = { type: 'payroll' }; render(); return; }
    if (x.kind === 'pay' || x.kind === 'retention') { UI.dlg = { type: 'choice', id: x.id, i: null }; render(); return; }
    if (x.kind === 'support') return;
    var n = x.kind === 'union' ? Math.max(1, x.blocks - x.done - E.backlogPlanned(S, x)) : 1;
    book(E.backlogBlock(S, x), { n: n });
  };
  U.ACT.saveTpl = function () { E.saveTemplate(U.state); toast('Saved as your standing week. One-off items and fixed blocks are not kept.'); save(); render(); };
  U.ACT.clearWeek = function () { E.clearWeek(U.state); save(); render(); };
  U.ACT.evMode = function (d) {
    var S = U.state, sel = document.getElementById('del-' + d.item), it = S.inbox.filter(function (x) { return x.id === d.item; })[0], withP = d.mode === 'delegate' || d.mode === 'bundle';
    E.respondEvent(S, d.item, d.mode, withP ? (sel ? sel.value : ((d.mode === 'delegate' ? E.delegates(S, it) : U.companions(S, it))[0] || {}).id) : null); save(); render();
  };
  U.CHG.evDel = function (v, d) { E.respondEvent(U.state, d.item, d.mode, v); save(); render(); };

  /* ---------- the week grid: the Calendar page and the booking window both draw it ---------- */
  function gridHtml(S, P) {
    var min = E.minIndex(S), map = P ? E.slotMap(S, P.b, P.from) : null, pds = P ? E.describeBlock(S, P.b) : null, moving = P && P.from != null, pspan = P ? E.spanOf(P.b) : 1;
    var grid = '<div class="cal-grid' + (P ? ' placing' : '') + '"><span></span>' + D.DAYS.map(function (d, i) { return '<span class="dh' + (S.phase === 'run' && i === S.day ? ' now' : '') + '">' + d + '</span>'; }).join('');
    for (var s = 0; s < 4; s++) {
      grid += '<span class="th-t">' + D.SLOTS[s] + '</span>';
      for (var d = 0; d < 5; d++) {
        var i = d * 4 + s, b = S.cal[i], ds = E.describeBlock(S, b), past = i < min, hd = E.headOf(S, i), hb = S.cal[hd], lock = past || (b && b.t === 'event'), cont = b && b.t === 'cont';
        var cls = 'blk ' + ds.type + (past ? ' past' : '') + (cont ? ' cont' : '') + (b && !cont && E.spanOf(b) === 2 ? ' dbl' : '') + (String(ds.label).length > 34 ? ' t-xl' : String(ds.label).length > 22 ? ' t-l' : ''), label = esc(ds.label), sub = esc(b ? ds.sub : (past ? '' : '+ add')), dis = lock, bi = b && !cont ? (U.blockIc ? U.blockIc(b) : D.BLOCK_IC[b.t]) : null;
        if (P) {
          var st = map[i]; dis = false;
          if (moving && hd === P.from) { cls += ' pl-src'; sub = 'Moving this'; dis = true; }
          else if (st === 'past' || st === 'no') { cls += ' pl-no'; dis = true; if (!b && st === 'no') { label = 'Not available'; sub = ''; } }
          else if (st === 'taken' || (b && !moving)) { cls += ' pl-taken'; dis = true; }
          else if (!b) { cls += ' pl-free' + (st === 'busy' ? ' pl-busy' : '') + (pspan === 2 ? (i % 2 ? ' cont' : ' dbl') : ''); label = esc(pds.label); bi = D.BLOCK_IC[P.b.t]; sub = pspan === 2 ? (i % 2 ? 'second half' : 'Tap: takes both') : st === 'busy' ? 'Busy then' : 'Tap to place'; }
          else { cls += ' pl-swap' + (st === 'busy' ? ' pl-busy' : ''); sub = 'Tap to swap' + (st === 'busy' ? ' · busy then' : ''); }
        } else if (b) {
          var cw = cont ? null : E.canPlace(S, b, i).warn;
          if (cw && !past) { cls += ' clash'; sub = 'They move their work'; }
          if (hb && hb.t === 'mand') sub = cont ? 'second half' : 'Fixed';
        }
        var drag = !P && !lock && hb && hb.t !== 'event';
        grid += '<button class="' + cls + '" data-act="slot" data-i="' + i + '"' + (dis ? ' disabled' : '') + (drag ? ' draggable="true" data-drag="cal"' : '') + ' data-drop="cal">' + (hb && hb.t === 'mand' && !cont ? '<span class="lockmark">' + ico(IC.lock, 12) + '</span>' : '') +
          (b && b.series ? '<span class="lockmark rep" data-tip="Repeats">' + ico(IC.refresh, 11) + '</span>' : '') + '<b>' + (bi && IC[bi] ? '<span class="bi">' + ico(IC[bi], 12) + '</span>' : '') + label + '</b><small>' + sub + '</small></button>';
      }
    }
    return grid + '</div>';
  }
  function placeHint(S, P) {
    var names = E.blockPeople(S, P.b).map(function (id) { return S.people[id].name; }), wn = [windowNote(S, P.b), skipNote(S, P.b)].filter(Boolean).join(' '), moving = P.from != null;
    var cand = P.b.t === 'interview' ? S.cands.filter(function (x) { return x.id === P.b.cid; })[0] : null;
    return (moving ? 'Tap the new time, or a block to swap with.' : E.spanOf(P.b) === 2 ? 'Tap a free morning or afternoon.' : 'Tap a time.') +
      (names.length ? ' Hatched: ' + esc(names.join(' and ')) + (names.length > 1 ? ' are' : ' is') + ' busy then and would move their work.' : '') + (cand ? ' Greyed: ' + esc(cand.person.name) + ' cannot make it.' : '') + (wn ? ' <span class="bad-t">' + esc(wn) + '</span>' : '');
  }
  U.dialogs.placeAt = function (S) {
    var P = UI.place; if (!P) return '';
    return dlg('Pick a time', esc(E.describeBlock(S, P.b).label) + (P.left > 1 ? ' · ' + P.left + ' to place' : ''), '<p class="small muted place-hint">' + placeHint(S, P) + '</p>' + gridHtml(S, P), '<button class="btn" data-act="placeCancel">Cancel</button>', true);
  };

  U.cal = { gridHtml: gridHtml, placeHint: placeHint, seriesHtml: function (S) { return seriesHtml(S); }, backlogWhy: function (S, x) { return backlogWhy(S, x); } };
  /* ---------- Calendar ---------- */
  U.views.calendar = function (S) {
    var c = S.people.ceo, used = S.cal.filter(Boolean).length, own = E.ownPlanned(S), P = UI.place && !UI.place.modal ? UI.place : null;
    var pds = P ? E.describeBlock(S, P.b) : null, moving = P && P.from != null, pspan = P ? E.spanOf(P.b) : 1;
    var grid = gridHtml(S, P);
    var placeBar = '';
    if (P) placeBar = '<div class="place-bar"><div><b>' + (moving ? 'Moving: ' : 'Placing: ') + esc(pds.label) + (P.left > 1 ? ' (' + P.left + ' to place)' : '') + '</b><span>' + placeHint(S, P) + '</span></div><button class="btn small" data-act="placeCancel">Cancel</button></div>';
    var legend = '<div class="legend">' + Object.keys(D.BLOCK_TYPES).map(function (k) { return '<span><i style="background:' + D.BLOCK_TYPES[k].color + '"></i>' + D.BLOCK_TYPES[k].en + '</span>'; }).join('') + '<span><i style="background:transparent;border:1px dashed var(--ink-3)"></i>Free</span></div>';
    var ownRows = D.CEO_TASKS.map(function (ct) {
      var v = S.meters[ct.meter], n = own[ct.id];
      return '<div class="own-row"><span data-tip="' + esc(ct.why) + '"><b>' + esc(ct.name) + '</b></span><span class="mono ' + (n < ct.need ? 'bad-t' : 'good-t') + '" title="Blocks planned of blocks needed, and the chance it moves forward this week">' + n + ' / ' + ct.need + '<br><span class="small muted">' + pc(E.ownOdds(S, ct, n)) + '</span></span>' + meter(v, v >= 55 ? 'good' : v >= 40 ? 'warn' : 'bad', true) +
        '<button class="btn small" data-act="book" data-t="own" data-task="' + ct.id + '">+ block</button></div>';
    }).join('');
    var evs = S.inbox.filter(function (x) { return !x.done; }).map(function (it) {
      var ev = D.EVENT[it.ev], o = it.mode === 'skip' ? null : E.eventOdds(S, it), cur = it.mode === 'attend' && it.bundle ? 'bundle' : it.mode, list = cur === 'bundle' ? U.companions(S, it) : E.delegates(S, it), who = cur === 'bundle' ? (it.extra || [])[0] : it.delegate;
      return '<div class="ev-card"><h4>' + esc(ev.title) + '</h4><p>' + esc(ev.desc) + '</p><p><b>' + D.DAYS[it.day] + ' ' + D.SLOTS[it.slot] + '</b> · ' + ev.blocks + ' block' + (ev.blocks > 1 ? 's' : '') + (ev.optional ? ' · optional' : '') + '</p><p class="muted">' + U.typeLine(ev.type) + '</p>' +
        '<div class="seg small ev-modes" style="margin-top:8px">' + [['attend', 'Go myself', 'user'], ['bundle', 'Bring someone', 'people'], ['delegate', 'Send someone', 'send'], ['skip', ev.optional ? 'Pass' : 'Nobody goes', 'ban']].map(function (m) { return '<button data-act="evMode" data-item="' + it.id + '" data-mode="' + m[0] + '" data-ic="' + m[2] + '" aria-pressed="' + (cur === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</div>' +
        (cur === 'delegate' || cur === 'bundle' ? '<div class="field" style="margin-top:8px">' + (cur === 'bundle' ? 'Who comes with you' : 'Who goes in your place') + '<select id="del-' + it.id + '" data-chg="evDel" data-item="' + it.id + '" data-mode="' + cur + '">' + list.map(function (p) { var bz = p.busy && [0, 1].some(function (k) { return k < ev.blocks && p.busy.indexOf(it.day * 4 + it.slot + k) >= 0; }); return '<option value="' + p.id + '"' + (who === p.id ? ' selected' : '') + '>' + esc(p.name) + ' · ' + esc(E.posOf(S, p).title) + (bz ? ' · busy then' : '') + '</option>'; }).join('') + '</select></div>' +
          '<p class="small muted">' + (cur === 'bundle' ? 'They learn from being there, and they count in the odds below. ' : '') + 'It adds to their load this week. If the time clashes with their own work, they move it.</p>' : '') +
        (o ? U.oddsHtml(o) + '<div class="bl-act"><button class="btn small" data-act="book" data-t="prep" data-item="' + it.id + '"' + (E.prepCount(S, it) >= 2 ? ' disabled' : '') + '>+ Prepare block</button><span class="small muted prep-n">' + Math.min(2, E.prepCount(S, it)) + ' of 2</span></div>'
          : '<div class="note bad">If nobody goes: ' + esc(E.fxText(ev.lose) || 'nothing happens') + '.</div>') + '</div>';
    }).join('') || '<div class="empty">No events this week.</div>';
    var probsSide = S.diag.filter(function (x) { return !x.done; }).map(function (x) { return '<div class="bl-card"><h4>' + esc({ revenue: 'The company is losing money', tasks: 'Too many tasks fail', people: 'Morale is falling' }[x.kind]) + '</h4><p>' + (x.clues.length ? esc(x.clues[x.clues.length - 1]) : 'You do not know why yet.') + ' ' + Math.round(x.prog * 100) + '% worked out' + (x.owner !== 'ceo' && S.people[x.owner] ? ', by ' + esc(S.people[x.owner].name) : '') + '.</p><div class="bl-act">' + (x.owner === 'ceo' ? '<button class="btn small primary" data-act="book" data-t="diag" data-id="' + x.id + '">Dig in myself</button>' : '') + '<button class="btn small" data-act="diagAsk" data-id="' + x.id + '">Assign to…</button></div></div>'; }).join('');
    var bl = U.decisionsHtml(S) + S.backlog.filter(function (x) { return x.kind !== 'support' && !(E.ASK13 && E.ASK13[x.kind]); }).sort(function (a, b2) { return a.due - b2.due; }).map(function (x) {
      var planned = E.backlogPlanned(S, x), need = x.kind === 'union' ? x.blocks - x.done : 1, due = x.due <= S.week;
      var extra = x.kind === 'union' ? U.oddsHtml(E.unionOdds(S, { done: x.done + planned, blocks: x.blocks }), 'Chance the talks settle it') : '';
      return '<div class="bl-card' + (due ? ' due' : '') + '"><h4>' + esc(E.backlogTitle(S, x)) + '</h4><p>' + backlogWhy(S, x) + '</p>' + extra + '<div class="bl-act"><span class="pill ' + (due ? 'bad' : 'mixed') + '">' + (due ? 'Due this week' : 'Due week ' + x.due) + '</span>' +
        (x.kind === 'payroll' ? '<button class="btn small primary" data-act="blSchedule" data-id="' + x.id + '">Review</button>' : planned >= need ? '<span class="pill good">On your calendar</span>' : '<button class="btn small primary" data-act="blSchedule" data-id="' + x.id + '">Book ' + (need - planned > 1 ? (need - planned) + ' blocks' : 'a block') + '</button>') + '</div></div>';
    }).join('') || '<div class="empty">Nobody is waiting on you.</div>';
    var bumped = S.bumped.length ? '<h3>Bumped by events</h3>' + S.bumped.map(function (x) { return '<div class="small muted">' + esc(slotName(x.i)) + ': ' + esc(E.describeBlock(S, x.b).label) + '</div>'; }).join('') : '';
    var w = E.nextWindow(S, 'hq'), inW = E.inWindow(S, 'hq');
    var winPill = '<span class="pill ' + (inW ? 'good' : '') + '" title="Performance and promotion reviews belong in the review period">' + (inW ? 'Review period open until week ' + w[1] : w ? 'Next review period: weeks ' + w[0] + ' to ' + w[1] : 'No review period left this year') + '</span>' + h.infoBtn('window', 'What the review period is');
    return '<div class="cal-wrap"><div class="cal-main" data-scroll="cal"><h1>Calendar</h1>' +
      '<div class="cal-head"><span class="stress">Your stress ' + meter(c.stress, h.stressCls(c.stress)) + '<b class="mono">' + Math.round(c.stress) + '</b></span><span class="pill ' + (used > 16 ? 'bad' : used > 13 ? 'mixed' : 'good') + '">' + used + ' of 20 blocks used</span>' + winPill +
      '<span class="top-gap"></span><button class="btn small primary" data-act="addAny">+ Book your time</button><button class="btn small" data-act="clearWeek">Clear week</button><button class="btn small" data-act="saveTpl" title="Recurring blocks repeat every week until you change them">Save as standing week</button></div>' + placeBar + grid + legend +
      '<div class="card" style="margin-top:16px"><h3>Your own work <span>planned / needed</span></h3>' + ownRows + '</div></div>' +
      '<aside class="cal-side" data-scroll="calside"><h3>On your calendar <span>' + S.inbox.filter(function (x) { return !x.done; }).length + '</span></h3>' + evs + (probsSide ? '<h3>Problems to work out <span>' + S.diag.filter(function (x) { return !x.done; }).length + '</span></h3>' + probsSide : '') + '<h3>People backlog <span>' + S.backlog.length + '</span></h3>' + bl + bumped + seriesHtml(S) + '</aside></div>';
  };
  /* the 1:1s that book themselves */
  function seriesHtml(S) {
    var list = (S.series || []).filter(function (x) { return S.people[x.pid]; }), reps = S.reps || [];
    if (!list.length && !reps.length) return '';
    var rows = list.map(function (x) { var p = S.people[x.pid]; return '<div class="sr-row">' + h.avatar(p) + '<span><b>1:1 with ' + esc(p.name) + '</b><small>' + (x.every === 2 ? 'Every 2 weeks' : 'Every week') + ' · ' + esc(slotName(x.slot)) + (x.topic ? ' · ' + esc(x.topic.label) : '') + '</small></span><button class="icon-btn" data-act="seriesStop" data-id="' + x.id + '" data-tip="Stop repeating" aria-label="Stop repeating">' + ico(IC.trash, 15) + '</button></div>'; }).join('') +
      reps.map(function (r) { return '<div class="sr-row rep"><span class="hic">' + ico(IC[U.blockIc ? U.blockIc(r.b) : D.BLOCK_IC[r.b.t]] || IC.cal, 16) + '</span><span><b>' + esc(E.describeBlock(S, r.b).label) + '</b><small>' + E.EVERY[r.every] + ' · ' + esc(r.every === 'd' ? D.SLOTS[r.slot % 4] : slotName(r.slot)) + '</small></span><button class="icon-btn" data-act="repStop" data-id="' + r.id + '" data-tip="Stop repeating" aria-label="Stop repeating">' + ico(IC.trash, 15) + '</button></div>'; }).join('');
    return '<h3>Repeating <span>' + (list.length + reps.length) + '</span></h3>' + rows;
  }
  function backlogWhy(S, x) {
    var p = S.people[x.pid];
    switch (x.kind) {
      case 'req1on1': return 'Needs a 1:1 block. Ignore it: trust in you drops by 10 and morale by 5.';
      case 'pay': return 'Needs a pay talk block. ' + (p ? 'Their package is ' + pc(-E.payGap(S, p)) + ' under the market. ' : '') + 'Ignore it: morale drops and they start looking.';
      case 'conflict': return 'Needs a mediation block. Until then both lose morale every week and the team drifts.';
      case 'retention': return 'Needs a retention talk block before the notice runs out, or they leave.';
      case 'grievance': return 'Needs an investigation block. Ignore it: the complainant loses heart and compliance risk rises.';
      case 'probation': return 'Needs a review block. You learn all their traits while releasing them is still cheap.';
      case 'payroll': return 'Review and approve before the week ends, or everyone is paid late.';
      case 'union': return 'Needs ' + x.blocks + ' blocks of talks. Fewer talks, worse odds. Fail or ignore it: Sales and Delivery strike for a week.';
    }
    return '';
  }

  /* ---------- drag and drop: calendar blocks and org boxes (mouse; on a phone you tap) ---------- */
  var dragCal = null;
  function clearMarks() { document.querySelectorAll('.dz-ok, .dz-busy, .dz-no, .dz-over').forEach(function (el) { el.classList.remove('dz-ok', 'dz-busy', 'dz-no', 'dz-over'); }); }
  document.addEventListener('dragstart', function (e) {
    var el = e.target.closest ? e.target.closest('[data-drag]') : null; if (!el) return;
    var S = U.state;
    try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', el.getAttribute('data-i') || el.getAttribute('data-id') || ''); } catch (err) { /* ignore */ }
    if (el.getAttribute('data-drag') === 'cal') {
      dragCal = E.headOf(S, +el.getAttribute('data-i')); var map = E.slotMap(S, S.cal[dragCal], dragCal);
      document.querySelectorAll('.blk[data-i]').forEach(function (x) { var i = +x.getAttribute('data-i'), st = map[i]; if (E.headOf(S, i) === dragCal) return; x.classList.add(st === 'past' || st === 'no' || st === 'taken' ? 'dz-no' : st === 'busy' ? 'dz-busy' : 'dz-ok'); });
    } else if (U.orgDragStart) U.orgDragStart(el.getAttribute('data-id'));
  });
  document.addEventListener('dragover', function (e) {
    var el = e.target.closest ? e.target.closest('[data-drop]') : null; if (!el) return;
    var kind = el.getAttribute('data-drop');
    if (kind === 'cal' && dragCal != null) { if (el.classList.contains('dz-no') || E.headOf(U.state, +el.getAttribute('data-i')) === dragCal) return; e.preventDefault(); }
    else if (kind === 'org' && U.orgDragging && U.orgDragging() && el.classList.contains('dz-ok')) e.preventDefault(); else return;
    if (!el.classList.contains('dz-over')) { document.querySelectorAll('.dz-over').forEach(function (x) { x.classList.remove('dz-over'); }); el.classList.add('dz-over'); }
  });
  document.addEventListener('drop', function (e) {
    var el = e.target.closest ? e.target.closest('[data-drop]') : null; if (!el) return;
    var kind = el.getAttribute('data-drop'), S = U.state;
    if (kind === 'cal' && dragCal != null) {
      e.preventDefault(); var from = dragCal, to = +el.getAttribute('data-i'); dragCal = null;
      var b = S.cal[from], r = E.moveBlock(S, from, to);
      if (r.err) toast(r.err); else toast('Moved' + (r.warn ? '. ' + r.warn + '.' : '.') + (S.phase === 'run' && b && (b.pid || b.pids) ? ' Short notice: some people mind.' : ''));
      save(); render();
    } else if (kind === 'org' && U.orgDrop) { e.preventDefault(); U.orgDrop(el.getAttribute('data-id')); }
  });
  document.addEventListener('dragend', function () { dragCal = null; clearMarks(); if (U.orgDragEnd) U.orgDragEnd(); });
})();
