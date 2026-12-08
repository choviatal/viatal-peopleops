# v0.5 stage 3: the booking flow. Fewer entries, skip-level choices, "the manager does it", 1:1 books with defaults.
from patchlib import rep, after, before, region, done

rep('engine-hub.js', "    var out = {}, min = E.minIndex(S), span = E.spanOf(b), i, k, c;\n    for (i = 0; i < 20; i++) {",
    "    var out = {}, min = E.minIndex(S), span = E.spanOf(b), i, k, c;\n    if (from != null) S._mv = 1;\n    for (i = 0; i < 20; i++) {", tag='slotmap mv on')
rep('engine-hub.js', "      else { var r = E.canPlace(S, b, i); out[i] = r.err ? 'no' : r.warn ? 'busy' : (c ? 'swap' : 'free'); }\n    }\n    return out;",
    "      else { var r = E.canPlace(S, b, i); out[i] = r.err ? 'no' : r.warn ? 'busy' : (c ? 'swap' : 'free'); }\n    }\n    delete S._mv;\n    return out;", tag='slotmap mv off')
after('engine-hub.js', "  E.canPlace = function (S, b, i) {\n    if (!b) return { ok: true };\n",
      "    if (b.t === 'heads' && b.before != null && i >= b.before) return { err: 'The heads-up has to come before the session' };\n", tag='heads before')

# a fixed block: no window, you move it straight away
rep('ui-cal.js', "    if (cur && cur.t === 'mand') { UI.dlg = { type: 'mand', i: i }; render(); return; }",
    "    if (cur && cur.t === 'mand') { toast('Fixed by a ' + E.mandSource(cur) + ': you can move it, not cancel it. Tap its new time.'); startPlace(cur, i); return; }", tag='mand click')
# what follows a booking: also the heads-up to the manager
rep('ui-cal.js', "    if (then.pay) { E.payCheck(S); UI.dlg = { type: 'payroll' }; }\n  }",
    """    if (then.pay) { E.payCheck(S); UI.dlg = { type: 'payroll' }; }
    if (then.heads && then.heads.length) {
      var free = false; for (var fi = E.minIndex(S); fi < at; fi++) if (!S.cal[fi]) free = true;
      if (!free) { toast('No free block before the session for the heads-up. You go in unannounced.'); return; }
      var hb2 = { t: 'heads', pid: then.heads[0], before: at }; if (then.heads.length > 1) hb2.pids = then.heads.slice(1);
      startPlace(hb2, null, 1); toast('Now the heads-up: pick a time before the session.');
    }
  }""", tag='afterPut heads')

region('ui-cal.js', "  function picks(S) {", "  var NEED_WHO = {", """  function picks(S) {
    return [
      { grp: 'Own work', type: 'own', items: D.CEO_TASKS.map(function (ct) { return { k: 'own:' + ct.id, label: ct.name, sub: 'Needs ' + ct.need + ' a week', ic: 'brief' }; }).concat(S.diag.filter(function (x) { return !x.done && x.owner === 'ceo'; }).map(function (x) { return { k: 'diag:' + x.id, label: 'Dig into a problem', sub: E.diagTitle(x), ic: 'search' }; })) },
      { grp: 'For yourself', type: 'self', items: [{ k: 'learn', label: 'Learn', sub: 'A practice, or your own skill', ic: 'book' }, { k: 'relax', label: 'Relax', sub: 'Lowers your stress', ic: 'smile' }] },
      { grp: 'Care', type: 'care', items: [{ k: 'one', label: '1:1', sub: 'One person', ic: 'one' }, { k: 'coffee', label: 'Coffee chat', sub: '2 to 4 people', ic: 'coffee' }, { k: 'walk', label: 'Walk the floor', sub: 'A whole team', ic: 'walk' }, { k: 'recog', label: 'Recognise', sub: 'Morale', ic: 'recog' }].concat(S.branch ? [{ k: 'visit', label: 'Visit the branch', sub: 'Double block', ic: 'pin' }] : []) },
      { grp: 'Develop', type: 'develop', items: [{ k: 'coach', label: 'Coach', sub: 'Grow one skill', ic: 'coach' }, { k: 'review', label: 'Performance review', sub: 'How they really do', ic: 'review' }, { k: 'promo', label: 'Promotion review', sub: 'Before a manager seat', ic: 'promo' }] },
      { grp: 'Organisation', type: 'org', items: [{ k: 'townhall', label: 'Town hall', sub: 'Double block', ic: 'mega' }, { k: 'embed', label: 'Embed a practice', sub: S.branch ? 'Into policy, or at the branch' : 'Into policy', ic: 'pen' }] }
    ];
  }
  /* v0.5: what a manager can do for you, below your direct reports */
  var ORDERABLE = { coach: 1, recog: 1, review: 1, promo: 1 };
  function isSkip(S, pid) { return !!(S.people[pid] && E.skipRisk(S, S.people[pid])); }
  function skipChoice(S, P, pids) {
    var ms = E.skipMgrs(S, pids); if (!ms.length) return '';
    var names = ms.map(function (id) { return S.people[id].name.split(' ')[0]; }).join(' and '), cur = P.skip || 'alone';
    var canSend = pids.every(function (id) { return isSkip(S, id); });
    var opts = [['alone', 'user', 'Go alone', '1 block. ' + names + ' may notice.'], ['tell', 'chat', 'Tell ' + names + ' first', '2 blocks. No surprise, and you learn everything.'],
      ['with', 'people', 'Bring ' + names, '1 block. No upset, but you learn far less.'], ['send', 'send', 'Send ' + names, 'No block. You get only what comes back.']];
    return '<h4>Below your direct reports</h4><div class="skip-grid">' + opts.map(function (o) {
      var off = o[0] === 'send' && !canSend;
      return '<button class="skipc' + (cur === o[0] ? ' on' : '') + '" data-act="pickSet" data-f="skip" data-v="' + o[0] + '"' + (off ? ' disabled' : '') + '>' + ico(IC[o[1]], 18) + '<b>' + esc(o[2]) + '</b><small>' + esc(off ? 'Only when everyone picked sits below a manager.' : o[3]) + '</small></button>';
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
""", tag='picks')
rep('ui-cal.js', "learn: 'Learn a practice', train: 'Train my own skill',", "learn: 'Learn', train: 'Learn',", tag='title learn')
rep('ui-cal.js', "embed: 'Write into policy', rollout: 'Roll out at the branch',", "embed: 'Embed a practice', rollout: 'Embed a practice',", tag='title embed')
rep('ui-cal.js', "    if (k === 'one') { var ob = { t: 'one', pid: P.pid }; if (P.topic) ob.topic = { k: P.topic.k, v: P.topic.v, label: P.topic.label }; return ob; }",
    "    if (k === 'one') { var ob = { t: 'one', pid: P.pid }; if (P.topic) ob.topic = { k: P.topic.k, v: P.topic.v, label: P.topic.label }; if (P.skip === 'with') { var wm0 = E.skipRisk(U.state, U.state.people[P.pid]); if (wm0) { ob.skip = 'with'; ob.pid2 = wm0.id; } } return ob; }", tag='blockOf')
rep('ui-cal.js', "    if (k === 'coffee') return { t: 'coffee', pids: (P.pids || []).slice() };", "    if (k === 'coffee') { var cb = { t: 'coffee', pids: (P.pids || []).slice() }; if (P.skip === 'with') cb.skip = 'with'; return cb; }", tag='blockOf coffee')
rep('ui-cal.js', """    var S = U.state, P = UI.pick, b = blockOf(P); if (!b) return;
    if (!P.confirmed && windowNote(S, b)) { P.step = 'confirm'; render(); return; }
    if (P.k === 'one' && !P.every && P.hadSeries) { var old = E.seriesFor(S, P.pid); if (old) E.stopSeries(S, old.id); }
    book(b, { at: P.i, place: P.i == null, then: P.k === 'one' && P.every ? { series: P.every } : null });""",
    """    var S = U.state, P = UI.pick, b = blockOf(P); if (!b) return;
    if ((P.k === 'one' || P.k === 'coffee') && P.skip === 'send') { sendMgr(S, P); return; }
    if (!P.confirmed && windowNote(S, b)) { P.step = 'confirm'; render(); return; }
    if (P.k === 'one' && !P.every && P.hadSeries) { var old = E.seriesFor(S, P.pid); if (old) E.stopSeries(S, old.id); }
    var then = P.k === 'one' && P.every ? { series: P.every } : null;
    if ((P.k === 'one' || P.k === 'coffee') && P.skip === 'tell') { var hm = E.skipMgrs(S, P.k === 'one' ? [P.pid] : P.pids); if (hm.length) { then = then || {}; then.heads = hm; } }
    book(b, { at: P.i, place: P.i == null, then: then });""", tag='finish')
rep('ui-cal.js', """    var P = UI.pick, k = P.k;
    if (k === 'coffee') { if (!P.ready) { P.pids = P.pids || []; P.step = 'who'; render(); return; } finish(); return; }
    if (NEED_WHO[k] && !P.pid) { P.step = 'who'; render(); return; }
    if (k === 'one' && !P.topicOk) { P.step = 'topic'; render(); return; }""",
    """    var P = UI.pick, k = P.k, S0 = U.state;
    if (k === 'coffee') { if (!P.ready) { P.pids = P.pids || []; P.step = 'who'; render(); return; } if (!P.skipOk && E.skipMgrs(S0, P.pids).length) { P.step = 'skip'; render(); return; } finish(); return; }
    if (NEED_WHO[k] && !P.pid) { P.step = 'who'; render(); return; }
    /* a 1:1 books with defaults; the options screen shows when asked for, or below your direct reports */
    if (k === 'one' && !P.topicOk && (P.opts || P.edit || isSkip(S0, P.pid))) { P.step = 'topic'; render(); return; }""", tag='nextStep')
rep('ui-cal.js', "P.confirmed = false; P.topic = null; P.topicOk = false; P.every = 0; nextStep(); };", "P.confirmed = false; P.topic = null; P.topicOk = false; P.every = 0; P.skip = null; P.skipOk = false; P.by = 'me'; P.opts = 0; nextStep(); };", tag='pickAct reset')
rep('ui-cal.js', "U.ACT.oneAsk = function (d) { UI.pick = { i: null, step: 'topic', k: 'one', pid: d.pid, fixedPid: true, direct: true, grp: 'direct', every: 0 }; UI.dlg = { type: 'pick' }; render(); };",
    "U.ACT.oneAsk = function (d) { UI.pick = { i: null, step: 'topic', k: 'one', pid: d.pid, fixedPid: true, direct: true, grp: 'direct', every: 0, opts: d.opts === '1' || isSkip(U.state, d.pid) ? (d.opts === '1' ? 1 : 0) : 0 }; if (d.opts !== '1' && !isSkip(U.state, d.pid)) { UI.pick.topicOk = true; finish(); return; } UI.dlg = { type: 'pick' }; render(); };\n  U.ACT.pickSkipOk = function () { UI.pick.skipOk = true; nextStep(); };\n  U.ACT.pickKind = function (d) { var P = UI.pick; P.k = d.k; P.skill = null; P.how = null; P.step = 'detail'; render(); };", tag='oneAsk')
rep('ui-cal.js', """    if (P.k === 'coffee') { var i = P.pids.indexOf(d.id); if (i >= 0) P.pids.splice(i, 1); else if (P.pids.length < 4) P.pids.push(d.id); else toast('Four people at most'); render(); return; }
    P.pid = d.id; nextStep();""",
    """    if (P.k === 'coffee') { var i = P.pids.indexOf(d.id); if (i >= 0) P.pids.splice(i, 1); else if (P.pids.length < 4) P.pids.push(d.id); else toast('Four people at most'); render(); return; }
    if (P.by === 'mgr' && ORDERABLE[P.k]) {
      var S1 = U.state, ro = E.order(S1, P.k, d.id); if (ro.err) { toast(ro.err); return; }
      toast('Asked ' + S1.people[ro.order.mgr].name + '. It happens this week, with no block of yours.'); UI.pick = null; UI.dlg = null; save(); render(); return;
    }
    P.pid = d.id; nextStep();""", tag='pickWho')
rep('ui-cal.js', "    var P = UI.pick;\n    if (P.step === 'topic') { P.topicOk = false;", "    var P = UI.pick;\n    if (P.step === 'skip') { P.step = 'who'; P.ready = false; P.skipOk = false; render(); return; }\n    if (P.step === 'topic') { P.topicOk = false;", tag='pickBack')
rep('ui-cal.js', "if (b.t === 'one') { var sr = b.series ? (S.series || []).filter(function (x) { return x.id === b.series; })[0] : null; P.k = 'one'; P.pid = b.pid; P.topic = b.topic || null;",
    "if (b.t === 'one') { var sr = b.series ? (S.series || []).filter(function (x) { return x.id === b.series; })[0] : null; P.k = 'one'; P.pid = b.pid; P.skip = b.skip || null; P.opts = 1; P.topic = b.topic || null;", tag='blockEdit one')

region('ui-cal.js', "  function whoStep(S, P) {", "  function topicStep(S, P) {", """  function whoStep(S, P) {
    var dr = E.directReports(S).map(function (p) { return p.id; }), byMgr = ORDERABLE[P.k] && P.by === 'mgr', grp = P.grp || 'direct';
    if (byMgr && grp === 'direct') grp = h.units()[0];
    var top = '';
    if (ORDERABLE[P.k]) top += '<div class="seg small io" style="margin-bottom:8px">' + [['me', 'I do it', 'user'], ['mgr', 'Their manager does it', 'send']].map(function (x) { return '<button data-act="pickSet" data-f="by" data-v="' + x[0] + '" data-ic="' + x[2] + '" aria-pressed="' + ((P.by || 'me') === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      (byMgr ? '<p class="small muted" style="margin:0 0 8px">No block of yours. It uses the manager\\'s skill and adds to their load. One order per manager a week.</p>' : '');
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
    if (multi) rows += '</div><p class="small muted" style="margin-top:8px">2 to 4 people, any team (' + P.pids.length + ' picked). Teammates left out may mind.</p><div>';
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
""", tag='whoStep')
rep('ui-cal.js', "  function detailStep(S, P) {\n    var k = P.k, c = S.people.ceo;\n    if (k === 'coach') {", "  function detailCore(S, P) {\n    var k = P.k, c = S.people.ceo;\n    if (k === 'coach') {", tag='detailCore')
rep('ui-cal.js', """    if (step === 'topic') return dlg('1:1 with ' + esc(who), P.i != null ? esc(slotName(P.i)) : 'Then you pick the time', trail + topicStep(S, P), back + '<button class="btn primary" data-act="pickTopicOk">' + (P.i != null ? 'Book it' : 'Pick the time') + '</button>', true);""",
    """    var sendL = P.skip === 'send' ? 'Send the manager' : (P.i != null ? 'Book it' : 'Pick the time');
    if (step === 'topic') return dlg('1:1 with ' + esc(who), P.skip === 'send' ? 'No block of yours' : P.i != null ? esc(slotName(P.i)) : 'Then you pick the time', trail + topicStep(S, P), back + '<button class="btn primary" data-act="pickTopicOk"' + (P.skip === 'send' ? ' data-ic="send"' : '') + '>' + sendL + '</button>', true);
    if (step === 'skip') return dlg('Coffee chat', P.pids.length + ' people', trail + skipChoice(S, P, P.pids), back + '<button class="btn primary" data-act="pickSkipOk"' + (P.skip === 'send' ? ' data-ic="send"' : '') + '>' + sendL + '</button>', true);""", tag='dialog topic')
rep('ui-cal.js', """'<button class="btn" data-act="info" data-k="window">Why?</button><button class="btn" data-act="pickBack">‹ Back</button><button class="btn primary" data-act="pickOk">Book it anyway</button>');""",
    """'<button class="btn" data-act="pickBack">‹ Back</button><button class="btn primary" data-act="pickOk">Book it anyway</button>');""", tag='confirm why')
rep('ui-cal.js', "var sub = { coach: 'Coach ' + esc(who) + ' on which skill?', learn: 'Which practice?', train: 'Which of your own skills?', walk: 'Which team?', interview: 'Which candidate?', embed: 'Which practice?', rollout: 'Which practice?' }[P.k];",
    "var sub = { coach: 'Coach ' + esc(who) + ' on which skill?', learn: 'Which practice?', train: 'Which of your own skills?', walk: 'Which team?', interview: 'Which candidate?', embed: 'Which practice goes into policy?', rollout: 'Which practice goes to the branch?' }[P.k];", tag='detail subs')
done()
