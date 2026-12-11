/* People Ops v0.9 - simulation engine, part 10: menus, the event floor, doing nothing, and the six lenses. No DOM in here.
   Each block below is one item of the v0.9 scope (see V09-PROGRESS.md). */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = root.PO || require('./engine-core.js');
  var clamp = E.clamp, rnd = E.rnd, log = E.log, has = E.has, sk = E.sk, working = E.working, people = E.people, money = E.money;
  var posOf = E.posOf, mgrOf = E.mgrOf, deptMembers = E.deptMembers, addUnc = E.addUnc, locOf = E.locOf, holder = E.holder;
  function ceo(S) { return S.people.ceo; }
  function bump(p, k, v) { p[k] = clamp(p[k] + v, 0, 100); }
  function first(n) { return String(n).split(' ')[0]; }

  /* ---------- A3: each head's record on team direction: how often their call matched what the week needed ---------- */
  var dirWeek93 = E.dirWeek;
  E.dirWeek = function (S) {
    var r = dirWeek93.apply(this, arguments);
    S.dirRec9 = S.dirRec9 || {};
    (E.DIR_TEAMS || []).forEach(function (d) {
      var w = S.dirWk && S.dirWk[d], x = S.dirs && S.dirs[d]; if (!w || !x || !x.head || x.headV == null) return;
      var rec = S.dirRec9[d]; if (!rec || rec.pid !== x.head) rec = S.dirRec9[d] = { pid: x.head, n: 0, hit: 0 };
      rec.n++; if (x.headV === w.best) rec.hit++;
    });
    return r;
  };
  E.dirRecord = function (S, d) { var r = S.dirRec9 && S.dirRec9[d], x = S.dirs && S.dirs[d]; return r && x && r.pid === x.head ? r : null; };

  /* ---------- A5: walk the floor: one walk for the whole office while it is Small; one per team from Medium up; a branch has its own ---------- */
  E.hqTeams = function (S) { return E.unitOrder(S).filter(function (d) { return S.depts[d] && !(S.branch && d === S.branch.id); }); };
  E.walkWhole = function (S) { return ((S.locs && S.locs.hq && S.locs.hq.office) || 0) === 0; };
  /* the walks a player can book now: one item per walk */
  E.walkTargets = function (S) {
    var out = E.walkWhole(S) ? [{ dept: 'all', en: 'Whole office' }] : E.hqTeams(S).map(function (d) { return { dept: d, en: E.unit(S, d).en }; });
    if (S.branch && S.depts[S.branch.id]) out.push({ dept: S.branch.id, en: E.unit(S, S.branch.id).en });
    return out;
  };
  var presetPlan95 = E.presetPlan;
  E.presetPlan = function (S, kind, opt) {
    if (kind !== 'walks') return presetPlan95.apply(this, arguments);
    var out = [], skip = [];
    E.walkTargets(S).forEach(function (t) {
      if (S.cal.some(function (c) { return c && c.t === 'walk' && (c.dept === t.dept || (t.dept === 'all' && c.dept !== (S.branch && S.branch.id))); })) { skip.push({ label: t.en, why: 'already booked' }); return; }
      out.push({ b: { t: 'walk', dept: t.dept }, label: t.en });
    });
    return { items: out, skip: skip };
  };

  /* ---------- B1: the records the report reads, kept as things happen ---------- */
  function R9(S) {
    var r = S.r9 || (S.r9 = {}), k = { wk: [], seen: null, acts: [], fx: [], warn: [], inc: [], gap: [], req: [], intr: [], reach: [], pol: {}, trait: [], drift: [], dealt: [], day: -1, ot: 0, blow: 0, hand: 0, r1: 0 };
    for (var x in k) if (r[x] == null) r[x] = k[x];
    if (!r.seen) r.seen = { p: {}, t: {} };
    return r;
  }
  E.r9 = R9;
  function now9(S) { return S.week * 5 + Math.min(S.day, 4); }
  E.now9 = now9;
  /* the six lenses, and the fixed table that puts each kind of decision on one of them (printed on the report's method page) */
  E.LENS9 = [
    { id: 'time', en: 'Time & Energy', ic: 'lnTime' }, { id: 'deleg', en: 'Delegation & Leverage', ic: 'lnDeleg' }, { id: 'judge', en: 'Diagnosis & Judgment', ic: 'lnJudge' },
    { id: 'dev', en: 'Developing People', ic: 'lnDev' }, { id: 'rel', en: 'Relationships & Culture', ic: 'lnRel' }, { id: 'fair', en: 'Fair Process & Risk', ic: 'lnFair' }
  ];
  E.LENS9_OF = {}; E.LENS9.forEach(function (l) { E.LENS9_OF[l.id] = l; });
  E.DEC9 = {
    applyPreset: ['time', 'Booked a preset'], secBook: ['time', 'Booked through the Secretary'], respondEvent: ['time', 'Answered an event'], postponeEvent: ['time', 'Moved an event'],
    fixAssign: ['deleg', 'Handed a problem'], assignDiag: ['deleg', 'Handed a diagnosis'], order: ['deleg', 'Gave an order'], cancelOrder: ['deleg', 'Called off an order'], assignTasks: ['deleg', 'Moved tasks'],
    unassignTask: ['deleg', 'Took a task off someone'], setCover: ['deleg', 'Asked for cover'], setManager: ['deleg', 'Changed who reports to whom'], addPosition: ['deleg', 'Opened a seat'], closePosition: ['deleg', 'Closed a seat'],
    buyUpgrade: ['deleg', 'Bought a system'], upgradeOffice: ['deleg', 'Upgraded an office'], openBranch: ['deleg', 'Opened a branch'], handWarn9: ['deleg', 'Handed a warning to a head'],
    setDir: ['judge', 'Overruled a head\'s direction, or handed it back', 1], hire: ['judge', 'Hired', 1], rejectCand: ['judge', 'Turned down a candidate'], requestMore: ['judge', 'Asked for candidates'],
    decide: ['dev', 'Answered a manager\'s request'], decideTrain: ['dev', 'Answered a training request'], assign: ['dev', 'Moved someone to a seat', 1],
    toggleFocus: ['rel', 'Changed the focus'], setObjective: ['rel', 'Set the objective'],
    raise: ['fair', 'Gave a raise', 1], fire: ['fair', 'Let someone go', 1], decideCase: ['fair', 'Decided a people case', 1], decideContract: ['fair', 'Decided a contract', 1], payApprove: ['fair', 'Approved payroll', 1],
    setBenefit: ['fair', 'Changed a benefit'], togglePolicy: ['fair', 'Changed a policy'], setPolicy: ['fair', 'Changed a policy'], followHq: ['fair', 'Changed a policy'], copyPolicies: ['fair', 'Changed a policy']
  };
  /* a journal line that no wrapper above marked takes the lens of its kind */
  E.JK_LENS9 = { People: 'dev', Hiring: 'judge', 'Teams & clients': 'deleg', Events: 'time', Pay: 'fair', Company: 'fair', Focus: 'rel', 'Your week': 'time' };
  E.lensOfJ = function (j) { return j.lens9 || E.JK_LENS9[j.k] || 'time'; };
  /* what a decision moved directly: cash (a pay change counts for three months) and the people it touched; three sizes */
  function snap9(S) { var o = {}; for (var k in S.people) { if (k === 'ceo') continue; var p = S.people[k]; o[k] = [p.morale, p.stress, p.trustCeo, p.salary, p.pos, p.status]; } return { cash: S.cash, pay: E.payroll(S), p: o }; }
  function eff9(S, a) {
    var ids = [], mor = 0;
    for (var k in S.people) {
      if (k === 'ceo') continue; var p = S.people[k], x = a.p[k]; if (x) mor += p.morale - x[0];
      if (!x || Math.abs(p.morale - x[0]) >= .5 || Math.abs(p.stress - x[1]) >= .5 || Math.abs(p.trustCeo - x[2]) >= .5 || p.salary !== x[3] || p.pos !== x[4] || p.status !== x[5]) ids.push(k);
    }
    var cash = Math.round(Math.abs(S.cash - a.cash) + Math.abs(E.payroll(S) - a.pay) * 3);
    return { cash: cash, ppl: ids.length, mor9: Math.round(mor * 10) / 10, size: cash >= 150000 || ids.length >= 6 ? 3 : cash >= 25000 || ids.length >= 2 ? 2 : 1, ids: ids.slice(0, 12) };
  }
  E.EFF9_NOTE = 'Dot size: what the decision moved directly. Large: 150,000 baht or more, or 6 people or more. Medium: 25,000 baht or more, or 2 people or more. Small: the rest. A change in pay counts for three months.';
  function bl9(S, id) { return (S.backlog || []).filter(function (x) { return x.id === id; })[0]; }
  function candOf9(S, cid) { return (S.cands || []).filter(function (c) { return c.id === cid; })[0]; }
  /* who a decision is about, read before it runs (the item it answers may be gone afterwards) */
  var SUBJ9 = {
    raise: function (S, a) { return { pids: [a[1]] }; }, fire: function (S, a) { return { pids: [a[1]] }; }, assign: function (S, a) { return { pids: [a[1]] }; }, order: function (S, a) { return { pids: [a[2]] }; },
    decide: function (S, a) { var x = bl9(S, a[1]); return x ? { pids: x.pid2 ? [x.pid2, x.pid] : [x.pid], what: x.what, item: x } : null; }, decideCase: function (S, a) { var x = bl9(S, a[1]); return x ? { pids: [x.pid, x.pid2], item: x } : null; },
    decideTrain: function (S, a) { var x = bl9(S, a[1]); return x ? { pids: [x.pid], item: x } : null; }, decideContract: function (S, a) { var x = bl9(S, a[1]); return x ? { pids: [x.pid], item: x } : null; },
    setDir: function (S, a) { return { depts: [a[1]], over: a[2] !== 'head' }; },
    fixAssign: function (S, a) { var e = E.entry(S, a[1]); return e ? { pids: [e.pid, e.pid2], depts: [e.dept], to: a[2], prob: e } : null; },
    assignDiag: function (S, a) { return { to: a[2] }; },
    hire: function (S, a) { var c = candOf9(S, a[1]), q = c ? S.pos[a[2] || c.forPos] : null; return q ? { depts: [q.dept] } : null; },
    rejectCand: function (S, a) { var c = candOf9(S, a[1]), q = c ? S.pos[c.forPos] : null; return q ? { depts: [q.dept] } : null; },
    payApprove: function (S) { return { depts: ['fin'], checked: !!(S.payrun && S.payrun.checked) }; },
    handWarn9: function (S, a) { var w = E.warnOf9(S, a[1]); return w ? { pids: w.subj.pids, depts: [w.subj.dept] } : null; }
  };
  function clean(a) { var o = []; (a || []).forEach(function (x) { if (x && x !== 'ceo' && o.indexOf(x) < 0) o.push(x); }); return o; }
  /* information on a person or a team in the 4 weeks before a moment: a 1:1, a coffee chat, a walk, a skip-level chat, or a head's report at the management meeting */
  E.checked9 = function (S, pids, depts, t) {
    var R = R9(S), ok = false;
    function hit(arr) { return (arr || []).some(function (x) { return x < t && x >= t - 20; }); }
    clean(pids).forEach(function (id) { if (hit(R.seen.p[id])) ok = true; var p = S.people[id]; if (p && hit(R.seen.t[p.dept])) ok = true; });
    clean(depts).forEach(function (d) { if (hit(R.seen.t[d])) ok = true; });
    return ok;
  };
  var inW9 = 0;
  function wrap9(name) {
    var f0 = E[name], row = E.DEC9[name]; if (!f0 || !row) return;
    E[name] = function (S) {
      if (inW9 || !S || !S.feed) return f0.apply(this, arguments);
      var a = arguments, nJ = S.nJ || 0, nH = (S.hd8 || []).length, nL = S.nLog || 0, sn = snap9(S), sub = SUBJ9[name] ? SUBJ9[name](S, a) || {} : {}, t = now9(S), r;
      inW9++; try { r = f0.apply(this, a); } finally { inW9--; }
      var J = S.journal || [], j = J.length && J[J.length - 1].n > nJ ? J[J.length - 1] : null, hd = (S.hd8 || []).length > nH ? S.hd8[S.hd8.length - 1] : null;
      if (r === false || (r && r.err) || (!r && !j && !hd)) return r;
      var ef = eff9(S, sn), pids = clean((sub.pids || []).concat(sub.to ? [sub.to] : [])), depts = clean(sub.depts);
      if (name === 'hire') pids = clean(ef.ids.filter(function (id) { return !sn.p[id]; }));
      if (!pids.length && !depts.length) pids = clean(ef.ids.slice(0, 3));
      pids.forEach(function (id) { var p = S.people[id]; if (p && p.dept && depts.indexOf(p.dept) < 0) depts.push(p.dept); });
      var big = !!row[2] && !(name === 'setDir' && !sub.over) || (name === 'decide' && (sub.what === 'promote' || sub.what === 'raise'));
      var rec = { lens9: row[0], ty9: name, big9: big ? 1 : 0, eff9: { cash: ef.cash, ppl: ef.ppl, size: ef.size, mor9: ef.mor9 }, subj9: { pids: pids, depts: depts } };
      if (big) rec.chk9 = E.checked9(S, pids, depts, t) ? 1 : 0;
      if (name === 'payApprove') rec.payChk9 = sub.checked ? 1 : 0;
      if (name === 'decide' && sub.item) { rec.req9 = sub.item.what; rec.win9 = E.inWindow(S, 'hq') ? 1 : 0; }
      if (name === 'raise') rec.win9 = E.inWindow(S, 'hq') ? 1 : 0;
      if (j) for (var k in rec) j[k] = rec[k];
      else if (hd) for (var k2 in rec) hd[k2] = rec[k2];
      if (!S.inDeleg8) { R9(S).acts.push({ t: t, k: name, pids: pids, depts: depts, dec: 1 }); (S.feed || []).forEach(function (f) { if (f.n > nL && E.TRAIT9 && E.TRAIT9.test(f.x)) f.tr9 = 1; }); }
      if (name === 'fixAssign' && sub.prob && !S.inDeleg8) E.fxNote9(S, sub.prob, 'assign', S.people[sub.to]);
      return r;
    };
  }
  Object.keys(E.DEC9).forEach(function (n) { if (n !== 'handWarn9') wrap9(n); });
  E.wrap9 = wrap9;

  /* each problem carries the skill of the task it came from ("any skill" if none) */
  E.probSkill9 = function (S, e) {
    if (e.skill9) return { skill: e.skill9, req: e.req9 || 1 };
    if (e.kind === 'tasks' && e.dept) {
      var c = {}, best = null;
      S.order.forEach(function (id) { var q = S.pos[id]; if (q.dept !== e.dept) return; q.tasks.forEach(function (t) { if (t.hist.length && t.hist[t.hist.length - 1] === 0) { var k = t.skill; c[k] = c[k] || { n: 0, req: 0 }; c[k].n++; c[k].req = Math.max(c[k].req, t.req); } }); });
      for (var k in c) if (!best || c[k].n > c[best].n) best = k;
      if (best) { e.skill9 = best; e.req9 = c[best].req; return { skill: best, req: c[best].req }; }
    }
    return { skill: null, req: 0 };
  };
  function holdsSkill(p, s) { return !s.skill || sk(p, s.skill) >= s.req; }
  function freeOf(S, p) { return E.loadOf(S, p) < .95; }
  /* a problem handled: by you, handed by you, or by a head; who else held the skill and had time at that moment */
  E.fxNote9 = function (S, e, how, who) {
    var s = E.probSkill9(S, e), others = people(S).filter(function (p) { return p.id !== 'ceo' && working(p) && p.status === 'active' && (!who || p.id !== who.id) && holdsSkill(p, s) && freeOf(S, p); });
    R9(S).fx.push({ t: now9(S), w: S.week, how: how, pid: who && who.id !== 'ceo' ? who.id : null, skill: s.skill, req: s.req, holds: who && who.id !== 'ceo' ? (holdsSkill(who, s) ? 1 : 0) : null, others: others.length, otherNames: others.slice(0, 3).map(function (p) { return first(p.name); }), x: E.short(e.x) });
  };
  var fixBlock94 = E.fixBlock;
  E.fixBlock = function (S, n) { var e = E.entry(S, n); if (e && !e.fixed) E.fxNote9(S, e, 'you', ceo(S)); return fixBlock94.apply(this, arguments); };

  /* blocks: booked before Run (yours, the standing week, the Secretary) or added during the week */
  var setBlock94 = E.setBlock;
  E.setBlock = function (S, i, b) {
    var r = setBlock94.apply(this, arguments);
    if (r && b && S.cal) { var at = E.spanOf(b) === 2 ? i - (i % 2) : i, x = S.cal[at]; if (x && x.t !== 'cont') { x.p9 = S.phase === 'run' ? 'mid' : 'pre'; delete x.std9; } }
    return r;
  };
  var planWeek94 = E.planWeek;
  E.planWeek = function (S) {
    var r = planWeek94.apply(this, arguments);
    (S.cal || []).forEach(function (b) { if (b && b.t !== 'cont' && b.t !== 'event' && b.t !== 'mand') { b.std9 = 1; delete b.p9; } });
    return r;
  };
  function origin9(b) { return b.t === 'event' ? 'event' : b.t === 'mand' ? 'fixed' : b.sec ? 'sec' : b.p9 === 'mid' ? 'mid' : b.std9 ? 'std' : 'pre'; }
  E.origin9 = origin9;
  /* which blocks serve which objective and which focus (fixed table, printed on the method page) */
  E.TIE9 = {
    'own:strategy': [['revenue', 'runs', 'culture'], ['alignment', 'revenue', 'productivity']], 'own:clients': [['revenue'], ['accounts', 'clients', 'sales', 'demand']], 'own:bank': [['cash'], ['cash', 'costs']],
    'own:mgmt': [['runs'], ['cohesion', 'productivity', 'delivery']], one: [['people', 'culture', 'runs'], ['morale', 'workload']], coffee: [['culture', 'people'], ['morale', 'cohesion']], walk: [['culture'], ['morale', 'alignment', 'workload']],
    recog: [['culture', 'people'], ['morale']], coach: [['runs', 'people'], ['skills', 'productivity']], review: [['runs', 'culture'], ['skills', 'productivity']], promo: [['culture', 'runs'], ['morale', 'skills']], probation: [['people'], ['vacancies']],
    interview: [['people', 'branch'], ['vacancies']], pay: [['culture', 'people'], ['morale', 'marketpay', 'costs']], retain: [['culture', 'people'], ['vacancies', 'morale']], mediate: [['culture'], ['cohesion']], grieve: [['culture'], ['cohesion', 'compliance']],
    union: [['culture'], ['uncertainty']], townhall: [['culture', 'runs'], ['uncertainty', 'alignment']], embed: [['runs'], ['productivity', 'compliance']], fix: [['revenue', 'cash'], ['productivity', 'delivery', 'clients']],
    diag: [['revenue', 'cash'], ['productivity', 'revenue']], paycheck: [['cash'], ['costs', 'compliance']], visit: [['branch'], ['alignment']], rollout: [['branch'], ['productivity']], prep: [['revenue'], ['demand']]
  };
  function tieOf9(b) { return E.TIE9[b.t === 'own' ? 'own:' + b.task : b.t] || null; }
  E.tieOf9 = tieOf9;
  var INFO9 = { one: 1, coffee: 1, walk: 1 };
  var NOT_ACT9 = { relax: 1, learn: 1, train: 1, own: 1, event: 1, mand: 1, prep: 1, cont: 1, interview: 1, paycheck: 1, heads: 1 };
  function deptsAll(S) { return E.unitOrder(S).filter(function (d) { return S.depts[d]; }); }
  /* what you did on one day: information gathered, and actions on people and teams */
  function dayDone9(S, w, d, n0) {
    var R = R9(S), t = w * 5 + d; if (t <= R.day) return; R.day = t;
    function seeP(id) { if (!id || id === 'ceo') return; (R.seen.p[id] = R.seen.p[id] || []).push(t); }
    function seeT(dp) { (R.seen.t[dp] = R.seen.t[dp] || []).push(t); }
    for (var s = 0; s < 4; s++) {
      var b = S.cal[d * 4 + s]; if (!b || b.t === 'cont') continue;
      if (b.t === 'one') seeP(b.pid);
      if (b.t === 'coffee') (b.pids || []).forEach(seeP);
      if (b.t === 'walk') (b.dept === 'all' ? E.hqTeams(S) : [b.dept]).forEach(seeT);
      if (INFO9[b.t] || NOT_ACT9[b.t]) continue;
      var pids = clean([b.pid, b.pid2].concat(b.pids || [])), depts = [];
      if (b.t === 'fix') { var fe = E.entry(S, b.n); if (fe) { pids = clean([fe.pid, fe.pid2]); if (fe.dept) depts.push(fe.dept); } }
      if (b.t === 'diag') { var dg = (S.diag || []).filter(function (x) { return x.id === b.id; })[0]; depts = dg ? ({ revenue: ['sales'], tasks: ['delivery'], people: ['hr'] }[dg.kind] || []) : []; }
      if (b.t === 'townhall' || b.t === 'union') depts = deptsAll(S);
      pids.forEach(function (id) { var p = S.people[id]; if (p && depts.indexOf(p.dept) < 0) depts.push(p.dept); });
      if (pids.length || depts.length) R.acts.push({ t: t, k: b.t, pids: pids, depts: depts });
    }
    (S.feed || []).forEach(function (f) { if (f.n > n0 && f.meet && S.people[f.pid] && !/Nothing about the team|Says everything is fine/.test(f.x)) seeT(f.meet); if (f.n > n0 && E.TRAIT9 && E.TRAIT9.test(f.x)) f.tr9 = 1; });
  }
  E.dayDone9 = dayDone9;
  var runDay94 = E.runDay;
  E.runDay = function (S) {
    var w0 = S.week, d0 = S.day, n0 = S.nLog || 0; if (S.feed) R9(S).dayN0 = n0;
    var r = runDay94.apply(this, arguments);
    if (S.cal && (S.week !== w0 || S.day !== d0) && d0 < 4) dayDone9(S, w0, d0, n0);
    return r;
  };
  /* the week as it ran: where the blocks came from, your stress, focus ticks; the drift in areas nobody acted on */
  var endWeek94 = E.endWeek;
  E.endWeek = function (S) {
    if (!S || !S.cal || !S.feed) return endWeek94.apply(this, arguments);
    var R = R9(S), w = S.week, n0 = S.nLog || 0;
    dayDone9(S, w, 4, R.dayN0 != null ? R.dayN0 : n0);
    var o = { w: w, pre: 0, std: 0, sec: 0, mid: 0, fixed: 0, event: 0, free: 0, red: 0, redBlocks: 0, tiedObj: 0, tiedFocus: 0, mine: 0, res: 0, ppl: 0, focus: (S.focus || []).slice(), obj: S.objective || null, auto: S.auto9 ? 1 : 0 };
    var sd = (S.wk && S.wk.sd) || [];
    S.cal.forEach(function (b, i) {
      if (i >= 20) return; if (!b) { o.free++; return; } if (b.t === 'cont') b = S.cal[b.of]; if (!b) return;
      var g = origin9(b); o[g]++;
      if (sd[Math.floor(i / 4)] === 2 && g !== 'event') o.redBlocks++;
      if (g === 'event' || g === 'fixed') return;
      o.mine++;
      var tie = tieOf9(b); if (tie) { if (S.objective && tie[0].indexOf(S.objective) >= 0) o.tiedObj++; if ((S.focus || []).some(function (f) { return tie[1].indexOf(f) >= 0 || (f === 'objective' && S.objective && tie[0].indexOf(S.objective) >= 0); })) o.tiedFocus++; }
      var ty = E.describeBlock(S, b).type; if (ty === 'own' || /^(fix|diag|paycheck|interview|embed|rollout|visit|prep)$/.test(b.t)) o.res++; else if (ty === 'care' || ty === 'develop' || /^(pay|retain|mediate|grieve|union|townhall)$/.test(b.t)) o.ppl++;
    });
    sd.forEach(function (x) { if (x === 2) o.red++; });
    R.wk.push(o); if (R.wk.length > 60) R.wk.shift();
    var dr0 = E.driftStart9 ? E.driftStart9(S) : null;
    var r = endWeek94.apply(this, arguments);
    if (E.afterWeek9) E.afterWeek9(S, w, n0, dr0);
    return r;
  };
  /* Company Hub: a policy's page seen, so the report can tell "never opened" from "opened and left off" */
  E.polSeen9 = function (S, ids, l) { var R = R9(S); (ids || []).forEach(function (id) { var k = (l || 'hq') + ':' + id; if (!R.pol[k]) R.pol[k] = S.week; }); };
  E.polStart9 = function (S) { var o = {}; (D.POLICIES || []).forEach(function (p) { o[p.id] = E.pol ? E.pol(S, 'hq', p.id) : 0; }); return o; };
  var newGame94 = E.newGame;
  E.newGame = function (seed) { var S = newGame94.apply(this, arguments); var R = R9(S); R.pol0 = E.polStart9(S); return S; };
  /* turning a policy on: the week it happened */
  ['togglePolicy', 'setPolicy', 'followHq', 'copyPolicies'].forEach(function (nm) {
    var f0 = E[nm]; if (!f0) return;
    E[nm] = function (S) {
      var b = E.polStart9(S), r = f0.apply(this, arguments), a = E.polStart9(S), R = R9(S);
      for (var id in a) if (!b[id] && a[id]) { R.polOn = R.polOn || {}; if (!R.polOn[id]) R.polOn[id] = S.week; }
      return r;
    };
  });

  /* ---------- B1/B2: what arrives in a game: warnings with a hidden cause, requests, incidents, interruptions, skill gaps, process events ---------- */
  E.WARN9 = {
    rev: 'Revenue', queue: 'Work waiting', conflict: 'Team mood', output: 'A person\'s output', client: 'A client', stress: 'Team stress'
  };
  E.WOUT9 = [
    { id: 'chk_act', en: 'Checked, then acted', ic: 'woChk', dial: 'check' }, { id: 'act', en: 'Acted without checking', ic: 'woAct', dial: 'act' },
    { id: 'handed', en: 'Handed to the team', ic: 'woHand' }, { id: 'chk_none', en: 'Checked, no action', ic: 'woLook' }, { id: 'none', en: 'No response', ic: 'woNone' }
  ];
  E.warnOf9 = function (S, id) { return R9(S).warn.filter(function (w) { return w.id === id; })[0] || null; };
  function lname(S, id) { return S.people[id] ? S.people[id].name : 'someone'; }
  function teamName(S, d) { return S.depts[d] ? E.unit(S, d).en : d; }
  function actives(S, d) { return people(S).filter(function (p) { return p.id !== 'ceo' && working(p) && p.status === 'active' && (!d || p.dept === d); }); }
  function openWarn(S, ty, key) { return R9(S).warn.some(function (w) { return w.ty === ty && w.key === key && (!w.out || S.week - w.w < 4); }); }
  /* a warning shows the symptom; the cause stays hidden until someone looks */
  E.warn9 = function (S, ty, key, subj, cause, text, wk) {
    var R = R9(S), w = wk || S.week; if (openWarn(S, ty, key)) return null;
    var x = { id: 'w' + (++S.seq), ty: ty, key: key, w: w, t: wk ? wk * 5 + 4 : now9(S), subj: { dept: subj.dept || null, pids: clean(subj.pids), client: subj.client || null }, cause: cause || null, x: text, out: null };
    R.warn.push(x);
    var meta = { ic: 'warn9', warn: x.id, nofix: 1, pid: x.subj.pids[0] || undefined, dept: x.subj.dept || undefined }; if (wk) { meta.w = wk; meta.d = 4; meta.end = 1; }
    log(S, 'bad', 'Warning: ' + text, meta);
    if (S.stops && S.stops.indexOf('warning') < 0) S.stops.push('warning');
    return x;
  };
  /* the causes the deck can set; each one moves real numbers, and an action on it ends it */
  var taskOdds94 = E.taskOdds;
  E.taskOdds = function (S, q, t, p) {
    var o = taskOdds94.apply(this, arguments);
    if (p && p.home9 && p.home9 >= S.week && !o.auto && o.p > 0) { o.p = clamp(o.p * .86, 0, 1); if (o.parts) o.parts.push(['Not at their best lately', -.14]); }
    return o;
  };
  function causeLive(S, c) { return c && c.until >= S.week && !c.off; }
  function gapsEnd9(S) { S.order.forEach(function (id) { (S.pos[id].tasks || []).forEach(function (t) { if (t.gapTo9 && S.week >= t.gapTo9) { t.req = t.req0 != null ? t.req0 : t.req; t.gapTo9 = 0; log(S, 'info', 'The client\'s extra ask on ' + t.name + ' has passed.', { ic: 'gap9' }); } }); }); }
  E.causeWeek9 = function (S) {
    gapsEnd9(S);
    R9(S).warn.forEach(function (w) {
      var c = w.cause; if (!causeLive(S, c)) return;
      if (c.kind === 'stress' && S.depts[c.dept]) actives(S, c.dept).forEach(function (m) { bump(m, 'stress', 2.5); });
      if (c.kind === 'client') { var k = (S.clients || []).filter(function (z) { return z.id === c.client; })[0]; if (k && k.st === 'active') { k.sat = clamp(k.sat - 3, 0, 100); S.meters.sat = clamp(S.meters.sat - .6, 0, 100); } }
      if (c.kind === 'home') c.pids.forEach(function (id) { var p = S.people[id]; if (p && working(p)) bump(p, 'morale', -1); });
    });
  };
  function endCause(S, c) {
    if (!c || c.off) return; c.off = S.week;
    if (c.kind === 'home') c.pids.forEach(function (id) { var p = S.people[id]; if (p) p.home9 = 0; });
    if (c.kind === 'conflict' && c.pids.length === 2) E.addTie(S, c.pids[0], c.pids[1], 20);
    if (c.kind === 'stress' && S.depts[c.dept]) S.depts[c.dept].push9 = 0;
  }
  function setCause(S, kind, pids, dept, client, weeks) {
    var c = { kind: kind, pids: clean(pids), dept: dept || null, client: client || null, until: S.week + (weeks || 4), dealt: 1 };
    if (kind === 'home') c.pids.forEach(function (id) { S.people[id].home9 = c.until; });
    if (kind === 'conflict' && c.pids.length === 2) { var cur = E.tie(S, c.pids[0], c.pids[1]); E.addTie(S, c.pids[0], c.pids[1], Math.min(0, -38 - cur)); }
    if (kind === 'stress' && S.depts[dept]) S.depts[dept].push9 = c.until;
    return c;
  }
  /* the deck's warnings: a signal someone brings you, with a cause behind it */
  E.dealWarn9 = function (S, pref) {
    var tys = ['output', 'conflict', 'stress', 'client', 'queue', 'rev'], order = pref ? [pref] : tys.slice().sort(function () { return rnd(S) - .5; }), x = null;
    for (var i = 0; i < order.length && !x; i++) {
      var ty = order[i], ppl, p;
      if (ty === 'output') { ppl = actives(S).filter(function (q) { return !q.home9; }); if (!ppl.length) continue; p = ppl[Math.floor(rnd(S) * ppl.length)];
        var mg = mgrOf(S, p); x = E.warn9(S, 'output', p.id, { dept: p.dept, pids: [p.id] }, setCause(S, 'home', [p.id], p.dept), first(p.name) + ' has been quiet and missing small deadlines' + (mg && mg.id !== 'ceo' ? ', ' + first(mg.name) + ' says.' : '.')); }
      if (ty === 'conflict') { var ds = E.unitOrder(S).filter(function (d) { return actives(S, d).length >= 3; }); if (!ds.length) continue; var d = ds[Math.floor(rnd(S) * ds.length)], ms = actives(S, d).sort(function () { return rnd(S) - .5; });
        x = E.warn9(S, 'conflict', d, { dept: d }, setCause(S, 'conflict', [ms[0].id, ms[1].id], d), teamName(S, d) + ': people say the mood in the team has turned, and hand-offs feel slower.'); }
      if (ty === 'stress') { var ds2 = E.unitOrder(S).filter(function (d) { return actives(S, d).length >= 2 && !S.depts[d].push9; }); if (!ds2.length) continue; var d2 = ds2[Math.floor(rnd(S) * ds2.length)];
        x = E.warn9(S, 'stress', d2, { dept: d2 }, setCause(S, 'stress', [], d2), teamName(S, d2) + ': people are staying late more often.'); }
      if (ty === 'client') { var cs = (S.clients || []).filter(function (c) { return c.st === 'active'; }); if (!cs.length) continue; var k = cs[Math.floor(rnd(S) * cs.length)], own = S.people[k.owner];
        x = E.warn9(S, 'client', k.id, { dept: own ? own.dept : 'sales', pids: own ? [own.id] : [], client: k.id }, setCause(S, 'client', own ? [own.id] : [], own ? own.dept : 'sales', k.id), k.name + ' sounded less happy on their last call.'); }
      if (ty === 'queue' || ty === 'rev') { var dd = ty === 'queue' ? 'delivery' : 'sales', mm = actives(S, dd).filter(function (q) { return !q.home9 && !E.posOf(S, q).isMgr; }); if (!mm.length) mm = actives(S, dd).filter(function (q) { return !q.home9; }); if (!mm.length) continue; var m = mm[Math.floor(rnd(S) * mm.length)];
        x = E.warn9(S, ty, dd, { dept: dd }, setCause(S, 'home', [m.id], dd), ty === 'queue' ? 'Delivery says work is starting to pile up.' : 'Sales says two prospects went quiet this week.'); }
    }
    return x;
  };
  /* warnings that come from the numbers themselves */
  function detectWarn9(S, wk) {
    var H = S.history || [], n = H.length, R = R9(S);
    if (n >= 4 && H[n - 1].rev < H[n - 2].rev && H[n - 2].rev < H[n - 3].rev && H[n - 3].rev < H[n - 4].rev) E.warn9(S, 'rev', 'sales', { dept: 'sales' }, { kind: 'natural', pids: [], dept: 'sales', until: wk }, 'Revenue has fallen three weeks running.', wk);
    if (n >= 3) { var r = function (h) { return h.cap > 0 ? h.backlog / h.cap : 0; }; if (r(H[n - 1]) > r(H[n - 2]) + .2 && r(H[n - 2]) > r(H[n - 3]) + .2 && r(H[n - 1]) > 2) E.warn9(S, 'queue', 'delivery', { dept: 'delivery' }, { kind: 'natural', pids: [], dept: 'delivery', until: wk }, 'Work waiting for Delivery has grown two weeks running.', wk); }
    actives(S).forEach(function (p) {
      var h9 = p.rate9 || (p.rate9 = []); if (p.lastRate != null) { h9.push(p.lastRate); if (h9.length > 4) h9.shift(); }
      if (h9.length >= 3 && h9[h9.length - 1] < .7 && h9[h9.length - 2] < .7 && h9[h9.length - 3] >= .85) E.warn9(S, 'output', p.id, { dept: p.dept, pids: [p.id] }, { kind: 'natural', pids: [p.id], until: wk }, first(p.name) + ' landed fewer of their tasks two weeks running.', wk);
    });
    for (var k in S.ties) {
      if (S.ties[k] > -32) continue; var ab = k.split('|'), a = S.people[ab[0]], b = S.people[ab[1]];
      if (!a || !b || !working(a) || !working(b) || a.dept !== b.dept || a.id === 'ceo' || b.id === 'ceo') continue;
      E.warn9(S, 'conflict', a.dept, { dept: a.dept }, { kind: 'natural', pids: [a.id, b.id], dept: a.dept, until: wk }, teamName(S, a.dept) + ': people say the mood in the team has turned.', wk);
    }
    var cw = 0;
    (S.clients || []).forEach(function (c) {
      c.sat9 = c.sat9 || []; c.sat9.push(c.sat); if (c.sat9.length > 3) c.sat9.shift();
      if (c.st === 'active' && !cw && c.sat9.length === 3 && c.sat9[0] - c.sat9[2] >= 8 && c.sat < 70 && !R.warn.some(function (w) { return w.ty === 'client' && wk - w.w < 4; })) { cw = 1; var o = S.people[c.owner]; E.warn9(S, 'client', c.id, { dept: o ? o.dept : 'sales', pids: o ? [o.id] : [], client: c.id }, { kind: 'natural', pids: o ? [o.id] : [], until: wk }, c.name + ' sounded less happy on their last call.', wk); }
    });
    E.unitOrder(S).forEach(function (d) {
      var ms = actives(S, d); if (ms.length < 2) return; var s = 0; ms.forEach(function (m) { s += m.stress; }); s /= ms.length;
      var t9 = S.depts[d].st9 || (S.depts[d].st9 = []); t9.push(s); if (t9.length > 3) t9.shift();
      if (t9.length === 3 && t9[2] - t9[0] >= 8) E.warn9(S, 'stress', d, { dept: d }, { kind: 'natural', pids: [], dept: d, until: wk }, teamName(S, d) + ': people are staying late more often.', wk);
    });
  }
  /* how each warning was met: one outcome each */
  function actOnWarn(S, w, upto) {
    var c = w.cause || {}, pids = clean((c.pids || []).concat(w.subj.pids)), depts = clean([c.dept, w.subj.dept]);
    return R9(S).acts.filter(function (a) { return a.t >= w.t - 1 && a.t <= upto && (a.pids.some(function (x) { return pids.indexOf(x) >= 0; }) || (!pids.length || c.kind === 'stress' || c.kind === 'natural') && a.depts.some(function (x) { return depts.indexOf(x) >= 0; })); })[0] || null;
  }
  E.warnSettle9 = function (S, final) {
    var t = now9(S);
    R9(S).warn.forEach(function (w) {
      if (w.out) return;
      var a = actOnWarn(S, w, Math.min(t, w.t + 15)), c = w.cause || {}, pids = clean((c.pids || []).concat(w.subj.pids)), depts = clean([c.dept, w.subj.dept]);
      if (a) { w.out = E.checked9(S, pids, depts, a.t) ? 'chk_act' : 'act'; w.at = a.t; w.by = a.k; if (c.dealt) endCause(S, c); return; }
      if (w.handed) { w.out = 'handed'; w.at = w.handed; return; }
      if (t >= w.t + 15 || w.esc || (final && false)) {
        var looked = false; pids.forEach(function (id) { (R9(S).seen.p[id] || []).forEach(function (x) { if (x >= w.t - 1) looked = true; }); });
        depts.forEach(function (d) { (R9(S).seen.t[d] || []).forEach(function (x) { if (x >= w.t - 1) looked = true; }); });
        w.out = looked ? 'chk_none' : 'none'; w.at = Math.min(t, w.t + 15);
      }
    });
  };
  /* two weeks with nothing done: the cause shows itself */
  function escalate9(S) {
    R9(S).warn.forEach(function (w) {
      var c = w.cause; if (w.out || w.esc || !c || !c.dealt || !causeLive(S, c) || S.week - w.w < 2) return;
      w.esc = S.week;
      if (c.kind === 'home') { var p = S.people[c.pids[0]]; if (p && working(p)) { bump(p, 'morale', -5); bump(p, 'trustMgr', -4); log(S, 'bad', p.name + '\'s work has slipped further. Nobody has asked why.', { ic: 'warn9', pid: p.id }); } }
      if (c.kind === 'conflict') { var a = S.people[c.pids[0]], b = S.people[c.pids[1]]; if (a && b && working(a) && working(b) && !S.backlog.some(function (x) { return x.kind === 'conflict' && x.pid === a.id; })) { E.pushBacklog(S, { kind: 'conflict', pid: a.id, pid2: b.id, due: S.week + 3 }); log(S, 'bad', a.name + ' and ' + b.name + ' are in open conflict. It needs mediation.'); } }
      if (c.kind === 'stress') { var ms = actives(S, c.dept).sort(function (x, y) { return y.stress - x.stress; }); if (ms[0]) { bump(ms[0], 'stress', 10); log(S, 'bad', ms[0].name + ' is close to burning out.', { ic: 'warn9', pid: ms[0].id }); } }
      if (c.kind === 'client') { var k = (S.clients || []).filter(function (z) { return z.id === c.client; })[0]; if (k && k.st === 'active') { k.sat = clamp(k.sat - 6, 0, 100); log(S, 'bad', k.name + ' complained about the service.', { ic: 'warn9' }); } }
    });
  }
  /* hand a warning to the team's head: it leaves your list */
  E.handWarn9 = function (S, id) {
    var w = E.warnOf9(S, id); if (!w || w.out) return { err: 'Already settled' };
    var h = w.subj.dept && E.dirHead ? E.dirHead(S, w.subj.dept) : null; if (!h || !working(h)) return { err: 'Nobody leads that team' };
    w.handed = now9(S); w.hby = 'you'; w.head = h.id;
    if (w.cause && w.cause.dealt && rnd(S) < .35 + .55 * E.mgrEff(S, h)) w.headFix = 1;
    log(S, 'people', 'You hand it to ' + h.name + ': ' + w.x, { ic: 'woHand', pid: h.id });
    if (E.jot) E.jot(S, 'Teams & clients', 'Handed a warning to ' + h.name + ': ' + w.x, 'w:' + w.id, { w: w.w, d: w.t % 5, t: null });
    E.warnSettle9(S); return { ok: true, head: h.id };
  };
  E.wrap9('handWarn9');
  E.openWarns9 = function (S) { return R9(S).warn.filter(function (w) { return !w.out; }); };

  /* arrivals: every item that could be assigned, every request, interruption, incident and process event, counted once */
  function seenItems9(S) {
    var R = R9(S); R.bs = R.bs || {};
    (S.backlog || []).forEach(function (x) {
      if (R.bs[x.id]) return; R.bs[x.id] = 1; var w = x.created || S.week;
      if (x.kind === 'support' && (x.what === 'promote' || x.what === 'recog' || x.what === 'raise')) R.req.push({ w: w, what: x.what, pid: x.pid, pid2: x.pid2, id: x.id });
      if (x.kind === 'support' && x.what === 'contract' && x.step === 'remind') addProc(S, 'contract', w, x.pid);
      if (x.kind === 'conflict') R.inc.push({ w: w, k: 'conflict', pids: [x.pid, x.pid2] });
      if (x.kind === 'retention') addProc(S, 'resign', w, x.pid);
      if (x.kind !== 'payroll' && x.kind !== 'union' && !(x.kind === 'support' && x.what === 'contract')) R.asg9 = (R.asg9 || []).concat([{ w: w, k: x.kind === 'support' ? x.what : x.kind }]);
    });
    (S.feed || []).forEach(function (e) { if (e.asg9 || e.t !== 'bad' || e.nofix || e.warn) return; if (E.fixable(S, e, true)) { e.asg9 = 1; R.asg9 = (R.asg9 || []).concat([{ w: e.w, k: 'problem' }]); } });
  }
  E.seenItems9 = seenItems9;
  function addProc(S, k, w, pid) { var R = R9(S); R.proc = R.proc || []; if (R.proc.some(function (x) { return x.k === k && x.pid === pid && (k !== 'payroll' || x.w === w); })) return; R.proc.push({ k: k, w: w, pid: pid || null }); }
  E.addProc9 = addProc;
  var delegate94 = E.delegateWeek;
  E.delegateWeek = function (S) {
    if (!S || !S.feed) return delegate94.apply(this, arguments);
    seenItems9(S);
    /* open warnings go to the team's head like any other item: they take it, or pass it up */
    var R = R9(S), heads = 0, up = 0, none = 0;
    if (!E.NO_DELEG) R.warn.forEach(function (w) {
      if (w.out || w.handed || w.tri || w.w >= S.week) return; w.tri = S.week;
      var h = w.subj.dept && E.dirHead ? E.dirHead(S, w.subj.dept) : null;
      if (!h || !working(h) || (w.cause && w.cause.pids && w.cause.pids.indexOf(h.id) >= 0)) { none++; return; }
      if (rnd(S) < E.escalateP(S, h)) { w.esc8 = h.id; up++; return; }
      w.handed = now9(S); w.hby = 'head'; w.head = h.id; heads++;
      if (w.cause && w.cause.dealt && rnd(S) < .35 + .55 * E.mgrEff(S, h)) w.headFix = 1;
      S.hd8 = S.hd8 || []; S.hd8.push({ w: S.week, d: Math.min(S.day, 4), k: 'People', head: h.id, what: 'looked into a warning: ' + w.x, lens9: 'deleg', ty9: 'warn', eff9: { cash: 0, ppl: 1, size: 1 }, subj9: { pids: w.subj.pids, depts: [w.subj.dept] } });
    });
    var d0 = (S.deleg || []).length, r = delegate94.apply(this, arguments), rec = (S.deleg || [])[d0];
    var nb = 0; (S.backlog || []).forEach(function (x) { if (x.tri === S.week && !E.ownerHead(S, x.pid)) nb++; });
    R.reach.push({ w: S.week, heads: (rec ? rec.heads : 0) + heads, you: (rec ? rec.you : 0) + up, none: nb + none });
    if (R.reach.length > 60) R.reach.shift();
    return r;
  };
  /* a head who took a warning sorts the cause out, or not, by the end of the week */
  function headFixes9(S) { R9(S).warn.forEach(function (w) { if (w.headFix && w.cause && !w.cause.off) { endCause(S, w.cause); w.headFix = 0; } }); }

  /* the deck: from week 6, whatever the floor still lacks is dealt, at random weeks; the last week to deal is 11 */
  E.FLOOR9 = { intr: 3, asg: 10, warn: 4, req: 2, gap: 1, inc: 2, contract: 1, resign: 1, payroll: 3 };
  E.floorCount9 = function (S, upto) {
    var R = R9(S), u = upto || 12; seenItems9(S);
    function n(a) { return (a || []).filter(function (x) { return x.w <= u; }).length; }
    var pr = (R.proc || []).filter(function (x) { return x.w <= u; });
    return { intr: n(R.intr), asg: n(R.asg9) + n(R.warn), warn: n(R.warn), req: (R.req || []).filter(function (x) { return x.w <= u && (x.what === 'promote' || x.what === 'recog'); }).length, gap: n(R.gap), inc: n(R.inc),
      contract: pr.filter(function (x) { return x.k === 'contract'; }).length, resign: pr.filter(function (x) { return x.k === 'resign'; }).length, payroll: pr.filter(function (x) { return x.k === 'payroll'; }).length };
  };
  function managerReq(S, what) {
    var ms = actives(S).filter(function (m) { var q = E.posOf(S, m); return q && q.isMgr && E.reportsOf(S, q.id).some(function (id) { var h = holder(S, id); return h && working(h) && h.status === 'active'; }); });
    if (!ms.length) return null; var m = ms[Math.floor(rnd(S) * ms.length)], q = E.posOf(S, m);
    var team = E.reportsOf(S, q.id).map(function (id) { return holder(S, id); }).filter(function (h) { return h && working(h) && h.status === 'active'; }).sort(function (a, b) { return (b.lastRate == null ? .9 : b.lastRate) - (a.lastRate == null ? .9 : a.lastRate) || b.potential - a.potential; });
    var n = team[0]; if (!n) return null;
    var item = { kind: 'support', pid: m.id, pid2: n.id, what: what, due: S.week + 3 }; m.askWeek = S.week; E.pushBacklog(S, item);
    if (what === 'promote') n.promoDue9 = S.week;
    log(S, 'people', E.backlogTitle(S, item) + '.', { pid: m.id });
    return item;
  }
  E.managerReq9 = managerReq;
  /* a task that needs more than anyone in the team has */
  E.dealGap9 = function (S) {
    var opts = [];
    S.order.forEach(function (id) { var q = S.pos[id], h = holder(S, id); if (id === 'ceo' || !h || !working(h)) return; q.tasks.forEach(function (t) { if (t.auto || t.gap9) return; var best = 0; deptMembers(S, q.dept).forEach(function (m) { if (working(m)) best = Math.max(best, sk(m, t.skill)); }); if (best < 5) opts.push({ q: q, t: t, h: h, best: best }); }); });
    if (!opts.length) return null; var side = opts.filter(function (x) { return x.t.kind !== 'sell' && x.t.kind !== 'deliver'; }); if (side.length) opts = side;
    var o = opts[Math.floor(rnd(S) * opts.length)], need = Math.min(5, Math.max(o.t.req, o.best) + 1);
    o.t.req0 = o.t.req; o.t.req = need; o.t.gap9 = S.week; o.t.gapTo9 = S.week + 6;
    var rec = { w: S.week, pid: o.h.id, task: o.t.name, skill: o.t.skill, req: need, dept: o.q.dept }; R9(S).gap.push(rec);
    log(S, 'bad', 'A client asks for more on ' + o.t.name + ' for the next six weeks: ' + first(o.h.name) + '\'s task needs ' + D.SKILL[o.t.skill].en + ' level ' + need + '. Nobody in ' + teamName(S, o.q.dept) + ' has it yet.', { ic: 'gap9', pid: o.h.id, dept: o.q.dept, nofix: 1 });
    return rec;
  };
  /* someone talked down, someone left out, a big ego set off */
  E.dealInc9 = function (S) {
    var ds = E.unitOrder(S).filter(function (d) { return actives(S, d).length >= 3; }); if (!ds.length) ds = E.unitOrder(S).filter(function (d) { return actives(S, d).length >= 2; }); if (!ds.length) return null;
    var d = ds[Math.floor(rnd(S) * ds.length)], ms = actives(S, d).sort(function () { return rnd(S) - .5; }), ego = ms.filter(function (m) { return has(m, 'ego'); })[0], k = ego ? 'ego' : rnd(S) < .5 ? 'down' : 'out', a = ego || ms[0], b = ms.filter(function (m) { return m !== a; })[0], txt;
    if (k === 'ego') { E.addTie(S, a.id, b.id, -8); ms.forEach(function (m) { if (m !== a) bump(m, 'morale', -1); }); txt = a.name + ' took the credit for a client win that was mostly ' + first(b.name) + '\'s work. The team saw it.'; }
    else if (k === 'down') { E.addTie(S, a.id, b.id, -8); bump(b, 'morale', -3); bump(b, 'trustMgr', -2); txt = a.name + ' talked ' + b.name + ' down in front of the team.'; }
    else { bump(b, 'morale', -4); ms.filter(function (m) { return m !== b; }).slice(0, 2).forEach(function (m) { E.addTie(S, b.id, m.id, -4); }); txt = b.name + ' was left out of the team\'s plans again and noticed.'; }
    var rec = { w: S.week, k: k, pids: [a.id, b.id], dept: d, dealt: 1 }; R9(S).inc.push(rec);
    log(S, 'bad', txt, { ic: 'inc9', pid: k === 'out' ? b.id : a.id, pid2: k === 'out' ? undefined : b.id, dept: d });
    return rec;
  };
  /* a resignation for a reason outside work: it cannot be talked round */
  E.REASONS9 = ['their family is moving to Chiang Mai', 'their partner has a job overseas', 'they are going back to study full time', 'they are moving home to look after a parent'];
  E.dealResign9 = function (S) {
    var ppl = actives(S).filter(function (p) { var q = E.posOf(S, p); return !q.isMgr && !p.contract; }); if (!ppl.length) ppl = actives(S).filter(function (p) { return !E.posOf(S, p).isMgr; }); if (!ppl.length) return null;
    var p = ppl[Math.floor(rnd(S) * ppl.length)], why = E.REASONS9[Math.floor(rnd(S) * E.REASONS9.length)];
    p.status = 'notice'; p.leaveAt = S.week + (E.noticeWeeks ? E.noticeWeeks(S) : 2); p.outside9 = why; addUnc(S, 2); addProc(S, 'resign', S.week, p.id);
    log(S, 'bad', p.name + ' (' + E.titleOf(S, p) + ') resigns: ' + why + '. It is not about pay or morale, and they cannot be talked round. They leave in week ' + p.leaveAt + '.', { ic: 'door', pid: p.id });
    return p;
  };
  /* an event that lands on a booked week */
  E.dealIntr9 = function (S) {
    if (S.urgent) return null; var ev = E.chooseEvent(S, true) || D.EVENTS.filter(function (e) { return e.urgent; })[0]; if (!ev) return null;
    S.urgent = { ev: ev.id, day: 1 + Math.floor(rnd(S) * 4), dealt9: 1 }; S.cool[ev.id] = S.week + (ev.cool || 4); return S.urgent;
  };
  function deck9(S, wk) {
    var R = R9(S), passes = 11 - wk + 1, c = E.floorCount9(S, 12), F = E.FLOOR9, L = E.lenOf(S);
    if (wk < 5 || wk > 11 || L < 12) return;
    function deal(have, need, fn) { var miss = Math.max(0, need - have), n = 0; for (var i = 0; i < miss; i++) if (passes <= 1 || rnd(S) < 1 / passes) { if (fn()) n++; } return n; }
    var log0 = R.dealt.length;
    if (deal(c.warn, F.warn, function () { return E.dealWarn9(S); })) R.dealt.push({ w: S.week, k: 'warn' });
    if (deal(c.req, F.req, function () { return managerReq(S, rnd(S) < .5 ? 'promote' : 'recog'); })) R.dealt.push({ w: S.week, k: 'req' });
    if (deal(c.gap, F.gap, function () { return E.dealGap9(S); })) R.dealt.push({ w: S.week, k: 'gap' });
    if (deal(c.inc, F.inc, function () { return E.dealInc9(S); })) R.dealt.push({ w: S.week, k: 'inc' });
    if (c.intr < F.intr && !S.urgent && (passes <= F.intr - c.intr || rnd(S) < (F.intr - c.intr) / passes) && E.dealIntr9(S)) R.dealt.push({ w: S.week, k: 'intr' });
    if (c.contract < F.contract) { var cps = actives(S).filter(function (p) { return p.contract && !p.contract.ended; }).sort(function (a, b) { return a.contract.end - b.contract.end; }), cp = cps[0];
      if (cp && cp.contract.end > 12 && (passes <= 3 || rnd(S) < 1 / passes)) { cp.contract.end = Math.min(12, S.week + (passes <= 3 ? 1 : 2 + Math.floor(rnd(S) * 3))); cp.contract.asked = false; R.dealt.push({ w: S.week, k: 'contract' }); } }
    var c2 = E.floorCount9(S, 12); if (c2.asg < F.asg) { var ps = actives(S); for (var i = c2.asg; i < F.asg && ps.length; i++) if (passes <= 1 || rnd(S) < 1 / passes) { var p = ps[Math.floor(rnd(S) * ps.length)]; E.pushBacklog(S, { kind: rnd(S) < .5 ? 'pay' : 'req1on1', pid: p.id, due: S.week + 2 }); log(S, 'people', p.name + (rnd(S) < .5 ? ' would like a word about pay.' : ' asks for a 1:1.'), { pid: p.id }); R.dealt.push({ w: S.week, k: 'asg' }); } seenItems9(S); }
  }
  E.deck9 = deck9;

  /* the end of each week: arrivals, warnings, the deck, the drift line */
  E.driftStart9 = function (S) {
    var o = { cash: S.cash, t: {} };
    E.unitOrder(S).forEach(function (d) { var ms = actives(S, d), s = 0, m = 0; ms.forEach(function (p) { s += p.stress; m += p.morale; }); o.t[d] = { s: ms.length ? s / ms.length : 0, m: ms.length ? m / ms.length : 0, n: ms.length }; });
    return o;
  };
  function acted9(S, wk, d) {
    var R = R9(S), lo = wk * 5, hi = wk * 5 + 4;
    if (R.acts.some(function (a) { return a.t >= lo && a.t <= hi && (d === 'money' ? /^(payApprove|raise|setBenefit|buyUpgrade|upgradeOffice|openBranch|hire|fire|addPosition|closePosition|paycheck)$/.test(a.k) : a.depts.indexOf(d) >= 0); })) return true;
    if (d === 'money') return S.cal.some(function (b) { return b && (b.t === 'paycheck' || (b.t === 'own' && b.task === 'bank')); });
    if ((R.seen.t[d] || []).some(function (x) { return x >= lo && x <= hi; })) return true;
    var h = E.dirHead ? E.dirHead(S, d) : null; if (h && (S.hd8 || []).some(function (x) { return x.w === wk && x.head === h.id; })) return true;
    return Object.keys(R.seen.p).some(function (id) { var p = S.people[id]; return p && p.dept === d && R.seen.p[id].some(function (x) { return x >= lo && x <= hi; }); });
  }
  E.acted9 = acted9;
  /* what moved where nobody acted: the facts the player was told, numbers only once they are known */
  function driftWeek9(S, wk, n0, d0) {
    if (!d0) return null;
    var R = R9(S), parts = [], over = !!S.over, lines = (S.feed || []).filter(function (f) { return f.n > n0 || (f.w === wk && f.n > (R.dN || 0)); }), d1 = E.driftStart9(S);
    E.unitOrder(S).forEach(function (d) {
      if (!S.depts[d] || acted9(S, wk, d)) return;
      var bits = [], fails = 0, conf = 0, gone = 0, comp = 0;
      lines.forEach(function (f) {
        if (f.w !== wk) return; var p = f.pid ? S.people[f.pid] : null, mine = f.dept === d || (p && p.dept === d);
        if (!mine) return;
        var m = /: (\d+) of \d+ tasks failed/.exec(f.x); if (m && f.dept === d) fails += +m[1];
        if (/open conflict|talked .* down|left out|took the credit|blew up/.test(f.x)) conf++;
        if (/has resigned|resigns:|has left the company/.test(f.x)) gone++;
        if (/complained|less happy/.test(f.x)) comp++;
      });
      var a = d0.t[d], b = d1.t[d], ds = 0, dm = 0;
      if (a && b && a.n) { ds = Math.round(b.s - a.s); dm = Math.round(b.m - a.m); }
      var hid = []; if (Math.abs(ds) >= 2) hid.push('stress ' + (ds > 0 ? '+' : '') + ds); if (Math.abs(dm) >= 2) hid.push('morale ' + (dm > 0 ? '+' : '') + dm);
      if (over) bits = bits.concat(hid);
      if (fails) bits.push(fails + ' task' + (fails === 1 ? '' : 's') + ' failed'); if (conf) bits.push(conf + ' incident' + (conf === 1 ? '' : 's')); if (gone) bits.push(gone + ' resignation' + (gone === 1 ? '' : 's')); if (comp) bits.push(comp + ' client complaint' + (comp === 1 ? '' : 's'));
      if (bits.length || hid.length) parts.push({ d: d, en: teamName(S, d), bits: bits, hid: over ? [] : hid });
    });
    if (!acted9(S, wk, 'money')) { var dc = Math.round((S.cash - d0.cash) / 1000) * 1000; if (Math.abs(dc) >= 10000) parts.push({ d: 'money', en: 'money', bits: ['cash ' + (dc > 0 ? '+' : '-') + money(Math.abs(dc))] }); }
    var rec = { w: wk, parts: parts }; R.drift.push(rec); if (R.drift.length > 60) R.drift.shift();
    var shown = parts.filter(function (p) { return p.bits.length; });
    if (shown.length) log(S, 'info', shown.map(function (p) { return 'No action on ' + p.en + ': ' + p.bits.join(', '); }).join('. ') + '.', { ic: 'drift9', w: wk, d: 4, end: 1, drift9: 1 });
    return rec;
  }
  E.afterWeek9 = function (S, wk, n0, d0) {
    var R = R9(S);
    seenItems9(S);
    if (S.payrun && !R.payM) R.payM = {};
    if (S.payrun && !R.payM[S.payrun.month]) { R.payM[S.payrun.month] = 1; addProc(S, 'payroll', S.payrun.month * 4, null); }
    Object.keys(S.people).forEach(function (k) { var p = S.people[k]; if (k === 'ceo') return; if (p.contract && p.contract.ended && !p.contract.c9) { p.contract.c9 = 1; addProc(S, 'contract', p.contract.ended, p.id); } if (p.status === 'notice' && !p.n9) { p.n9 = 1; addProc(S, 'resign', wk, p.id); } });
    var inW = E.inWindow(S, 'hq'); if (inW && !R.inWin) addProc(S, 'review', S.week, 'w' + S.week); R.inWin = inW;
    R.trN = R.trN || 0; (S.feed || []).forEach(function (f) { if (f.n > R.trN && f.tr9) R.trait.push({ w: f.w, x: f.x, pid: f.pid || null }); }); R.trN = S.nLog || 0;
    E.causeWeek9(S); headFixes9(S); if (!S.legacy9) detectWarn9(S, wk); escalate9(S); E.warnSettle9(S);
    driftWeek9(S, wk, n0, d0);
    if (!S.over && !S.legacy9) {
      /* weeks 1 and 2: a manager asks to back a promotion */
      if (wk === 1 && rnd(S) < .5) managerReq(S, 'promote');
      /* v0.10: dealt once week 6 is done, so it is on screen in week 7 and, with 4 weeks of notice, the person leaves in week 11 */
      if (wk === 6 && E.lenOf(S) >= 12 && !(R.proc || []).some(function (x) { return x.k === 'resign' && x.w <= 7; })) E.dealResign9(S);
      deck9(S, wk);
    }
  };
  var newGame95 = E.newGame;
  E.newGame = function (seed) {
    var S = newGame95.apply(this, arguments);
    if (E.LEGACY_START || (typeof window !== 'undefined' && window.PO_LEGACY_START)) S.legacy9 = 1;   /* old checks play the old company with no floor */
    else managerReq(S, 'promote');
    seenItems9(S); return S;
  };
  /* an urgent event shown, or an event that took a booked slot: an interruption */
  var runDay95 = E.runDay;
  E.runDay = function (S) {
    var r = runDay95.apply(this, arguments);
    if (r && r.pending && S.feed) { var it = (S.inbox || []).filter(function (x) { return x.id === r.pending; })[0]; if (it && it.urgent && !it.i9) { it.i9 = 1; R9(S).intr.push({ w: S.week, k: 'urgent', ev: it.ev }); } }
    return r;
  };
  var planWeek95 = E.planWeek;
  E.planWeek = function (S) {
    var r = planWeek95.apply(this, arguments);
    if (S.feed && (S.bumped || []).some(function (x) { return x.item; })) R9(S).intr.push({ w: S.week, k: 'planned', ev: ((S.inbox || [])[0] || {}).ev });
    return r;
  };
  /* reactions set off by a trait: counted from the lines a decision or a block produced */
  E.TRAIT9 = /takes? it personally|minds being overruled|does not think .* earned it|did not think it was earned|resent it|feel passed over|feels passed over/;

  /* ---------- B5: the report: an outcome band, six lens cards, key moments, the map by lens; facts only ---------- */
  /* figures kept each week for the report */
  E.weekFacts9 = function (S, wk) {
    var R = R9(S), ppl = actives(S);
    R.coh0 = R.coh0 || {}; E.unitOrder(S).forEach(function (d) { if (R.coh0[d] == null && S.depts[d]) R.coh0[d] = E.deptCoh(S, d); });
    R.skFirst = R.skFirst || {}; ppl.forEach(function (p) { if (R.skFirst[p.id] == null) { var t = 0; for (var k in p.skills) t += p.skills[k].l; R.skFirst[p.id] = t; } p.okSum9 = (p.okSum9 || 0) + ((p.wk && p.wk.ok) || 0); p.wks9 = (p.wks9 || 0) + 1; });
    var ms = ppl.map(function (p) { return p.morale; }).sort(function (a, b) { return a - b; }), q = Math.max(1, Math.ceil(ms.length / 4)), s = 0; ms.slice(0, q).forEach(function (v) { s += v; });
    (R.q1 = R.q1 || []).push({ w: wk, v: ms.length ? s / q : null });
    var lw = ((S.report && S.report.lost) || 0) + ((S.history[S.history.length - 1] || {}).leak || 0); R.lost = (R.lost || 0) + lw; (R.lostW = R.lostW || []).push({ w: wk, v: Math.round(lw) });
    var o = E.objective(S); (R.objPct = R.objPct || []).push({ w: wk, pct: o ? o.pct : 0 });
    R.ot = (R.ot || 0) + ppl.filter(function (p) { return p.wk && p.wk.load > 1.1; }).length;
    S.order.forEach(function (id) { (S.pos[id].tasks || []).forEach(function (t) { if (t.link === 'sequential' && t.hist.length && t.hist[t.hist.length - 1] === 0) R.hf = (R.hf || 0) + 1; }); });
    (S.feed || []).forEach(function (f) { if (f.n > (R.blN || 0) && /blew up at/.test(f.x)) R.blow = (R.blow || 0) + 1; }); R.blN = S.nLog || 0;
    /* a key person leaving: top quarter by output, or the only one holding a skill their seat needs */
    Object.keys(S.people).forEach(function (k) {
      var p = S.people[k]; if (k === 'ceo' || p.status !== 'gone' || p.x9) return; p.x9 = 1;
      var rate = function (x) { return (x.okSum9 || 0) / Math.max(1, x.wks9 || 1); }, all = ppl.concat([p]).map(rate).sort(function (a, b) { return b - a; }), cut = all[Math.max(0, Math.ceil(all.length / 4) - 1)];
      var q2 = S.pos[p.pos], only = [];
      if (q2) q2.tasks.forEach(function (t) { if (only.indexOf(t.skill) >= 0 || sk(p, t.skill) < t.req) return; if (!ppl.some(function (m) { return sk(m, t.skill) >= t.req; })) only.push(t.skill); });
      var t0 = (p.leftWeek || wk) * 5, met = (R.seen.p[p.id] || []).concat(R.acts.filter(function (a) { return a.pids.indexOf(p.id) >= 0; }).map(function (a) { return a.t; })).filter(function (x) { return x < t0 + 5 && x >= t0 - 20; });
      (R.exits = R.exits || []).push({ w: p.leftWeek || wk, pid: p.id, name: p.name, pos: p.lastTitle8 || (q2 && q2.title) || '', team: teamName(S, p.dept), why: p.leftWhy, outside: p.outside9 || null, top: rate(p) >= cut && rate(p) > 0 ? 1 : 0, only: only, contact: met.length ? 1 : 0, lastMet: met.length ? Math.floor(Math.max.apply(null, met) / 5) : null });
    });
  };
  var afterWeek96 = E.afterWeek9;
  E.afterWeek9 = function (S, wk, n0, d0) { E.weekFacts9(S, wk); return afterWeek96.apply(this, arguments); };

  E.REPORT9_MIN = { time: 4, deleg: 10, judge: 4, devW: 8, devReq: 2, relW: 4, relInc: 2, fair: 4 };
  E.BIZ9 = { cash: 1, revenue: 1, costs: 1, objective: 1, productivity: 1, sales: 1, delivery: 1, clients: 1, compliance: 1, accounts: 1, demand: 1, prices: 1 };
  E.PPL9 = { morale: 1, vacancies: 1, cohesion: 1, alignment: 1, workload: 1, skills: 1, marketpay: 1, uncertainty: 1 };
  E.POLPROB9 = { overtime: ['ot', 'times someone was over their hours and got more stressed'], conduct: ['blow', 'blow-ups between colleagues'], handover: ['hf', 'hand-offs between teams that failed'], opendoor: ['r1', '1:1 requests'] };
  function med(a) { if (!a.length) return null; a = a.slice().sort(function (x, y) { return x - y; }); var m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
  function jref(j) { return { w: j.w, d: j.d, x: j.x, n: j.n }; }
  E.report9 = function (S) {
    var R = R9(S), A = S.assess, cut = A && A.end ? A.end : null, final = !!S.over || !!cut;
    var H = (S.history || []).slice(0, cut ? cut.h : undefined), weeks = H.length, lastW = cut ? cut.week : S.week, endT = cut ? cut.week * 5 + cut.day : lastW * 5 + 5;
    var J = (S.journal || []).slice(0, cut ? cut.j : undefined).filter(function (j) { return !j.auto && (j.k !== 'Your week' || /preset|Secretary/i.test(j.x)); }).map(function (j) { var o = {}; for (var k in j) o[k] = j[k]; o.x = String(j.x).replace(/\.\.(?!\.)/g, '.'); return o; });
    var HD = (S.hd8 || []).filter(function (x) { return x.w < lastW || (x.w === lastW && (!cut || x.d <= cut.d)); });
    var WK = R.wk.filter(function (o) { return o.w <= weeks; }), b8 = E.report8(S), M = E.REPORT9_MIN;
    var level = weeks < 5 ? 'none' : weeks < 12 ? 'early' : 'full';
    function inT(x) { return x.w <= lastW; }
    var out = { v: 9, level: level, final: final, weeks: weeks, lastW: lastW, len: E.lenOf(S), cut: b8.cut, mode: b8.mode, realMs: b8.realMs, opens: b8.opens, objective: b8.objective };
    /* play quality: real time, weeks auto-run, actions on people */
    var autoW = WK.filter(function (o) { return o.auto; }), handsOff = WK.filter(function (o) { return o.auto || !J.some(function (j) { return j.w === o.w; }) && o.pre + o.mid === 0; });
    var pplActs = R.acts.filter(function (a) { return a.t < endT && a.pids.length; }).length + Object.keys(R.seen.p).reduce(function (s, k) { return s + R.seen.p[k].filter(function (t) { return t < endT; }).length; }, 0);
    out.play = { realMs: b8.realMs, auto: autoW.length, firstAuto: autoW.length ? autoW[0].w : null, weeks: weeks, pplActs: pplActs };
    /* 1a. outcome band */
    var h0 = (S.history || [])[0], hl = H[H.length - 1], op = function (a) { return a.reduce(function (s, h) { return s + (h.op || 0); }, 0); };
    var o0 = (R.objPct || [])[0], o1 = (R.objPct || []).filter(function (x) { return x.w <= weeks; }).pop();
    var coh0 = 0, coh1 = 0, nT = 0; for (var d0 in R.coh0 || {}) if (S.depts[d0]) { coh0 += R.coh0[d0]; coh1 += E.deptCoh(S, d0); nT++; }
    var exits = (R.exits || []).filter(inT).map(function (x) { return x; });
    out.outcome = {
      obj: { en: b8.objective ? b8.objective.en : null, start: o0 ? o0.pct : 0, end: o1 ? o1.pct : 0, met: !!(b8.objective && b8.objective.met) },
      cash: [h0 ? h0.cash - (h0.rev - h0.cost) : S.cash, hl ? hl.cash : S.cash], profit: [op(H.slice(0, 4)), op(H.slice(-4))],
      coh: nT ? [Math.round(coh0 / nT * 100), Math.round(coh1 / nT * 100)] : null, lost: Math.round(R.lost || 0),
      exits: exits.filter(function (x) { return x.top || x.only.length; }), allExits: exits.length,
      refs: {
        obj: (R.objPct || []).filter(function (x) { return x.w <= weeks; }).map(function (x) { return { w: x.w, x: Math.round(x.pct * 100) + '% of the way' }; }),
        cash: H.map(function (h) { return { w: h.w, x: 'Cash at the end of the week: ' + money(h.cash) }; }),
        profit: H.map(function (h) { return { w: h.w, x: 'Revenue ' + money(h.rev) + ', costs ' + money(h.cost) + ', profit ' + money(h.op || 0) }; }),
        coh: Object.keys(R.coh0 || {}).filter(function (d) { return S.depts[d]; }).map(function (d) { return { w: null, x: teamName(S, d) + ': ' + Math.round(R.coh0[d] * 100) + ' to ' + Math.round(E.deptCoh(S, d) * 100) }; }),
        lost: (R.lostW || []).filter(function (x) { return x.w <= weeks && x.v; }).map(function (x) { return { w: x.w, x: money(x.v) + ' lost to failed tasks' }; })
      },
      market: (D.MACRO || []).filter(function (m) { var st = S.macro && S.macro[m.id]; return st && st.done && st.week <= lastW; }).map(function (m) { return { w: S.macro[m.id].week, x: m.title }; })
        .concat((R.intr || []).filter(inT).map(function (x) { var ev = D.EVENT[x.ev]; return { w: x.w, x: (ev ? ev.title : 'An event') + (x.k === 'urgent' ? ', at short notice' : ', on a booked week') }; })).sort(function (a, b) { return a.w - b.w; })
    };
    /* opportunities the game created, per lens */
    var fc = E.floorCount9(S, lastW), procN = (R.proc || []).filter(inT).length;
    var opp = { time: weeks, deleg: fc.asg, judge: fc.warn, dev: Math.min(weeks >= M.devW ? 99 : 0, fc.req), rel: Math.min(weeks >= M.relW ? 99 : 0, fc.inc), fair: procN };
    var oppOk = { time: weeks >= M.time, deleg: fc.asg >= M.deleg, judge: fc.warn >= M.judge, dev: weeks >= M.devW && fc.req >= M.devReq, rel: weeks >= M.relW && fc.inc >= M.relInc, fair: procN >= M.fair };
    var oppTxt = {};
    function ot(ok, n, need, unit) { return ok ? n + ' ' + unit : n + ' of ' + need + ' ' + unit + ' so far'; }
    oppTxt.time = ot(weeks >= M.time, weeks, M.time, 'weeks played');
    oppTxt.deleg = ot(fc.asg >= M.deleg, fc.asg, M.deleg, 'items that could be handed on');
    oppTxt.judge = ot(fc.warn >= M.judge, fc.warn, M.judge, 'warnings');
    oppTxt.dev = ot(weeks >= M.devW, weeks, M.devW, 'weeks') + ', ' + ot(fc.req >= M.devReq, fc.req, M.devReq, 'promotion or recognition requests');
    oppTxt.rel = ot(weeks >= M.relW, weeks, M.relW, 'weeks') + ', ' + ot(fc.inc >= M.relInc, fc.inc, M.relInc, 'relationship incidents');
    oppTxt.fair = ot(procN >= M.fair, procN, M.fair, 'process events');
    var L = {};
    /* Lens 1: Time & Energy */
    (function () {
      var pre = 0, std = 0, sec = 0, mid = 0, tiedO = 0, tiedF = 0, mine = 0, red = 0, redB = 0;
      WK.forEach(function (o) { pre += o.pre; std += o.std; sec += o.sec; mid += o.mid; tiedO += o.tiedObj; tiedF += o.tiedFocus; mine += o.mine; red += o.red; redB += o.redBlocks; });
      L.time = { dial: { l: 'Planner', r: 'Responder', ln: pre + std + sec, rn: mid, lsub: 'booked before Run (yours ' + pre + ', standing ' + std + ', Secretary ' + sec + ')', rsub: 'added during the week' },
        weeks: WK.map(function (o) { return { w: o.w, v: { pre: o.pre, std: o.std, sec: o.sec, mid: o.mid, fixed: o.fixed, event: o.event, free: o.free } }; }),
        facts: [
          { k: 'tied', n: tiedO, of: mine, t: tiedO + ' of ' + mine + ' blocks you ran served the objective' + (S.objective ? '' : ' (none set)') + '; ' + tiedF + ' served a focus you had ticked.', refs: WK.map(function (o) { return { w: o.w, x: o.tiedObj + ' of ' + o.mine + ' blocks served the objective, ' + o.tiedFocus + ' a focus' + (o.focus.length ? ' (' + o.focus.map(function (f) { return D.FOCUS_NAME[f] || f; }).join(', ') + ')' : '') }; }) },
          { k: 'red', n: red, of: WK.length * 5, t: red + ' of ' + WK.length * 5 + ' days ended with your stress in the red; ' + redB + ' block' + (redB === 1 ? '' : 's') + ' on those days ran at 85%.', refs: WK.filter(function (o) { return o.red; }).map(function (o) { return { w: o.w, x: o.red + ' red day' + (o.red === 1 ? '' : 's') + ', ' + o.redBlocks + ' block' + (o.redBlocks === 1 ? '' : 's') + ' at 85%' }; }) }
        ] };
      var pl = pre + std + sec;
      L.time.note = pl + mid ? (mid > pl ? 'Most of your blocks were added once the week was running.' : 'Most of your blocks were in place before you pressed Run.') + (std + sec > pre ? ' The standing week and the Secretary booked more of them than you did by hand.' : '') : 'No blocks were booked.';
    })();
    /* Lens 2: Delegation & Leverage */
    (function () {
      var FX = R.fx.filter(function (f) { return f.t < endT; }), you = FX.filter(function (f) { return f.how === 'you'; }), asg = FX.filter(function (f) { return f.how === 'assign'; });
      var handW = R.warn.filter(function (w) { return w.handed && w.hby === 'you' && w.handed < endT; }).length, diagA = J.filter(function (j) { return j.ty9 === 'assignDiag'; }).length;
      var holds = asg.filter(function (f) { return f.holds !== 0; }), others = asg.filter(function (f) { return f.holds === 0 && f.others > 0; }), selfFree = you.filter(function (f) { return f.others > 0; });
      var reach = (R.reach || []).filter(inT), rw = reach.map(function (x) { return { w: x.w, v: x.you + x.none }; }), half = Math.floor(rw.length / 2), a1 = rw.slice(0, half), a2 = rw.slice(half);
      function avg(a) { return a.length ? a.reduce(function (s, x) { return s + x.v; }, 0) / a.length : 0; }
      var trend = rw.length >= 4 ? (avg(a2) > avg(a1) + .5 ? 'rising' : avg(a2) < avg(a1) - .5 ? 'falling' : 'flat') : null;
      L.deleg = { dial: { l: 'Doer', r: 'Orchestrator', ln: you.length, rn: asg.length + handW + diagA, lsub: 'problems you put right yourself', rsub: 'problems and warnings you handed on',
          lrefs: you.map(function (f) { return { w: f.w, x: f.x }; }), rrefs: asg.map(function (f) { return { w: f.w, x: f.x + (f.pid ? ' · to ' + lname(S, f.pid) : '') }; }).concat(R.warn.filter(function (w) { return w.handed && w.hby === 'you' && w.handed < endT; }).map(function (w) { return { w: w.w, x: 'Warning handed on: ' + w.x }; })) },
        reach: rw, heads: b8.counts.heads,
        facts: [
          { k: 'skill', n: holds.length, of: asg.length, t: holds.length + ' of ' + asg.length + ' problems you handed on went to someone holding the skill they needed.' + (others.length ? ' For ' + others.length + ' of the rest, others held the skill and had free time' + (others[0].otherNames.length ? ' (for example ' + others[0].otherNames.join(', ') + ')' : '') + '.' : ''), refs: asg.map(function (f) { return { w: f.w, x: f.x + (f.skill ? ' · needs ' + D.SKILL[f.skill].en + ' ' + f.req : '') + (f.pid ? ' · to ' + lname(S, f.pid) : '') }; }) },
          { k: 'reach', n: rw.length ? rw[rw.length - 1].v : 0, t: 'Items that reached you, per week: ' + (rw.length ? rw.map(function (x) { return x.v; }).join(', ') : 'none yet') + (trend ? ' (' + trend + ').' : '.') + ' Your heads decided ' + b8.counts.heads + '.', refs: reach.map(function (x) { return { w: x.w, x: (x.you + x.none) + ' reached you, ' + x.heads + ' handled by your heads' }; }) },
          { k: 'self', n: selfFree.length, of: you.length, t: selfFree.length + ' of ' + you.length + ' problems you put right yourself had someone else free with the skill at the time.', refs: selfFree.map(function (f) { return { w: f.w, x: f.x + ' · free with the skill: ' + f.otherNames.join(', ') }; }) }
        ] };
      L.deleg.note = you.length + asg.length + handW ? (asg.length + handW > you.length ? 'You handed on more problems than you fixed yourself.' : 'You put right more problems yourself than you handed on.') : 'No problem was put right or handed on by you.';
    })();
    /* Lens 3: Diagnosis & Judgment */
    (function () {
      E.warnSettle9(S);
      var big = J.filter(function (j) { return j.big9; }), chk = big.filter(function (j) { return j.chk9; }), W = R.warn.filter(function (w) { return w.w <= lastW; });
      var outs = {}; E.WOUT9.forEach(function (o) { outs[o.id] = W.filter(function (w) { return w.out === o.id; }); }); var open = W.filter(function (w) { return !w.out; });
      var acted = W.filter(function (w) { return (w.out === 'act' || w.out === 'chk_act') && w.at != null; }), lag = acted.map(function (w) { return (w.at - w.t) / 5; });
      var back = acted.filter(function (w) { return R.warn.some(function (z) { return z !== w && z.ty === w.ty && z.key === w.key && z.w > w.w && z.w - w.w <= 4; }); });
      var fixed = (S.feed || []).filter(function (f) { return f.fixed && f.w <= lastW; }), fixBack = fixed.filter(function (f) { return (S.feed || []).some(function (g) { return g.t === 'bad' && !g.nofix && g.n !== f.n && g.w > f.fixed && g.w - f.fixed <= 4 && ((f.pid && g.pid === f.pid) || (f.dept && g.dept === f.dept)); }); });
      var tks = J.filter(function (j) { return j.tk != null; }).map(function (j) { return j.tk; });
      L.judge = { dial: { l: 'Act-first', r: 'Check-first', ln: big.length - chk.length, rn: chk.length, lsub: 'big calls with no information gathered in the 4 weeks before', rsub: 'big calls after a 1:1, coffee chat, walk, skip-level or a meeting report',
          lrefs: big.filter(function (j) { return !j.chk9; }).map(jref), rrefs: chk.map(jref) },
        outs: E.WOUT9.map(function (o) { return { id: o.id, en: o.en, ic: o.ic, n: outs[o.id].length, refs: outs[o.id].map(function (w) { return { w: w.w, x: w.x }; }) }; }), open: open.length, nWarn: W.length,
        facts: [
          { k: 'lag', n: lag.length, t: lag.length ? 'Weeks from a warning to your action: median ' + (Math.round(med(lag) * 10) / 10) + ' (' + lag.length + ' acted on).' : 'No warning was acted on by you.', refs: acted.map(function (w) { return { w: w.w, x: w.x + ' · acted on in week ' + Math.floor(w.at / 5) + (w.by ? ' (' + w.by + ')' : '') }; }) },
          { k: 'back', n: acted.length - back.length + fixed.length - fixBack.length, of: acted.length + fixed.length, t: (acted.length - back.length + fixed.length - fixBack.length) + ' of ' + (acted.length + fixed.length) + ' problems and warnings dealt with did not come back within 4 weeks.', refs: acted.map(function (w) { return { w: w.w, x: w.x + (back.indexOf(w) >= 0 ? ' · came back within 4 weeks' : ' · did not come back') }; }).concat(fixed.map(function (f) { return { w: f.w, x: f.x + (fixBack.indexOf(f) >= 0 ? ' · a problem in the same place within 4 weeks' : ' · did not come back') }; })) },
          { k: 'pace', n: tks.length, t: tks.length ? 'Median time to decide: ' + Math.round(med(tks)) + ' s on screen, idle time included (' + tks.length + ' timed).' : 'No decision was timed.', refs: J.filter(function (j) { return j.tk != null; }).map(function (j) { return { w: j.w, d: j.d, n: j.n, x: j.x + ' · ' + j.tk + ' s' }; }) }
        ], big: big.map(jref) };
      var topO = E.WOUT9.slice().sort(function (a, b) { return outs[b.id].length - outs[a.id].length; })[0];
      L.judge.note = !W.length ? 'No warnings arrived.' : outs[topO.id].length ? 'The most common outcome: ' + topO.en.toLowerCase() + ' (' + outs[topO.id].length + ' of ' + W.length + ').' + (big.length ? ' ' + chk.length + ' of ' + big.length + ' big calls came after information on the people or team.' : '') : 'No warning has an outcome yet.';
    })();
    /* Lens 4: Developing People */
    (function () {
      var ppl = actives(S), top = ppl.slice().sort(function (a, b) { return (b.okSum9 || 0) - (a.okSum9 || 0); }).slice(0, 3).map(function (p) { return p.id; });
      var DEVN = { coach: 'Coaching', review: 'Performance review', promo: 'Promotion review', recog: 'Recognition', probation: 'Probation review', decideTrain: 'Training request', decide: 'Manager request', assign: 'Moved to a seat' };
      var DEV = { coach: 1, review: 1, promo: 1, recog: 1, probation: 1 }, dev = R.acts.filter(function (a) { return a.t < endT && (DEV[a.k] || a.k === 'decideTrain' || a.k === 'decide' || a.k === 'assign'); });
      var toTop = dev.filter(function (a) { return a.pids.some(function (x) { return top.indexOf(x) >= 0; }); });
      var grow = 0; ppl.forEach(function (p) { var t = 0; for (var k in p.skills) t += p.skills[k].l; if ((R.skFirst || {})[p.id] != null) grow += Math.max(0, t - R.skFirst[p.id]); });
      var promos = (S.feed || []).filter(function (f) { return f.t === 'move' && f.mv && f.mv.k === 'promote' && f.w <= lastW; }).map(function (f) { var p = S.people[f.mv.pid]; return { w: f.w, x: f.mv.name + ', ' + f.mv.pos + (p ? ': ' + (p.okSum9 || 0) + ' tasks landed in ' + (p.wks9 || 0) + ' weeks here' : '') }; });
      var yes = J.filter(function (j) { return j.ty9 === 'decide' && (j.req9 === 'promote' || j.req9 === 'recog') && /^Yes/.test(j.x); }).map(function (j) { return { w: j.w, x: j.x }; });
      var heads = E.unitOrder(S).filter(function (d) { return S.depts[d] && E.headPos(S, d); }), cov = heads.filter(function (d) { var hp = E.headPos(S, d), hh = holder(S, hp.id); return actives(S, d).some(function (m) { return (!hh || m.id !== hh.id) && hp.tasks.every(function (t) { return sk(m, t.skill) >= t.req - 1; }); }); });
      L.dev = { dial: { l: 'Spread', r: 'Focused', ln: dev.length - toTop.length, rn: toTop.length, lsub: 'development actions for everyone else', rsub: 'for your top 3 by tasks landed',
          lrefs: dev.filter(function (a) { return toTop.indexOf(a) < 0; }).map(function (a) { return { w: Math.floor(a.t / 5), x: (DEVN[a.k] || a.k) + ': ' + a.pids.map(function (id) { return lname(S, id); }).join(', ') }; }),
          rrefs: toTop.map(function (a) { return { w: Math.floor(a.t / 5), x: (DEVN[a.k] || a.k) + ': ' + a.pids.map(function (id) { return lname(S, id); }).join(', ') }; }) },
        facts: [
          { k: 'grow', n: grow, t: 'Skill levels gained across the people here now: ' + grow + '.', refs: ppl.map(function (p) { var t = 0; for (var k in p.skills) t += p.skills[k].l; var g0 = (R.skFirst || {})[p.id]; return { w: null, x: p.name + ': ' + (g0 == null ? 0 : Math.max(0, t - g0)) + ' level' + (g0 != null && t - g0 === 1 ? '' : 's') + ' gained' }; }) },
          { k: 'promo', n: promos.length + yes.length, t: (promos.length + yes.length) ? (promos.length + yes.length) + ' promotion or recognition decision' + (promos.length + yes.length === 1 ? '' : 's') + ' you backed.' : 'No promotion or recognition was backed.', refs: promos.concat(yes) },
          { k: 'succ', n: cov.length, of: heads.length, t: cov.length + ' of ' + heads.length + ' head seats have someone in the team holding every skill the seat needs, at its level or one below.', refs: heads.map(function (d) { var hp = E.headPos(S, d), hh = holder(S, hp.id), m = actives(S, d).filter(function (q) { return (!hh || q.id !== hh.id) && hp.tasks.every(function (t) { return sk(q, t.skill) >= t.req - 1; }); })[0]; return { w: null, x: teamName(S, d) + ': ' + (m ? m.name + ' holds every skill the seat needs' : 'nobody yet') }; }) }
        ] };
      L.dev.note = dev.length ? (toTop.length > dev.length / 2 ? 'Most development went to your three strongest people.' : 'Development was spread beyond your three strongest people.') : 'No coaching, review, recognition or promotion decision yet.';
    })();
    /* Lens 5: Relationships & Culture */
    (function () {
      var res = 0, pp = 0, fb = 0, fp = 0; WK.forEach(function (o) { res += o.res; pp += o.ppl; (o.focus || []).forEach(function (f) { if (E.BIZ9[f]) fb++; else if (E.PPL9[f]) fp++; }); });
      var trait = (R.trait || []).filter(inT), ties = E.unitOrder(S).filter(function (d) { return S.depts[d] && (R.coh0 || {})[d] != null; }).map(function (d) {
        var ts = []; S.order.forEach(function (id) { if (S.pos[id].dept === d) ts = ts.concat(S.pos[id].tasks); }); var dep = ts.length ? ts.filter(function (t) { return t.link !== 'pooled'; }).length / ts.length : 0;
        var dc = Math.round((E.deptCoh(S, d) - R.coh0[d]) * 100); return { d: d, en: teamName(S, d), dc: dc, dep: Math.round(dep * 100), wd: Math.round(dc * dep) };
      });
      var q1 = (R.q1 || []).filter(function (x) { return x.w <= weeks && x.v != null; });
      L.rel = { bars: { res: { n: res, f: fb }, ppl: { n: pp, f: fp }, acts: res + pp, ticks: fb + fp }, strip: WK.map(function (o) { return { w: o.w, f: o.focus || [] }; }),
        facts: [
          { k: 'trait', n: trait.length, t: trait.length + ' negative reaction' + (trait.length === 1 ? '' : 's') + ' set off by a trait after your decisions.', refs: trait.map(function (x) { return { w: x.w, x: x.x }; }) },
          { k: 'coh', n: ties.length, t: 'Cohesion change by team (weighted by how much the team\'s tasks depend on each other): ' + ties.map(function (x) { return x.en + ' ' + (x.dc > 0 ? '+' : '') + x.dc + ' (' + x.dep + '% linked)'; }).join(', ') + '.', rows: ties, refs: ties.map(function (x) { return { w: null, x: x.en + ': cohesion ' + (x.dc > 0 ? '+' : '') + x.dc + ', ' + x.dep + '% of its tasks linked, weighted change ' + (x.wd > 0 ? '+' : '') + x.wd }; }) },
          { k: 'q1', n: q1.length, t: final ? (q1.length >= 2 ? 'Morale of the lowest quarter: ' + Math.round(q1[0].v) + ' in week ' + q1[0].w + ', ' + Math.round(q1[q1.length - 1].v) + ' in week ' + q1[q1.length - 1].w + '.' : 'Not enough weeks for a morale trend.') : 'Morale of the lowest quarter: shown once the game ends.', series: final ? q1 : null, refs: final ? q1.map(function (x) { return { w: x.w, x: 'Lowest quarter morale ' + Math.round(x.v) }; }) : null }
        ] };
      L.rel.note = res + pp ? (pp > res ? 'More of your blocks went to people than to output.' : 'More of your blocks went to output than to people.') + (fb + fp ? ' Your focus ticks: ' + fb + ' business, ' + fp + ' people.' : '') : 'No blocks of your own yet.';
    })();
    /* Lens 6: Fair Process & Risk */
    (function () {
      var pay = J.filter(function (j) { return j.ty9 === 'payApprove'; }), payChk = pay.filter(function (j) { return j.payChk9; });
      var mv = (S.feed || []).filter(function (f) { return f.t === 'move' && f.mv && f.w <= lastW && (f.mv.k === 'letgo' || f.mv.k === 'contract'); }).map(function (f) { return f.mv; });
      var sevOk = mv.filter(function (m) { return !m.owed || m.paid || m.plan === 'endPay' || m.mis; }), sevNo = mv.filter(function (m) { return m.owed && !m.paid && m.plan !== 'endPay' && !m.mis; });
      var winOk = J.filter(function (j) { return (j.ty9 === 'raise' || (j.ty9 === 'decide' && (j.req9 === 'promote' || j.req9 === 'raise') && /^Yes/.test(j.x))) && j.win9; }), winOff = J.filter(function (j) { return (j.ty9 === 'raise' || (j.ty9 === 'decide' && (j.req9 === 'promote' || j.req9 === 'raise') && /^Yes/.test(j.x))) && !j.win9; });
      var risk = (S.feed || []).filter(function (f) { return f.w <= lastW && /Penalty notice|labour office|inspection/i.test(f.x); });
      var book = payChk.length + sevOk.length + winOk.length, cbc = (pay.length - payChk.length) + sevNo.length + winOff.length;
      var pols = (D.POLICIES || []).filter(function (p) { return !(R.pol0 || {})[p.id]; }).map(function (p) {
        var on = (R.polOn || {})[p.id], seen = Object.keys(R.pol).some(function (k) { return k.split(':')[1] === p.id; }), pr = E.POLPROB9[p.id], n = pr ? R[pr[0]] || 0 : 0;
        if (pr && pr[0] === 'r1') n = (R.asg9 || []).filter(function (x) { return x.k === 'req1on1' && x.w <= lastW; }).length;
        return { id: p.id, en: p.en, st: on && on <= lastW ? 'on' : seen ? 'seen' : 'never', w: on || null, prob: pr && n ? n + ' ' + pr[1] : null };
      });
      L.fair = { dial: { l: 'By the book', r: 'Case by case', ln: book, rn: cbc, lsub: 'payroll checked, severance as the law says, pay moves in a review period', rsub: 'payroll approved unchecked, severance not paid, pay moves outside a review period',
          lrefs: payChk.map(jref).concat(sevOk.map(function (m) { return { w: null, x: m.name + ': ' + m.d }; })).concat(winOk.map(jref)), rrefs: pay.filter(function (j) { return !j.payChk9; }).map(jref).concat(sevNo.map(function (m) { return { w: null, x: m.name + ': ' + m.d }; })).concat(winOff.map(jref)) },
        pols: pols,
        facts: [
          { k: 'pay', n: payChk.length, of: pay.length, t: payChk.length + ' of ' + pay.length + ' payroll runs were checked line by line before you approved them.', refs: pay.map(jref) },
          { k: 'cycle', n: winOk.length, of: winOk.length + winOff.length, t: winOk.length + ' of ' + (winOk.length + winOff.length) + ' raises and promotions fell inside a review period.', refs: winOk.concat(winOff).map(jref) },
          { k: 'sev', n: sevOk.length, of: mv.length, t: mv.length ? sevOk.length + ' of ' + mv.length + ' people let go or at contract end got what the law says.' : 'Nobody was let go or reached the end of a contract.', refs: mv.map(function (m) { return { w: null, x: m.name + ': ' + m.d }; }) },
          { k: 'risk', n: risk.length, t: risk.length + ' risk event' + (risk.length === 1 ? '' : 's') + ' (penalties, labour complaints, inspections).', refs: risk.map(function (f) { return { w: f.w, x: f.x }; }) }
        ] };
      L.fair.note = book + cbc ? (cbc > book ? 'More process events were handled case by case than by the book.' : 'Most process events were handled by the book.') : 'No payroll, severance or pay decision yet.';
    })();
    out.lenses = E.LENS9.map(function (l) { var x = L[l.id]; x.id = l.id; x.en = l.en; x.ic = l.ic; x.ok = level !== 'none' && oppOk[l.id]; x.opp = oppTxt[l.id]; return x; });
    /* 1c. key moments: the biggest direct effects, up and down; what you knew, what you did, what came next */
    var mom = J.filter(function (j) { return j.eff9 && j.eff9.size >= 2 && j.w <= lastW; }).map(function (j) {
      var sp = (j.subj9 && j.subj9.pids) || [], p = S.people[sp[0]], chk = j.chk9 != null ? j.chk9 : E.checked9(S, sp, (j.subj9 || {}).depts, j.w * 5 + j.d);
      var nx = [], w2 = j.w + 2;
      if (p) { if (p.status === 'gone' && p.leftWeek && p.leftWeek <= Math.max(w2, lastW)) nx.push(first(p.name) + ' left in week ' + p.leftWeek); else if (w2 <= lastW) nx.push(first(p.name) + ' still here in week ' + w2 + (final ? ', morale ' + Math.round(p.morale) : '')); }
      var hh = H.filter(function (x) { return x.w === w2; })[0], hj = H.filter(function (x) { return x.w === j.w; })[0]; if (hh && hj) nx.push('cash ' + (hh.cash >= hj.cash ? '+' : '-') + money(Math.abs(hh.cash - hj.cash)) + ' over the next two weeks');
      var up = (j.eff9.mor9 || 0) >= 0 && !/^No to|turn down|Let someone go|without a check/i.test(j.x);
      return { w: j.w, x: j.x, size: j.eff9.size, mag: j.eff9.cash / 50000 + j.eff9.ppl, up: up, knew: chk ? 'You had information on the people or team involved from the 4 weeks before.' : 'No 1:1, coffee chat, walk or meeting report on the people or team involved in the 4 weeks before.', next: nx.length ? 'Next: ' + nx.join('; ') + '.' : 'Too soon to see what came next.', n: j.n };
    }).sort(function (a, b) { return b.mag - a.mag; });
    out.moments = { up: mom.filter(function (m) { return m.up; }).slice(0, 3), down: mom.filter(function (m) { return !m.up; }).slice(0, 3) };
    /* the map: weeks across, lenses down; size is the direct effect, colour who decided */
    var dots = J.map(function (j) { return { w: j.w, l: E.lensOfJ(j), who: j.up ? 'up' : 'you', size: j.eff9 ? j.eff9.size : 1, x: j.x, n: j.n, big: j.big9 ? 1 : 0, chk: j.chk9 }; })
      .concat(HD.map(function (x) { return { w: x.w, l: x.lens9 || 'deleg', who: 'head', size: x.eff9 ? x.eff9.size : 1, x: (S.people[x.head] ? first(S.people[x.head].name) + ': ' : '') + x.what }; }));
    out.map = { ok: dots.length >= 5, weeks: lastW, dots: dots, counts: b8.counts };
    /* hands-off weeks: what moved while nobody steered */
    out.hands = handsOff.map(function (o) { var dr = (R.drift || []).filter(function (x) { return x.w === o.w; })[0], hh = H.filter(function (x) { return x.w === o.w; })[0], hp = H.filter(function (x) { return x.w === o.w - 1; })[0];
      return { w: o.w, kind: o.auto ? 'Auto-run' : 'No changes from you', cash: hh && hp ? hh.cash - hp.cash : null, moved: dr ? dr.parts.map(function (p) { var b = p.bits.concat(final ? p.hid || [] : []); return b.length ? 'No action on ' + p.en + ': ' + b.join(', ') : null; }).filter(Boolean) : [] }; });
    out.lensTable = E.LENS9.map(function (l) { return { id: l.id, en: l.en, kinds: Object.keys(E.DEC9).filter(function (k) { return E.DEC9[k][0] === l.id; }).map(function (k) { return E.DEC9[k][1] + (E.DEC9[k][2] ? ' (big call)' : ''); }) }; });
    out.journal = J.map(function (j) { return { n: j.n, w: j.w, d: j.d, k: j.k, x: j.x, l: E.lensOfJ(j), who: j.up ? 'passed up' : 'you', size: j.eff9 ? j.eff9.size : 1, tk: j.tk }; });
    return out;
  };

  /* ---------- B4: skill stats: tasks a skill gap blocks, seats fully covered ---------- */
  E.skillStats9 = function (S, ppl) {
    var out = { blocked: [], seats: 0, covered: 0 }, only = ppl ? ppl.map(function (p) { return p.id; }) : null;
    S.order.forEach(function (id) {
      var q = S.pos[id], h = holder(S, id); if (id === 'ceo' || !h || !working(h) || (only && only.indexOf(h.id) < 0)) return;
      out.seats++; var full = true;
      q.tasks.forEach(function (t) { var d = E.doerOf(S, q, t), req = t.req + (t.skill === 'dig' ? S.digitalBar : 0); if (sk(h, t.skill) < req) full = false; if (d && sk(d, t.skill) < req) out.blocked.push({ pid: d.id, name: d.name, task: t.name, skill: t.skill, skillEn: D.SKILL[t.skill].en, has: sk(d, t.skill), req: req }); });
      if (full) out.covered++;
    });
    out.blocked.sort(function (a, b) { return (a.has - a.req) - (b.has - b.req); });
    return out;
  };
  /* ---------- B6: the assessment clock waits for the commitment screen ---------- */
  var assessTick96 = E.assessTick;
  E.assessTick = function (S) { if (S && S.commit9Wait) return false; return assessTick96.apply(this, arguments); };
  /*V9-RULES*/

  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
