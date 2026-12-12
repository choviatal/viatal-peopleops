/* People Ops v0.13.1: departments and desks.
   CEO Office and IT are groups of their own. A head job can be opened in a department that already has a head (a second head: allowed, and it costs).
   An office holds a fixed number of desks: seats can be opened up to a quarter over its capacity, and every person over capacity crowds the room. No DOM in here. */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = root.PO || require('./engine-core.js');
  var clamp = E.clamp, log = E.log, working = E.working;
  /* starting values, tuned with the bots: how far over capacity desks may go; what two heads in one department cost each week; what the head already there feels */
  var O = E.W13.ORG = { limit: 1.25, twoAlign: 1.2, twoUnc: .5, passedInter: -8, passedDist: -6, passedMorale: -6, passedSting: 1, tie: -30 };
  function setDept(S, id, dept) { E.subtree(S, id).forEach(function (k) { var x = S.pos[k]; x.dept = dept; if (x.holder && S.people[x.holder]) S.people[x.holder].dept = dept; }); }
  function home(q) { var T = q && D.POS[q.tpl]; return T ? T.dept : null; }
  function ensure(S) {
    if (!S || !S.depts || !S.pos) return S;
    if (!S.depts.co) S.depts.co = { align: 60 }; if (!S.depts.it) S.depts.it = { align: 60 };
    if (S.org13) return S; S.org13 = 1;
    /* a save from before this build: a Secretary or an IT Specialist who reports to the CEO joins the new group; one under a manager stays where it is */
    S.order.forEach(function (id) { var q = S.pos[id], h = home(q); if (q && id !== 'ceo' && q.mgr === 'ceo' && (h === 'co' || h === 'it') && q.dept !== h) setDept(S, id, h); });
    return S;
  }
  E.org13 = ensure;

  /* ---------- desks ---------- */
  E.deskLimit13 = function (S, l) { return Math.floor(E.officeCap(S, l || 'hq') * O.limit); };
  E.desksAt13 = function (S, l) { l = l || 'hq'; return S.order.filter(function (id) { var q = S.pos[id]; return q && E.locOfUnit(S, q.dept) === l; }).length; };

  /* ---------- heads ---------- */
  E.isHeadJob13 = function (tpl) { for (var d in D.HEAD_JOBS) if (D.HEAD_JOBS[d] === tpl) return d; return null; };
  E.headSeats13 = function (S, dept, filled) { return S.order.filter(function (id) { var q = S.pos[id]; return q && id !== 'ceo' && q.dept === dept && q.isMgr && q.mgr === 'ceo' && (!filled || (q.holder && S.people[q.holder] && S.people[q.holder].status !== 'gone')); }); };
  /* who a new seat of this kind reports to unless the player says otherwise: the head of its department; the CEO for a head job, for the CEO Office and for IT without a manager */
  E.defaultMgr13 = function (S, tpl) { var T = D.POS[tpl]; if (!T || E.isHeadJob13(tpl) || T.dept === 'co') return 'ceo'; var hp = E.headPos(S, T.dept); return hp ? hp.id : 'ceo'; };
  /* the jobs that can be opened, in sections; the head job of each department comes first */
  E.openGroups13 = function () {
    return D.OPEN_ORDER.map(function (d) { var jobs = D.HIREABLE.filter(function (k) { return D.POS[k].dept === d; }); if (D.HEAD_JOBS[d]) jobs.unshift(D.HEAD_JOBS[d]); return { dept: d, jobs: jobs }; }).filter(function (g) { return g.jobs.length; });
  };

  var add0 = E.addPosition;
  E.addPosition = function (S, tpl, mgr, term) {
    ensure(S); var T = D.POS[tpl]; if (!T) return add0.apply(this, arguments);
    var headOf = E.isHeadJob13(tpl); if (headOf) mgr = 'ceo';
    var dept = mgr && mgr !== 'ceo' && S.pos[mgr] ? S.pos[mgr].dept : T.dept, l = E.locOfUnit(S, dept);
    if (E.desksAt13(S, l) >= E.deskLimit13(S, l)) return { err: E.locName(S, l) + ' has no room for another desk: ' + E.desksAt13(S, l) + ' desks in an office built for ' + E.officeCap(S, l) + '. Move to a bigger office in Company Hub first.' };
    var was = headOf ? E.headSeats13(S, headOf, true) : [], r = add0.call(this, S, tpl, mgr, term);
    if (r && r.ok && headOf && was.length) {
      /* a second head: the one already there takes it as being passed over */
      S.pos[r.id].second13 = S.week;
      was.forEach(function (id) { var h = S.people[S.pos[id].holder]; if (!h || !working(h)) return;
        if (E.meter13 && h.jInter != null) { E.meter13(S, h, 'jInter', O.passedInter); E.meter13(S, h, 'jDist', O.passedDist); h.sting13 = Math.min(E.W13.T2.stingMax, (h.sting13 || 0) + O.passedSting); }
        h.morale = clamp(h.morale + O.passedMorale, 0, 100);
        log(S, 'bad', h.name + ' hears that you are hiring a second ' + T.title + '. They take it as being passed over.', { ic: 'warn', pid: h.id });
      });
    }
    return r;
  };
  var hire0 = E.hire;
  E.hire = function (S) {
    var r = hire0.apply(this, arguments); if (!r || r.err || !r.pid) return r;
    var p = S.people[r.pid], q = p && S.pos[p.pos], d = q && E.isHeadJob13(q.tpl);
    if (d && q.mgr === 'ceo') E.headSeats13(S, d, true).forEach(function (id) { var o = S.people[S.pos[id].holder]; if (o && o.id !== p.id && E.addTie) { E.addTie(S, p.id, o.id, O.tie); log(S, 'people', p.name + ' and ' + o.name + ' now both head ' + E.unit(S, d).en + '. It is a cool start between them.', { ic: 'people', pid: o.id }); } });
    return r;
  };
  /* a CEO Office or IT seat that comes back to report to the CEO goes back to its own group */
  var setMgr0 = E.setManager;
  E.setManager = function (S, posId, newMgr) {
    var r = setMgr0.apply(this, arguments); if (!r || r.err) return r;
    var q = S.pos[posId], h = home(q); if (newMgr === 'ceo' && (h === 'co' || h === 'it') && q.dept !== h) setDept(S, posId, h);
    return r;
  };
  /* the weekly cost of two heads in one department: its direction blurs and people are less sure of things */
  E.org13Week = function (S) {
    ensure(S);
    Object.keys(D.HEAD_JOBS).forEach(function (d) {
      var hs = E.headSeats13(S, d, true).filter(function (id) { return working(S.people[S.pos[id].holder]); }); if (hs.length < 2) return;
      if (S.depts[d]) S.depts[d].align = clamp(S.depts[d].align - O.twoAlign, 0, 100);
      E.addUnc(S, O.twoUnc);
      if (S.week % 4 === 1 || !S.twoSaid13 || S.week - S.twoSaid13 >= 4) { S.twoSaid13 = S.week; log(S, 'info', E.unit(S, d).en + ' has ' + hs.length + ' heads: people are not sure whose direction counts.', { ic: 'people' }); }
    });
  };
  var end0 = E.endWeek; E.endWeek = function (S) { if (S && !S.over) E.org13Week(S); return end0.apply(this, arguments); };
  var new0 = E.newGame; E.newGame = function () { var S = new0.apply(this, arguments); if (S) { S.org13 = 1; ensure(S); } return S; };
  var day0 = E.runDay; E.runDay = function (S) { ensure(S); return day0.apply(this, arguments); };
  if (E.migrate13) { var mig0 = E.migrate13; E.migrate13 = function (S) { var r = mig0.apply(this, arguments); if (S && !S.over) ensure(S); return r; }; }
  /* the IT Manager reports for IT in the management meeting */
  if (E.meeting) { var meet0 = E.meeting; E.meeting = function (S) {
    if (!S || (S.meeting && S.meeting.w === S.week) || !E.dirHead || !E.dirHead(S, 'it')) return meet0.apply(this, arguments);
    var base = E.MEET_TEAMS; E.MEET_TEAMS = base.concat(['it']); try { return meet0.apply(this, arguments); } finally { E.MEET_TEAMS = base; }
  }; }
})(typeof window !== 'undefined' ? window : globalThis);
