/* People Ops v0.10 - simulation engine, part 11: what was done and by whom, what was only looked at, the report by subject.
   No DOM in here. Each block below is one task of docs/people-ops-v0.10-plan-v1.md. */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = root.PO || require('./engine-core.js');
  var rnd = E.rnd, log = E.log, working = E.working, people = E.people;
  E.V10 = true;
  /* the v0.10 record: every block of a finished day, what gave information, what was only looked at, choices that can be undone for free */
  function R10(S) { if (!S.r10) S.r10 = { day: -1, blk: [], seenK: [], look: [], rev: {} }; return S.r10; }
  E.r10 = R10;

    /* ---------- Task 1: what was done, on which subject, and by whom ---------- */
  E.SUBJ10 = [
    { id: 'prob', en: 'Problems and warnings', ic: 'warn' }, { id: 'hire', en: 'Hiring and seats', ic: 'userplus' }, { id: 'pay', en: 'Pay and contracts', ic: 'money' },
    { id: 'grow', en: 'Growing people', ic: 'coach' }, { id: 'care', en: 'Relationships and care', ic: 'link' }, { id: 'team', en: 'Team set-up', ic: 'org' },
    { id: 'co', en: 'Company and policy', ic: 'shield' }, { id: 'biz', en: 'Clients and strategy', ic: 'clients' }
  ];
  E.SUBJ10_OF = {}; E.SUBJ10.forEach(function (s) { E.SUBJ10_OF[s.id] = s; });
  E.WHO10 = ['you', 'gave', 'heads', 'nobody'];
  E.WHO10_EN = { you: 'You did it yourself', gave: 'You gave it to someone', heads: 'Heads did it without you', nobody: 'Nobody yet', auto: 'On Auto' };
  var BLK_SUBJ = { fix: 'prob', diag: 'prob', interview: 'hire', probation: 'hire', pay: 'pay', paycheck: 'pay', coach: 'grow', review: 'grow', promo: 'grow', recog: 'grow',
    one: 'care', coffee: 'care', walk: 'care', mediate: 'care', grieve: 'care', retain: 'care', embed: 'team', heads: 'team', townhall: 'co', union: 'co', visit: 'co', rollout: 'co', own: 'biz', prep: 'biz', event: 'biz' };
  E.subjOfBlock10 = function (b) { return b ? BLK_SUBJ[b.t || b.k] || null : null; };
  var DEC_SUBJ = { fixAssign: 'prob', assignDiag: 'prob', handWarn9: 'prob', hire: 'hire', rejectCand: 'hire', requestMore: 'hire', addPosition: 'hire', closePosition: 'hire', assign: 'hire', fire: 'hire',
    raise: 'pay', payApprove: 'pay', setBenefit: 'pay', decideContract: 'pay', decideTrain: 'grow', decideCase: 'care',
    assignTasks: 'team', unassignTask: 'team', setCover: 'team', setManager: 'team', setDir: 'team', order: 'team', cancelOrder: 'team',
    togglePolicy: 'co', setPolicy: 'co', followHq: 'co', copyPolicies: 'co', buyUpgrade: 'co', upgradeOffice: 'co', openBranch: 'co', setObjective: 'co', respondEvent: 'biz', postponeEvent: 'biz' };
  var REQ_SUBJ = { raise: 'pay', pay: 'pay', contract: 'pay', promote: 'grow', recog: 'grow', train: 'grow', headcount: 'hire', probation: 'hire' };
  E.subjOfDec10 = function (j) { if (!j || !j.ty9) return null; if (j.ty9 === 'decide') return REQ_SUBJ[j.req9] || 'care'; return DEC_SUBJ[j.ty9] || null; };
  E.subjOfHead10 = function (hd) {
    var x = hd.what || '';
    if (hd.ty9 === 'warn' || /^looked into a warning|^handed a problem/.test(x)) return 'prob';
    if (/^pay talk/.test(x)) return 'pay'; if (/^training request/.test(x)) return 'grow'; if (/^probation/.test(x)) return 'hire';
    return (hd.ty9 && E.subjOfDec10(hd)) || 'care';
  };
  function subjOfBacklog(x) { if (x.kind === 'support') return REQ_SUBJ[x.what] || 'care'; return ({ payroll: 'pay', pay: 'pay', probation: 'hire', union: 'co' })[x.kind] || 'care'; }
  /* gave: the decision names someone else who then does it */
  var GAVE = { fixAssign: 1, assignDiag: 1, handWarn9: 1, order: 1, setCover: 1, assignTasks: 1 };
  E.whoOfDec10 = function (j) {
    if (GAVE[j.ty9]) return 'gave';
    if (j.ty9 === 'decide' && /^Yes to: /.test(j.x)) return 'gave';
    if (j.ty9 === 'decideTrain' && /: approved\.$/.test(j.x)) return 'gave';
    return 'you';
  };
  /* every block of a finished day, and what gave information that day */
  function dayDone10(S, w, d, n0, snap) {
    var R = R10(S), t = w * 5 + d; if (t <= R.day) return; R.day = t;
    snap.forEach(function (b) {
      if (!b) return; var cont = b.cont ? 1 : 0, x = cont ? b.of : b; if (!x || !x.t) return;
      var row = { t: t, w: w, d: d, k: x.t, subj: E.subjOfBlock10(x) }, lab = null;
      try { lab = E.describeBlock(S, x).label; } catch (e) { lab = null; }
      if (lab) row.x = lab; if (cont) row.cont = 1; if (x.t === 'own') row.task = x.task; if (x.pid) row.pid = x.pid; if (x.dept) row.dept = x.dept; if (x.n != null) row.n = x.n; if (x.id) row.bid = x.id;
      if (x.t === 'interview') { var c = (S.cands || []).filter(function (y) { return y.id === x.cid; })[0], q = c ? S.pos[c.forPos] : null; if (q) row.seat = q.title; if (lab) row.cn = lab.replace(/^Interview:? /, ''); }
      if (S.auto9) row.auto = 1;
      R.blk.push(row);
      if (cont) return;
      if (x.t === 'one' && x.pid) R.seenK.push({ t: t, k: 'one', pid: x.pid });
      if (x.t === 'coffee') (x.pids || []).forEach(function (id) { R.seenK.push({ t: t, k: 'coffee', pid: id }); });
      if (x.t === 'walk') (x.dept === 'all' ? E.hqTeams(S) : [x.dept]).forEach(function (dp) { R.seenK.push({ t: t, k: 'walk', dept: dp }); });
    });
    (S.feed || []).forEach(function (f) { if (f.n > n0 && f.meet && S.people[f.pid] && !/Nothing about the team|Says everything is fine/.test(f.x)) R.seenK.push({ t: t, k: 'meet', dept: f.meet }); });
    if (R.blk.length > 1400) R.blk.splice(0, R.blk.length - 1400);
    if (R.seenK.length > 800) R.seenK.splice(0, R.seenK.length - 800);
    if (E.dayEnd10) E.dayEnd10(S, w, d);
  }
  var runDay100 = E.runDay;
  E.runDay = function (S) {
    if (!S || !S.cal || !S.feed) return runDay100.apply(this, arguments);
    var w0 = S.week, d0 = S.day, n0 = S.nLog || 0, snap = [];
    for (var s = 0; s < 4; s++) { var b = S.cal[d0 * 4 + s]; snap.push(b ? (b.t === 'cont' ? { cont: 1, of: S.cal[b.of] } : b) : null); }
    var r = runDay100.apply(this, arguments);
    if (S.week !== w0 || S.day !== d0) dayDone10(S, w0, d0, n0, snap);
    return r;
  };
  /* a problem someone took: you with a block, someone you named, or a head */
  var fixAssign100 = E.fixAssign;
  E.fixAssign = function (S, n) { var r = fixAssign100.apply(this, arguments), e = S && S.feed ? E.entry(S, n) : null; if (e && r && !r.err && r !== false) e.dealt10 = S.inDeleg8 ? 'heads' : 'gave'; return r; };
  var fixBlock100 = E.fixBlock;
  E.fixBlock = function (S, n) { var e = S && S.feed ? E.entry(S, n) : null; if (e) e.dealt10 = e.dealt10 || 'you'; return fixBlock100.apply(this, arguments); };
  /* blocks of your own that answer something that came up are items; routine blocks are time only */
  var DID10 = { fix: 1, diag: 1, pay: 1, retain: 1, mediate: 1, grieve: 1, probation: 1, union: 1, townhall: 1, interview: 1 };
  function cap1(x) { x = String(x || ''); return x.charAt(0).toUpperCase() + x.slice(1); }
  E.items10 = function (S, upto) {
    var R = R10(S), Q = E.r9(S), out = [], lastW = upto || 999, autoW = {}, grp = {};
    (Q.wk || []).forEach(function (o) { if (o.auto) autoW[o.w] = 1; });
    (S.journal || []).forEach(function (j) {
      if (!j.ty9 || j.skip10 || j.w > lastW) return; var sj = E.subjOfDec10(j); if (!sj) return;
      out.push({ id: 'j' + j.n, src: 'j', n: j.n, w: j.w, d: j.d, subj: sj, who: autoW[j.w] ? 'auto' : E.whoOfDec10(j), x: j.x, ty: j.ty9, big: j.big9 ? 1 : 0, size: j.eff9 ? j.eff9.size || 1 : 1, cash: j.eff9 ? j.eff9.cash : 0, cashD: j.cashD10 || 0,
        ppl: j.eff9 ? j.eff9.ppl : 0, mor: j.eff9 ? j.eff9.mor9 || 0 : 0, chk: j.big9 ? (j.chk9 ? 1 : 0) : null, chkBy: j.chkBy10 || null, pids: j.subj9 ? j.subj9.pids || [] : [], depts: j.subj9 ? j.subj9.depts || [] : [], blocks: 0, net: j.net10 || 0 });
    });
    R.blk.forEach(function (b) {
      if (b.w > lastW) return;
      if (b.k === 'paycheck') { var pa = out.filter(function (x) { return x.ty === 'payApprove' && x.w === b.w; })[0]; if (pa) pa.blocks++; return; }
      if (!DID10[b.k]) return;
      var key = b.k === 'fix' ? 'fix:' + b.n : b.k === 'interview' ? 'iv:' + b.w + ':' + (b.seat || '') : b.k + ':' + b.w + ':' + (b.pid || b.bid || b.dept || ''), g = grp[key];
      if (!g) { if (b.cont) return; g = grp[key] = { id: 'b' + key, src: 'b', w: b.w, d: b.d, subj: b.subj, who: b.auto ? 'auto' : 'you', x: b.x || b.k, ty: b.k, big: 0, cash: 0, cashD: 0, ppl: 0, mor: 0, chk: null, chkBy: null, pids: b.pid ? [b.pid] : [], depts: b.dept ? [b.dept] : [], blocks: 0, names: [], seat: b.seat || null }; out.push(g); }
      g.blocks++; if (b.cn && g.names.indexOf(b.cn) < 0) g.names.push(b.cn);
    });
    Object.keys(grp).forEach(function (k) { var g = grp[k]; if (g.ty === 'interview' && g.names.length) g.x = 'Interviewed ' + g.names[0] + (g.names.length > 1 ? ' and ' + (g.names.length - 1) + (g.names.length === 2 ? ' other' : ' others') : '') + (g.seat ? ' for ' + g.seat : ''); delete g.names; });
    (S.hd8 || []).forEach(function (hd, i) {
      if (hd.w > lastW) return; var hp = S.people[hd.head];
      out.push({ id: 'h' + i, src: 'h', w: hd.w, d: hd.d || 0, subj: E.subjOfHead10(hd), who: 'heads', x: cap1(hd.what), ty: hd.ty9 || 'head', big: 0, cash: hd.eff9 ? hd.eff9.cash : 0, cashD: 0, ppl: hd.eff9 ? hd.eff9.ppl : 0, mor: 0, chk: null, chkBy: null,
        by: hd.head || null, byName: hp ? hp.name : null, sat: hd.sat ? 1 : 0, pids: hd.subj9 ? hd.subj9.pids || [] : [], depts: hd.subj9 ? hd.subj9.depts || [] : (hp && hp.dept ? [hp.dept] : []), blocks: 0 });
    });
    (Q.warn || []).forEach(function (w) {
      if (w.w > lastW) return; var base = { w: w.w, d: w.t != null ? w.t % 5 : 4, subj: 'prob', x: w.x, ty: 'warn', big: 0, cash: 0, cashD: 0, ppl: 0, mor: 0, chk: null, chkBy: null, pids: w.subj.pids || [], depts: w.subj.dept ? [w.subj.dept] : [], blocks: 0 };
      if (w.out === 'handed' && w.hby === 'head') { if ((S.hd8 || []).some(function (hd) { return hd.what === 'looked into a warning: ' + w.x; })) return; var hp = S.people[w.head]; base.id = 'w' + w.id; base.src = 'w'; base.who = 'heads'; base.by = w.head || null; base.byName = hp ? hp.name : null; out.push(base); return; }
      if (w.handed && !w.out) return;
      if (!w.out || w.out === 'none' || w.out === 'chk_none') { base.id = 'w' + w.id; base.src = 'w'; base.who = 'nobody'; base.open = w.out ? 0 : 1; base.looked = w.out === 'chk_none' ? 1 : 0; out.push(base); }
    });
    if (!upto || upto >= S.week - 1) {
      (S.backlog || []).forEach(function (x) { out.push({ id: 'o' + x.id, src: 'o', w: Math.min(x.created || S.week, lastW), d: 0, subj: subjOfBacklog(x), who: 'nobody', x: E.backlogTitle ? E.backlogTitle(S, x) : x.kind, ty: 'open', big: 0, cash: 0, cashD: 0, ppl: 0, mor: 0, chk: null, chkBy: null, pids: x.pid ? [x.pid] : [], depts: [], blocks: 0, open: 1 }); });
      (S.order || []).forEach(function (id) { var q = S.pos[id]; if (!q || id === 'ceo' || q.holder || q.closed) return; var n = (S.cands || []).filter(function (c) { return c.forPos === id; }).length; if (!n) return;
        out.push({ id: 'c' + id, src: 'c', w: Math.min(S.week, lastW), d: 0, subj: 'hire', who: 'nobody', x: q.title + ' seat: ' + n + (n === 1 ? ' candidate' : ' candidates') + ' waiting', ty: 'open', big: 0, cash: 0, cashD: 0, ppl: 0, mor: 0, chk: null, chkBy: null, pids: [], depts: q.dept ? [q.dept] : [], blocks: 0, open: 1 }); });
    }
    (S.feed || []).forEach(function (e) { if (!e.asg9 || e.fixed || e.dealt10 || e.w > lastW) return; out.push({ id: 'f' + e.n, src: 'f', w: e.w, d: e.d || 0, subj: 'prob', who: 'nobody', x: e.x, ty: 'problem', big: 0, cash: 0, cashD: 0, ppl: 0, mor: 0, chk: null, chkBy: null, pids: e.pid ? [e.pid] : [], depts: e.dept ? [e.dept] : [], blocks: 0, open: E.fixable(S, e, true) ? 1 : 0 }); });
    out.sort(function (a, b) { return a.w - b.w || a.d - b.d; });
    return out;
  };

    /* ---------- Task 2: a decision is logged when it takes effect; looking is kept apart ---------- */
  /* which way the cash went: negative is money out, a pay change counts for three months (as in the size of a decision) */
  Object.keys(E.DEC9).forEach(function (name) {
    var f0 = E[name]; if (!f0) return;
    E[name] = function (S) {
      if (!S || !S.feed || !S.people) return f0.apply(this, arguments);
      var nJ = S.nJ || 0, c0 = S.cash, p0 = E.payroll(S), r = f0.apply(this, arguments), J = S.journal || [];
      for (var i = J.length - 1; i >= 0 && J[i].n > nJ; i--) if (J[i].ty9 && J[i].cashD10 == null) J[i].cashD10 = Math.round((S.cash - c0) - (E.payroll(S) - p0) * 3);
      return r;
    };
  });
  /* looking: 3 seconds or more, one line per thing per game day */
  E.look10 = function (S, ev) {
    if (!S || !S.feed || !ev || !ev.k) return null; var R = R10(S), d = Math.min(S.day || 0, 4), t = S.week * 5 + d, ms = Math.max(0, Math.round(ev.ms || 0));
    if (ms < 3000 && ev.k !== 'focus' && ev.k !== 'tried') return null;
    var id = String(ev.id == null ? '' : ev.id), row = R.look.filter(function (x) { return x.t === t && x.k === ev.k && x.id === id; })[0];
    if (row) { row.n++; row.ms += ms; if (ev.x) row.x = String(ev.x); return row; }
    row = { t: t, w: S.week, d: d, k: ev.k, id: id, x: String(ev.x || ''), n: 1, ms: ms }; if (ev.pid) row.pid = ev.pid; if (ev.dept) row.dept = ev.dept; if (ev.subj) row.subj = ev.subj;
    R.look.push(row); if (R.look.length > 400) R.look.splice(0, R.look.length - 400);
    return row;
  };
  /* choices that can be undone for free: the value before the first try of the day is kept, the day's end writes the net change */
  function polAll(S, l) { return (D.POLICIES || []).map(function (p) { return E.pol(S, l || 'hq', p.id) ? 1 : 0; }).join(''); }
  var REV10 = {
    toggleFocus: { key: function () { return 'focus'; }, val: function (S) { return (S.focus || []).slice().sort().join(','); } },
    togglePolicy: { key: function (a) { return 'pol:' + (a[2] || 'hq') + ':' + a[1]; }, val: function (S, k) { var p = k.split(':'); return E.pol(S, p[1], p[2]) ? 1 : 0; } },
    setPolicy: { key: function (a) { return 'pol:' + (a[3] || 'hq') + ':' + a[1]; }, val: function (S, k) { var p = k.split(':'); return E.pol(S, p[1], p[2]) ? 1 : 0; } },
    followHq: { key: function (a) { return 'pol:' + (a[1] || 'hq') + ':' + a[2]; }, val: function (S, k) { var p = k.split(':'); return E.pol(S, p[1], p[2]) ? 1 : 0; } },
    copyPolicies: { key: function (a) { return 'polcopy:' + a[2]; }, val: function (S, k) { return polAll(S, k.split(':')[1]); } },
    setBenefit: { key: function (a) { return 'ben:' + a[1]; }, val: function (S, k) { return S.benefits ? S.benefits[k.slice(4)] || 0 : 0; } },
    setDir: { key: function (a) { return 'dir:' + a[1]; }, val: function (S, k) { return E.dirOf ? String(E.dirOf(S, k.slice(4))) : ''; } },
    setObjective: { key: function () { return 'obj'; }, val: function (S) { return S.objective || ''; } },
    applyPreset: { key: function () { return 'preset'; }, val: function (S) { return (S.cal || []).slice(0, 20).map(function (b) { return b ? b.t + (b.pid || '') + (b.task || '') + (b.dept || '') : '-'; }).join('|'); } }
  };
  E.REV10 = REV10;
  Object.keys(REV10).forEach(function (name) {
    var f0 = E[name], spec = REV10[name]; if (!f0) return;
    E[name] = function (S) {
      if (!S || !S.feed || !S.people || S.inDeleg8) return f0.apply(this, arguments);
      var R = R10(S), key = spec.key(arguments), t = S.week * 5 + Math.min(S.day || 0, 4), g = R.rev[key], nJ = S.nJ || 0;
      if (!g || g.t !== t) g = R.rev[key] = { t: t, name: name, v0: spec.val(S, key), lines: [], n: 0 };
      var r = f0.apply(this, arguments), J = S.journal || [];
      for (var i = J.length - 1; i >= 0 && J[i].n > nJ; i--) g.lines.push(J[i].n);
      g.n++;
      return r;
    };
  });
  E.dayEnd10 = function (S, w, d) {
    var R = R10(S), t = w * 5 + d, J = S.journal || [];
    Object.keys(R.rev).forEach(function (key) {
      var g = R.rev[key]; if (g.t > t) return; delete R.rev[key];
      var spec = REV10[g.name], v1 = spec ? spec.val(S, key) : null, lines = J.filter(function (j) { return g.lines.indexOf(j.n) >= 0; }).sort(function (a, b) { return a.n - b.n; }), last = lines[lines.length - 1];
      var S0 = { feed: S.feed, r10: R, week: w, day: d };
      if (g.name === 'toggleFocus') { lines.forEach(function (j) { j.skip10 = 1; }); E.look10(S0, { k: 'focus', id: 'focus', x: 'Focus now: ' + ((S.focus || []).map(function (f) { return D.FOCUS_NAME[f] || f; }).join(', ') || 'none') }); return; }
      if (String(v1) === String(g.v0)) { lines.forEach(function (j) { j.skip10 = 1; }); E.look10(S0, { k: 'tried', id: key, x: 'Tried ' + g.n + (g.n === 1 ? ' option' : ' options') + ' and changed nothing' + (lines[0] ? ': ' + String(lines[0].x).replace(/\.$/, '') : '') }); return; }
      lines.forEach(function (j) { if (j !== last) j.skip10 = 1; }); if (last) last.net10 = g.n;
    });
  };
  /* a hire is always made after an interview with that candidate: that interview is the check */
  var hire100 = E.hire;
  E.hire = function (S) {
    var nJ = S && S.nJ || 0, r = hire100.apply(this, arguments), J = S && S.journal || [];
    for (var i = J.length - 1; i >= 0 && J[i].n > nJ; i--) if (J[i].ty9 === 'hire') { J[i].chk9 = 1; J[i].chkBy10 = 'interview'; }
    return r;
  };
  /* payroll: the check that counts is the line-by-line payroll check */
  var payApprove100 = E.payApprove;
  E.payApprove = function (S) {
    var nJ = S && S.nJ || 0, r = payApprove100.apply(this, arguments), J = S && S.journal || [];
    for (var i = J.length - 1; i >= 0 && J[i].n > nJ; i--) if (J[i].ty9 === 'payApprove') { J[i].chk9 = J[i].payChk9 ? 1 : 0; J[i].chkBy10 = J[i].payChk9 ? 'paycheck' : null; }
    return r;
  };
  var CHK10 = { one: '1:1', coffee: 'coffee chat', walk: 'walk on the floor', meet: 'meeting report', interview: 'interview', paycheck: 'payroll checked line by line' };
  E.CHK10 = CHK10;
  /* what the check before a big call was: the latest 1:1, coffee chat, walk or meeting report on the same people or team in the 20 days before */
  E.chkBy10 = function (S, j) {
    if (!j) return null; if (j.chkBy10 === 'interview' || j.chkBy10 === 'paycheck') return { k: j.chkBy10, w: j.w, en: CHK10[j.chkBy10] }; if (j.ty9 === 'payApprove') return null;
    var R = R10(S), tj = j.w * 5 + j.d, pids = j.subj9 ? j.subj9.pids || [] : j.pids || [], depts = (j.subj9 ? j.subj9.depts || [] : j.depts || []).slice(), best = null;
    pids.forEach(function (id) { var p = S.people[id]; if (p && p.dept && depts.indexOf(p.dept) < 0) depts.push(p.dept); });
    R.seenK.forEach(function (x) { if (x.t >= tj || x.t < tj - 20) return; if ((x.pid && pids.indexOf(x.pid) >= 0) || (x.dept && depts.indexOf(x.dept) >= 0)) { if (!best || x.t > best.t) best = x; } });
    return best ? { k: best.k, w: Math.floor(best.t / 5), en: CHK10[best.k] } : null;
  };

    /* ---------- Task 3: the report by subject (built on the v0.9 report, which is read and never rewritten) ---------- */
  function med10(a) { if (!a.length) return null; var s = a.slice().sort(function (x, y) { return x - y; }), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function avg10(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; }
  E.GUIDE10 = [
    { id: 'time', shows: 'How you spend your 20 blocks a week.', counts: 'Every calendar block, and when you booked it: before you pressed Run, or added during the week.', ends: ['Planner', 'Responder'] },
    { id: 'deleg', shows: 'What you do yourself and what you give away.', counts: 'Problems you fixed with your own block. Problems, warnings and diagnoses you gave to someone. Items your heads dealt with before they reached you.', ends: ['Doer', 'Orchestrator'] },
    { id: 'judge', shows: 'Whether you check before a big call.', counts: 'Each big call (a hire, a raise, letting someone go, a people case, a contract, payroll, a seat move, overruling a head) and whether a 1:1, coffee chat, walk or meeting report on the same people or team came in the 4 weeks before. For a hire, the interview counts; for payroll, the line-by-line check. What you did with each warning.', ends: ['Act-first', 'Check-first'] },
    { id: 'dev', shows: 'Who you invest in.', counts: 'Coaching, reviews, promotion reviews, recognition, probation reviews, training and manager requests, seat moves: for your top 3 by tasks landed, and for everyone else.', ends: ['Spread', 'Focused'] },
    { id: 'rel', shows: 'Where you lean: results or people.', counts: 'Your blocks and focus ticks, split into results subjects and people subjects. Cohesion in each team. Reactions you set off in people.', ends: ['Results', 'People'], bars: 1 },
    { id: 'fair', shows: 'Whether you go by the rule or case by case.', counts: 'Payroll checked before you approve it, severance paid or not when someone is let go, pay moves inside or outside a review period, policies you opened and turned on.', ends: ['By the book', 'Case by case'] }
  ];
  E.report10 = function (S) {
    var R = E.report9(S), Q = E.r9(S), X = R10(S), weeks = Math.max(1, R.weeks || 1), year = E.lenOf(S) > 12, gsz = year ? 4 : 1, ng = Math.max(1, Math.ceil(weeks / gsz)), i;
    function gi(w) { return Math.max(0, Math.min(ng - 1, Math.floor((Math.max(1, Math.min(weeks, w)) - 1) / gsz))); }
    var items = E.items10(S, R.lastW), counted = items.filter(function (x) { return x.who !== 'auto'; });
    var rows = E.SUBJ10.map(function (s) { var r = { subj: s.id, en: s.en, ic: s.ic, items: 0, you: 0, gave: 0, heads: 0, nobody: 0, blocks: 0, wk: [] }; for (var k = 0; k < ng; k++) r.wk.push(0); return r; }), byId = {}, wbw = [];
    rows.forEach(function (r) { byId[r.subj] = r; });
    for (i = 0; i < ng; i++) wbw.push({ w: year ? (i * 4 + 1) + '-' + Math.min(weeks, i * 4 + 4) : i + 1, you: 0, gave: 0, heads: 0, nobody: 0, cash: 0, blocks: 0, auto: 0 });
    counted.forEach(function (it) { var r = byId[it.subj]; if (!r) return; r.items++; r[it.who]++; r.wk[gi(it.w)]++; wbw[gi(it.w)][it.who]++; });
    var noSubj = 0;
    X.blk.forEach(function (b) { if (b.w > R.lastW || b.w > weeks) return; if (!b.subj || !byId[b.subj]) { noSubj++; return; } byId[b.subj].blocks++; wbw[gi(b.w)].blocks++; });
    var tot = { items: 0, you: 0, gave: 0, heads: 0, nobody: 0, blocks: 0 }; rows.forEach(function (r) { for (var k in tot) tot[k] += r[k]; });
    var H = {}; (S.history || []).forEach(function (h) { H[h.w] = h.cash; });
    var c0 = R.outcome && R.outcome.cash ? R.outcome.cash[0] : (S.history && S.history[0] ? S.history[0].cash : S.cash), prev = c0;
    for (i = 0; i < ng; i++) { var lw = Math.min(weeks, (i + 1) * gsz), c = H[lw] != null ? H[lw] : (i === ng - 1 ? S.cash : prev); wbw[i].cash = Math.round(c - prev); prev = c; }
    (Q.wk || []).forEach(function (o) { if (o.auto && o.w <= weeks) wbw[gi(o.w)].auto = 1; });
    /* three key numbers a lens, taken from facts the v0.9 report already holds */
    var keys = {}, Lm = {}, L, f; R.lenses.forEach(function (x) { Lm[x.id] = x; }); E.LENS9.forEach(function (l) { keys[l.id] = []; });
    function F(Ln, k) { return (Ln.facts || []).filter(function (x) { return x.k === k; })[0] || null; }
    function push(id, n, t, refs) { if (n == null || n === '') return; keys[id].push({ n: String(n), t: t, refs: refs || [] }); }
    L = Lm.time; if (L && L.ok) { f = F(L, 'tied'); if (f && f.of) push('time', Math.round(f.n / f.of * 100) + '%', 'of your blocks served your objective', f.refs); f = F(L, 'red'); if (f) push('time', f.n || 0, 'days your stress was in the red', f.refs);
      var free = 0; (Q.wk || []).forEach(function (o) { if (o.w <= R.lastW) free += o.free || 0; }); push('time', free, 'blocks left free'); }
    L = Lm.deleg; if (L && L.ok) { f = F(L, 'skill'); if (f && f.of) push('deleg', (f.n || 0) + ' of ' + f.of, 'problems went to someone with the skill', f.refs);
      var rv = (L.reach || []).map(function (x) { return x.v; }); if (rv.length) { var ma = avg10(rv.slice(0, Math.ceil(rv.length / 2))), mb = avg10(rv.slice(Math.floor(rv.length / 2))); push('deleg', (Math.round(avg10(rv) * 10) / 10).toFixed(1), 'items a week reach you, ' + (mb > ma + .34 ? 'rising' : mb < ma - .34 ? 'falling' : 'flat'), (F(L, 'reach') || {}).refs); }
      push('deleg', tot.heads, 'items your heads did without you'); }
    L = Lm.judge; if (L && L.ok) { var acted = (Q.warn || []).filter(function (w) { return (w.out === 'act' || w.out === 'chk_act') && w.at != null && w.w <= R.lastW; }), lag = med10(acted.map(function (w) { return (w.at - w.t) / 5; }));
      if (lag != null) push('judge', (Math.round(lag * 10) / 10).toFixed(1) + ' wk', 'from a warning to your action', (F(L, 'lag') || {}).refs);
      f = F(L, 'back'); if (f && f.of) push('judge', f.n + ' of ' + f.of, 'problems dealt with did not come back', f.refs);
      var tk = med10((S.journal || []).filter(function (j) { return j.tk != null && j.w <= R.lastW; }).map(function (j) { return j.tk; })); if (tk != null) push('judge', Math.round(tk) + ' s', 'typical time to decide', (F(L, 'pace') || {}).refs);
      if (!keys.judge.length) push('judge', L.nWarn || 0, 'warnings arrived'); }
    L = Lm.dev; if (L && L.ok) { f = F(L, 'grow'); if (f) push('dev', (f.n > 0 ? '+' : '') + (f.n || 0), 'skill levels gained across the team', f.refs); f = F(L, 'promo'); if (f) push('dev', f.n || 0, 'promotions or recognitions you backed', f.refs); f = F(L, 'succ'); if (f && f.of) push('dev', (f.n || 0) + ' of ' + f.of, 'head seats have someone ready', f.refs); }
    L = Lm.rel; if (L && L.ok) { f = F(L, 'trait'); if (f) push('rel', f.n || 0, 'reactions you set off in people', f.refs); var co = R.outcome && R.outcome.coh; if (co && co.length === 2) push('rel', (co[1] - co[0] > 0 ? '+' : '') + (co[1] - co[0]), 'cohesion, average across teams', (F(L, 'coh') || {}).refs); if (L.bars && L.bars.ppl && L.bars.ticks) push('rel', (L.bars.ppl.f || 0) + ' of ' + L.bars.ticks, 'focus ticks on people subjects'); }
    L = Lm.fair; if (L && L.ok) { f = F(L, 'pay'); if (f && f.of) push('fair', f.n + ' of ' + f.of, 'payrolls checked before you approved', f.refs); f = F(L, 'risk'); if (f) push('fair', f.n || 0, 'risk events', f.refs); if (L.pols) push('fair', L.pols.filter(function (p) { return p.st === 'never'; }).length, 'policies never opened'); }
    Object.keys(keys).forEach(function (k) { keys[k] = keys[k].slice(0, 3); });
    /* the decisions that moved the most, with what was known before and where things stood two weeks on */
    function later(it) {
      var ps = (it.pids || []).map(function (id) { return S.people[id]; }).filter(Boolean); if (!ps.length) return '-';
      var gone = ps.filter(function (p) { return p.leftWeek && p.leftWeek <= it.w + 2; })[0]; if (gone) return 'Left in week ' + gone.leftWeek;
      if (it.w + 2 > R.lastW) return 'Too soon to tell';
      return ps.some(function (p) { return p.status === 'notice'; }) ? 'Gave notice' : 'Still here';
    }
    var impact = items.filter(function (x) { return x.src === 'j' && x.big && x.who !== 'auto'; }).sort(function (a, b) { return b.size - a.size || b.cash - a.cash || a.w - b.w; }).slice(0, 5).map(function (it) {
      var j = (S.journal || []).filter(function (y) { return y.n === it.n; })[0], cb = it.chk ? E.chkBy10(S, j) : null, ppl;
      if (it.ty === 'hire') ppl = { dir: 'up', t: '1 joined' }; else if (it.ty === 'fire') ppl = { dir: 'down', t: '1 left' };
      else if (!R.final) ppl = { dir: null, t: 'shown once the game ends' };
      else ppl = it.mor > .5 ? { dir: 'up', t: 'morale, ' + it.ppl + (it.ppl === 1 ? ' person' : ' people') } : it.mor < -.5 ? { dir: 'down', t: 'morale, ' + it.ppl + (it.ppl === 1 ? ' person' : ' people') } : { dir: null, t: it.ppl ? it.ppl + (it.ppl === 1 ? ' person' : ' people') + ' touched' : '-' };
      return { n: it.n, w: it.w, d: it.d, x: it.x, subj: it.subj, ty: it.ty, size: it.size, cash: it.cash, cashDir: it.cashD < 0 ? 'down' : it.cashD > 0 ? 'up' : null, ppl: ppl, chk: it.chk ? 1 : 0, chkBy: cb || (it.chk ? { k: 'seen', w: null, en: 'information on the people or team' } : null), no: it.ty === 'payApprove' ? 'approved without the line-by-line check' : 'nothing in the 4 weeks before', later: later(it) };
    });
    var looked = X.look.filter(function (l) { return l.w <= Math.max(R.lastW, weeks); }).map(function (l) {
      var o = { w: l.w, d: l.d, k: l.k, x: l.x, n: l.n, ms: l.ms, subj: l.subj || null, near: null }, best = null;
      counted.forEach(function (it) { if (it.src !== 'j' || Math.abs(it.w - l.w) > 1) return; var hit = (l.pid && it.pids.indexOf(l.pid) >= 0) || (l.dept && it.depts.indexOf(l.dept) >= 0) || (l.subj && it.subj === l.subj); if (!hit) return; var dt = (it.w * 5 + it.d) - l.t; if (!best || Math.abs(dt) < Math.abs(best.dt)) best = { dt: dt, it: it }; });
      if (best) { o.near = (best.dt >= 0 ? 'before: ' : 'after: ') + E.short(best.it.x); if (!o.subj) o.subj = best.it.subj; }
      return o;
    });
    R.v = 10; R.year = year; R.board = { rows: rows, tot: tot, of: weeks * 20, noSubj: noSubj }; R.wbw = wbw; R.keys = keys; R.impact = impact; R.looked = looked; R.items = items; R.guide = E.GUIDE10; R.subjects = E.SUBJ10;
    return R;
  };

    /* ---------- Task 9 (12): six more warnings. Same rules as the first six: the symptom shows, the cause stays hidden, five outcomes, each kind at most once in 4 weeks ---------- */
  E.WARN10 = { quiet: 'A strong performer', payq: 'Pay queries', seat: 'One seat\'s work', handoff: 'Hand-offs', comply: 'Filings', openseat: 'An open seat' };
  Object.keys(E.WARN10).forEach(function (k) { E.WARN9[k] = E.WARN10[k]; });
  function first10(n) { return String(n).split(' ')[0]; }
  function act10(S) { return E.people(S).filter(function (p) { return E.working(p) && p.status === 'active'; }); }
  function tname10(S, d) { return S.depts[d] ? E.unit(S, d).en : d; }
  function recent10(S, ty, wk) { return E.r9(S).warn.some(function (w) { return w.ty === ty && wk - w.w < 4; }); }
  function fire10(S, ty, key, subj, cause, text, wk) { if (recent10(S, ty, wk)) return null; cause.kind = 'natural'; cause.until = wk; return E.warn9(S, ty, key, subj, cause, text, wk); }
  /* a decision on an open seat: its work is covered, someone was asked for or interviewed, or the opening was worked on */
  function seatTouched10(S, q) {
    if ((q.tasks || []).some(function (t) { return t.cover; })) return true;
    var key = E.openKey(S, q);
    if (S.sourcing && S.sourcing[key] != null) return true;
    return (S.cands || []).some(function (c) { var cq = S.pos[c.forPos]; return cq && E.openKey(S, cq) === key && (c.interviewed || (S.cal || []).some(function (b) { return b && b.t === 'interview' && b.cid === c.id; })); });
  }
  var payApprove10w = E.payApprove;
  E.payApprove = function (S) {
    var pr = S && S.payrun, bad = pr && !pr.approved && !pr.checked ? (pr.issues || []).filter(function (i) { return !i.flagged; }) : [];
    var r = payApprove10w.apply(this, arguments);
    if (r && r.ok && bad.length && !S.legacy9) E.r10(S).payq = { w: S.week, m: pr.month, pids: bad.map(function (i) { return i.pid; }).filter(Boolean), n: bad.length };
    return r;
  };
  E.detectWarn10 = function (S, wk) {
    var out = []; if (!S || S.legacy9) return out;
    var X = E.r10(S), ppl = act10(S), W = E.r9(S).warn;
    function add(w) { if (w) out.push(w); }
    /* this week's readings first: every check below looks back over three weeks */
    ppl.forEach(function (p) { var m = p.mo10 || (p.mo10 = []); m.push(Math.round(p.morale)); if (m.length > 4) m.shift(); });
    X.comp = X.comp || []; X.comp.push(Math.round(S.meters.compliance * 10) / 10); if (X.comp.length > 4) X.comp.shift();
    /* someone who lands their work, and whose mood has dropped: hidden cause, they are drifting away */
    function drop(p) { var m = p.mo10, n = m.length; return n >= 3 ? m[n - 3] - m[n - 1] : 0; }
    var q1 = ppl.filter(function (p) {
      var r = p.rate9 || [], s = 0; if (r.length < 2 || p.home9) return false;
      r.forEach(function (x) { s += x; });
      return s / r.length >= .85 && drop(p) >= 8 && p.mo10[p.mo10.length - 1] < 62;
    }).sort(function (a, b) { return drop(b) - drop(a); })[0];
    if (q1) add(fire10(S, 'quiet', q1.id, { dept: q1.dept, pids: [q1.id] }, { pids: [q1.id], dept: q1.dept }, first10(q1.name) + ' has gone quiet: fewer ideas in meetings, shorter answers.', wk));
    /* payroll went out unchecked with gaps in it: the questions come once people have been paid */
    if (X.payq && !X.payq.done && !S.payrun && wk >= X.payq.w) {
      X.payq.done = 1; var fd = S.depts.fin ? 'fin' : null;
      add(fire10(S, 'payq', 'm' + X.payq.m, { dept: fd }, { pids: X.payq.pids, dept: fd }, 'People are asking Finance why this month\'s pay slip looks different.', wk));
    }
    /* work that passes between teams failing two weeks running, in two teams at once */
    var fails = {}, linked = {};
    S.order.forEach(function (id) {
      var q = S.pos[id]; if (id === 'ceo' || !q.holder || !S.depts[q.dept]) return;
      q.tasks.forEach(function (t) { var hh = t.hist || [], n = hh.length; if (n >= 2 && t.link && t.link !== 'pooled' && hh[n - 1] === 0 && hh[n - 2] === 0 && E.doerOf(S, q, t)) { fails[q.dept] = (fails[q.dept] || 0) + 1; linked[t.id] = 1; } });
    });
    var ds = Object.keys(fails).sort(function (a, b) { return (fails[b] - fails[a]) || (a < b ? -1 : 1); }), hand = null;
    if (ds.length >= 2 && fails[ds[0]] + fails[ds[1]] >= 3) {
      var hs = [E.dirHead ? E.dirHead(S, ds[0]) : null, E.dirHead ? E.dirHead(S, ds[1]) : null].filter(Boolean).map(function (p) { return p.id; });
      hand = fire10(S, 'handoff', ds[0] + '+' + ds[1], { dept: ds[0] }, { pids: hs, dept: ds[0] }, 'Hand-offs between ' + tname10(S, ds[0]) + ' and ' + tname10(S, ds[1]) + ' are slipping: work comes back with questions.', wk); add(hand);
    }
    /* one seat, the same task, failed two weeks running after two weeks that worked */
    var best = null;
    S.order.forEach(function (id) {
      var q = S.pos[id]; if (id === 'ceo' || !q.holder || !S.depts[q.dept]) return;
      q.tasks.forEach(function (t) {
        var hh = t.hist || [], n = hh.length, d = E.doerOf(S, q, t); if (n < 4 || !d || hh[n - 1] !== 0 || hh[n - 2] !== 0 || hh[n - 3] === 0 || hh[n - 4] === 0) return;   /* two good weeks, then two bad: something changed */
        if (hand && linked[t.id]) return;
        if (W.some(function (w) { return w.ty === 'output' && w.key === d.id && wk - w.w < 4; })) return;
        if (!best || (t.amt || 0) > (best.t.amt || 0)) best = { q: q, t: t, d: d };
      });
    });
    if (best) add(fire10(S, 'seat', best.q.id, { dept: best.q.dept, pids: [best.d.id] }, { pids: [best.d.id], dept: best.q.dept }, best.q.title + ': the same piece of work has come back unfinished two weeks running.', wk));
    /* compliance climbing fast: what reaches you is a remark about late filings */
    var c = X.comp, cn = c.length, fd2 = S.depts.fin ? 'fin' : null;
    if (cn >= 3 && c[cn - 1] - c[cn - 3] >= 5 && c[cn - 1] >= 40) add(fire10(S, 'comply', 'filings', { dept: fd2 }, { pids: [], dept: fd2 }, 'Finance mentions that a few filings went in late this month.', wk));
    /* a seat open 4 weeks with nothing decided about it */
    var os = S.order.map(function (id) { return S.pos[id]; }).filter(function (q) { return q.id !== 'ceo' && !q.holder && !q.relief && S.depts[q.dept] && S.week - q.openSince >= 4 && !seatTouched10(S, q); }).sort(function (a, b) { return a.openSince - b.openSince; })[0];
    if (os) add(fire10(S, 'openseat', os.id, { dept: os.dept }, { pids: [], dept: os.dept }, tname10(S, os.dept) + ': people are asking who picks up the ' + os.title + ' work.', wk));
    return out;
  };
  var afterWeek10 = E.afterWeek9;
  E.afterWeek9 = function (S, wk) { var r = afterWeek10.apply(this, arguments); if (S && !S.over && !S.legacy9) E.detectWarn10(S, wk); return r; };

  /* ---------- Task 9 (19): notice. A hire starts the week after the offer; a resignation gives 4 weeks. Game rules, not a statement of Thai law. ---------- */
  E.noticeWeeks = function (S) { return S && S.legacy9 ? 2 : 4; };
  var hire10s = E.hire;
  E.hire = function (S) {
    var r = hire10s.apply(this, arguments);
    if (r && r.ok && !S.legacy9) { var p = S.people[r.pid]; if (p) {
      /* v0.13 lead times: the first day follows the notice at their old job. Staff 1 week, senior 1 to 3, manager 2 to 4 (game random generator) */
      var q13 = E.posOf(S, p), wk13 = E.hireLead13 ? E.hireLead13(S, q13 ? q13.lvl : p.lvl) : 1;
      p.sick = Math.max(p.sick || 0, wk13); p.offWhy = 'start'; p.startW13 = S.week + p.sick; p.offerW13 = S.week; E.refreshLoads(S);
      E.log(S, 'info', p.name + ' starts in week ' + p.startW13 + (wk13 > 1 ? ', after ' + wk13 + ' weeks of notice at their old job.' : '.'), { ic: 'userplus', pid: p.id }); } }
    return r;
  };

  /* ---------- Task 9 (14): when the Secretary starts, the repeats you already had become rules, once ---------- */
  E.secAdopt10 = function (S) {
    var sec = S && E.secretary ? E.secretary(S) : null; if (!sec || S.secAdopt10 || S.legacy9) return null;
    S.secAdopt10 = S.week;
    var R = E.rulesOf(S), made = 0, kept = 0;
    function rid() { S.ruleSeq8 = (S.ruleSeq8 || 0) + 1; return 'r' + S.ruleSeq8; }
    function dayOf(slot) { return slot == null ? 'any' : Math.floor(slot / 4); }
    function has(f) { return R.filter(f)[0] || null; }
    (S.series || []).slice().forEach(function (s) {
      var p = S.people[s.pid]; if (!p || p.status === 'gone') return;
      var who = 'p:' + s.pid, topic = s.topic ? (s.topic.k === 'grow' ? 'grow' : s.topic.k === 'dash' ? s.topic.v : 'usual') : 'usual';
      if (!has(function (r) { return r.k === 'one' && r.who === who; })) R.push({ id: rid(), k: 'one', who: who, topic: topic, day: dayOf(s.slot), often: s.every === 2 ? 'w2' : 'w1', from: s.every === 2 && s.from != null ? s.from : S.week, from10: 1 });
      E.stopSeries(S, s.id); made++;
    });
    (S.reps || []).slice().forEach(function (r) {
      var b = r.b, often = r.every === 2 ? 'w2' : 'w1', n = r.every === 'd' ? 5 : 1, day = r.every === 'd' ? 'any' : dayOf(r.slot), from = r.every === 2 ? r.from : S.week, old = null;
      if (b.t === 'relax') { old = has(function (x) { return x.k === 'relax'; }); if (old) old.n = Math.max(old.n || 1, n); else R.push({ id: rid(), k: 'relax', n: n, day: day, often: often, from: from, from10: 1 }); }
      else if (b.t === 'train') { old = has(function (x) { return x.k === 'train' && x.skill === b.skill; }); if (old) old.n = Math.max(old.n || 1, n); else R.push({ id: rid(), k: 'train', skill: b.skill, n: n, day: day, often: often, from: from, from10: 1 }); }
      else if (b.t === 'walk') { if (!has(function (x) { return x.k === 'walk' && (x.team === b.dept || x.team === 'all'); })) R.push({ id: rid(), k: 'walk', team: b.dept, day: day, often: often, from: from, from10: 1 }); }
      else if (b.t === 'one' && b.pid) { if (!has(function (x) { return x.k === 'one' && x.who === 'p:' + b.pid; })) R.push({ id: rid(), k: 'one', who: 'p:' + b.pid, topic: 'usual', day: 'any', often: 'w1', from: S.week, from10: 1 }); }
      else { kept++; return; }
      E.stopRepeat(S, r.id); made++;
    });
    if (made || kept) E.log(S, 'info', first10(sec.name) + ' took over your repeating blocks: ' + (made ? made + ' now run as rule' + (made === 1 ? '' : 's') : 'none could become a rule') + (kept ? ', ' + kept + ' stay' + (kept === 1 ? 's' : '') + ' as before (no rule covers ' + (kept === 1 ? 'it' : 'them') + ')' : '') + '. Change them under Rules.', { ic: 'secretary', pid: sec.id });
    return { made: made, kept: kept };
  };
  var boardWeek10 = E.boardWeek;
  E.boardWeek = function (S) { var r = boardWeek10.apply(this, arguments); E.secAdopt10(S); return r; };   /* after this Monday's booking: the new rules start next week, so nothing is booked twice */

  /* ---------- Task 9 (15, 16): networking and outreach, an own-work line with no weekly need; short names for the effect chips ---------- */
  D.OWN_FREE10 = [{ id: 'network', name: 'Networking and outreach', skill: 'cus', why: 'Events, networking and reaching out to people outside the company. It has no weekly need.',
    buff: 'A block or two a week: a chance of a new lead, and stronger candidates the next time you ask for some.', risk: 'Three or more in a week: you are out of the office too much, and every team is less sure of the direction.' }];
  D.OWN_SHORT.network = 'networking';
  D.OWN_CHIP10 = {
    strategy: { buff: 'Alignment rises faster', risk: 'Uncertainty up' }, clients: { buff: 'Extra deals, happier accounts', risk: 'Sales morale down' },
    bank: { buff: 'Credit line up', risk: 'Audit risk up' }, mgmt: { buff: 'Hand-offs fail less', risk: 'Managers\' load up' },
    network: { buff: 'Leads, stronger candidates', risk: 'Alignment slips' }
  };
  var describe10 = E.describeBlock;
  E.describeBlock = function (S, b) { if (b && b.t === 'own' && b.task === 'network') return { type: 'own', label: 'Networking and outreach', sub: 'Own work' }; return describe10.apply(this, arguments); };
  E.ownNet10 = function (S, n) {
    var out = { blocks: n || 0, lead: 0, cand: 0, away: 0 }; if (!n) return out;
    var c = E.me(S), L = E.sk(c, 'cus'), p = E.clamp(.3 + .08 * (L - 2) - (c.stress > 75 ? .06 : 0), .12, .7), wins = 0, name = '';
    for (var i = 0; i < Math.min(n, 2); i++) if (E.rnd(S) < p) wins++;
    if (wins && E.prospect10 && S.clients && S.clients.filter(function (k) { return k.st === 'lead' || k.st === 'proposal'; }).length < 6) { var pl = E.prospect10(S, 'lead'); S.clients.push(pl); out.lead = 1; name = pl.name; }
    S.netCand10 = 1; out.cand = 1;
    E.log(S, out.lead ? 'good' : 'info', 'Networking and outreach: ' + (out.lead ? 'a new lead, ' + name + '.' : 'no lead this week.') + ' The next candidates you ask for will be stronger.', { ic: 'brief' });
    if (n >= 3) {
      out.away = n - 2;
      E.unitOrder(S).forEach(function (d) { if (S.depts[d]) S.depts[d].align = E.clamp(S.depts[d].align - 1.5 * out.away, 0, 100); });
      E.log(S, 'bad', 'You were out of the office a lot this week: every team is less sure of the direction.', { ic: 'brief', nofix: 1 });
    }
    return out;
  };
  var ownExtra10 = E.ownExtra;
  E.ownExtra = function (S) { var r = ownExtra10.apply(this, arguments); if (S && !S.legacy9) E.ownNet10(S, (S.wk && S.wk.own && S.wk.own.network) || 0); return r; };
  var genCand10 = E.genCandidates;
  E.genCandidates = function (S, posId) {
    var before = {}; ((S && S.cands) || []).forEach(function (c) { before[c.id] = 1; });
    var r = genCand10.apply(this, arguments);
    if (S && S.netCand10 > 0) {
      var q = S.pos[posId], top = null, fresh = (S.cands || []).filter(function (c) { return !before[c.id] && c.forPos === posId; });
      ((q && q.tasks) || []).forEach(function (t) { if (!top || t.req > top.req) top = t; });
      fresh.forEach(function (c) {
        var k = top && c.person.skills[top.skill] ? top.skill : Object.keys(c.person.skills)[0];
        if (k) { c.person.skills[k].l = Math.min(5, c.person.skills[k].l + 1); if (c.claimed && c.claimed[k] != null) c.claimed[k] = Math.min(5, Math.max(c.claimed[k], c.person.skills[k].l)); }
        c.net10 = 1;
      });
      if (fresh.length) S.netCand10 = 0;
    }
    return r;
  };

    /* someone who has accepted an offer is not on the payroll until the week they start */
  var payroll10 = E.payroll;
  E.payroll = function (S) { var t = payroll10.apply(this, arguments); E.people(S).forEach(function (p) { if (p.offWhy === 'start' && p.sick > 0) t -= p.salary; }); return t; };

  /*V10-RULES*/

  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
