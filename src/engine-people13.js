/* People Ops v0.13 (Build 9): what the player can do with the hidden people engine, and what people now ask for.
   Targets and promises in a 1:1 (T1), the reason given with a decision, asking the team before a change and the way news is told (T2),
   hints about what drives a person (T3), complaints and the fix that answers them (T4), days off.
   Every action here writes a journal line and an event record; the report counts those, never a hidden meter. No DOM in here. */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = root.PO || require('./engine-core.js');
  var clamp = E.clamp, has = E.has, working = E.working, log = E.log, money = E.money;
  var W = E.W13;
  function rnd(S) { return E.rnd13(S); }
  function staff(S) { return E.people(S).filter(function (p) { return !E.isMe(S, p) && p.status !== 'gone'; }); }
  function first(n) { return String(n || '').split(' ')[0]; }
  function T(S) { return E.th13(S); }
  function ev(S, o) { o.w = S.week; o.d = Math.min(S.day || 0, 4); T(S).ev.push(o); return o; }
  function lastJ(S, n0) { var J = S.journal || [], j = J[J.length - 1]; return j && j.n > n0 ? j : null; }
  function tag(S, n0, o) { var j = lastJ(S, n0); if (j) j.t13 = o; return j; }
  function spend(S, amt) { if (!amt) return; S.cash -= amt; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + amt; }
  function bump(p, k, d) { p[k] = clamp((p[k] || 0) + d, 0, 100); }
  function item(S, id) { return (S.backlog || []).filter(function (x) { return x.id === id; })[0]; }
  function drop(S, x) { S.backlog = (S.backlog || []).filter(function (y) { return y !== x; }); }
  function deptOf(S, p) { var q = E.posOf(S, p); return q ? q.dept : p.dept; }

  E.ASK13 = { complain13: 1, dayoff13: 1, news13: 1 };   /* requests answered on their own card, never with a calendar block */
  /* ---------- new kinds of decision, each on one lens ---------- */
  E.DEC9.setTarget13 = ['dev', 'Set a target'];
  E.DEC9.promise13 = ['fair', 'Made a promise'];
  E.DEC9.consult13 = ['fair', 'Asked the team before a change'];
  E.DEC9.deliver13 = ['rel', 'Chose how to tell the team'];
  E.DEC9.answer13 = ['judge', 'Answered a complaint'];
  E.DEC9.dayoffAns13 = ['fair', 'Answered a request for a day off'];
  E.DEC9.giveDayOff13 = ['fair', 'Gave a day off'];
  E.DEC9.promiseNo13 = ['fair', 'Said no, and why'];
  E.DEC9.promiseDone13 = ['fair', 'Kept a promise'];

  /* ---------- T1: a target and a promise, both set in a 1:1 ---------- */
  E.TARGET13 = { steady: 'Steady', stretch: 'Stretch', extreme: 'Extreme' };
  E.setTarget13 = function (S, pid, level) {
    var p = S.people[pid]; if (!p || !working(p) || E.isMe(S, p) || !E.TARGET13[level]) return { err: 'Not available' };
    T(S); var n0 = S.nJ || 0, fit = E.skillFit13(S, p), above = level !== 'steady' && fit < .9 ? 1 : 0;
    p.target = level; p.targetW13 = S.week;
    log(S, 'people', 'You agree a ' + E.TARGET13[level].toLowerCase() + ' target with ' + p.name + '.', { ic: 'target13', pid: p.id });
    E.jot(S, 'People', 'Set a ' + E.TARGET13[level].toLowerCase() + ' target for ' + p.name + ' in a 1:1');
    tag(S, n0, { k: 'target', pid: pid, level: level, above: above });
    ev(S, { k: 'target', pid: pid, level: level, above: above });
    if (level !== 'steady') E.reward13(S, p, 'ach', level === 'extreme' ? .3 : .15);
    E.eff13(S, p); return { ok: true };
  };
  /* v0.13.1: a promise is made about something specific, as a tick box on a 1:1 topic. What can carry one, and what keeps it:
       fix       a problem about them or their team (a line in the log)      kept when that line is put right
       ask       their open complaint                                        kept when it gets the matching answer
       dayoff    their request for a day off                                 kept when the day off is given
       raise     their pay, when below market, or their ask for more         kept by a raise, or a no with the reason
       train     a skill below what their seat needs, or their ask           kept by a coaching block or a course
       load      their workload, when over full hours                        kept when they are at or under full hours in the due week
       teamload  the team's workload (dashboard)                             kept when fewer people in the team are overloaded in the due week
       vacancy   an open seat in the team (dashboard)                        kept when a seat is filled
     Anything else has no tick box: a promise the player cannot keep to one person is not offered. */
  E.PROMISE13 = { raise: 'a pay review', promo: 'a promotion review', train: 'training', dayoff: 'a day off', load: 'a lighter workload', teamload: 'a lighter load for the team', vacancy: 'to fill the open seat', fix: 'to put it right', ask: 'to deal with their complaint' };
  function teamIds(S, p) { var t = E.teamOf ? E.teamOf(S, p) : {}, out = Object.keys(t || {}); if (out.indexOf(p.id) < 0) out.push(p.id); return out; }
  function overIn(S, p) { return teamIds(S, p).filter(function (id) { var x = S.people[id]; return x && working(x) && E.loadOf(S, x) > 1.02; }).length; }
  function vacIn(S, p) { var q = E.posOf(S, p), d = q ? q.dept : p.dept; return S.order.filter(function (id) { var x = S.pos[id]; return id !== 'ceo' && x && x.dept === d && !x.holder; }).length; }
  function seenLoad(S, p) { return E.loadKnown && E.loadKnown(S, p) ? (p.loadSeen != null ? p.loadSeen : E.loadOf(S, p)) : null; }
  /* what this person needs right now that the player can already see: each is a row in the 1:1 window with a promise tick box */
  E.promiseOffers13 = function (S, p) {
    var out = { log: {}, asks: [], stats: [], dash: {} }; if (!p || E.isMe(S, p)) return out;
    var open = {}; (p.promises || []).forEach(function (x) { if (x.state === 'open') open[x.what + ':' + (x.ref == null ? '' : x.ref)] = 1; });
    function free(what, ref) { return !open[what + ':' + (ref == null ? '' : ref)]; }
    (S.feed || []).forEach(function (e) { if (S.week - e.w <= 3 && e.t === 'bad' && !e.fixed && free('fix', e.n)) out.log[e.n] = { what: 'fix', ref: e.n, say: 'Promise to put this right' }; });
    (S.backlog || []).forEach(function (x) {
      if (x.pid !== p.id) return;
      if (x.kind === 'complain13' && free('ask', x.id)) out.asks.push({ id: x.id, what: 'ask', ref: x.id, label: E.backlogTitle(S, x), say: 'Promise to deal with it' });
      else if (x.kind === 'dayoff13' && free('dayoff')) out.asks.push({ id: x.id, what: 'dayoff', ref: null, label: E.backlogTitle(S, x), say: 'Promise the day off' });
      else if (x.kind === 'pay' && free('raise')) out.asks.push({ id: x.id, what: 'raise', ref: null, label: E.backlogTitle(S, x), say: 'Promise a pay review' });
      else if (x.kind === 'train' && free('train')) out.asks.push({ id: x.id, what: 'train', ref: null, label: E.backlogTitle(S, x), say: 'Promise the training' });
    });
    var L = seenLoad(S, p), q = E.posOf(S, p), gap = E.payGap(S, p);
    if (L != null && L > 1.02 && free('load')) out.stats.push({ v: 'load', what: 'load', label: 'Workload: over their full hours', say: 'Promise to bring it down' });
    if (gap < -.05 && free('raise') && !out.asks.some(function (a) { return a.what === 'raise'; })) out.stats.push({ v: 'pay', what: 'raise', label: 'Pay: below the market for the job', say: 'Promise a pay review' });
    if (q && E.knows(S, p) && free('train') && !out.asks.some(function (a) { return a.what === 'train'; })) { var low = q.tasks.filter(function (t) { return E.sk(p, t.skill) < t.req; })[0]; if (low) out.stats.push({ v: 'skill', what: 'train', label: 'Skills: ' + D.SKILL[low.skill].en + ' is below what the seat needs', say: 'Promise training' }); }
    if (overIn(S, p) > 0 && free('teamload')) out.dash.workload = { what: 'teamload', say: 'Promise to bring the team\'s load down' };
    if (vacIn(S, p) > 0 && free('vacancy')) out.dash.vacancies = { what: 'vacancy', say: 'Promise to fill the open seat' };
    return out;
  };
  E.promise13 = function (S, pid, what, due, extra) {
    var p = S.people[pid]; if (!p || !working(p) || E.isMe(S, p) || !E.PROMISE13[what]) return { err: 'Not available' };
    T(S); extra = extra || {}; due = Math.max(S.week + 1, Math.min(S.week + 4, due || S.week + 3));
    var ref = extra.ref == null ? null : extra.ref;
    if ((p.promises || []).some(function (x) { return x.state === 'open' && x.what === what && (x.ref == null ? null : x.ref) === ref; })) return { err: 'You already promised ' + first(p.name) + ' ' + E.PROMISE13[what] };
    var n0 = S.nJ || 0, pr = { what: what, madeWeek: S.week, dueWeek: due, state: 'open' };
    if (ref != null) pr.ref = ref;
    if (what === 'teamload') pr.n0 = overIn(S, p); if (what === 'vacancy') pr.n0 = vacIn(S, p);
    p.promises.push(pr);
    log(S, 'people', 'You promise ' + p.name + ' ' + E.PROMISE13[what] + ' by week ' + due + '.', { ic: 'promise13', pid: p.id });
    E.jot(S, 'People', 'Promised ' + p.name + ' ' + E.PROMISE13[what] + ' by week ' + due);
    tag(S, n0, { k: 'promise', pid: pid, what: what, due: due });
    ev(S, { k: 'promise', pid: pid, what: what, due: due });
    return { ok: true };
  };
  function settle(S, p, what, kept, how, ref) {
    var pr = (p.promises || []).filter(function (x) { return x.state === 'open' && x.what === what && (ref == null || x.ref === ref); })[0]; if (!pr) return false;
    var Tt = T(S); pr.state = kept ? 'kept' : 'broken'; pr.doneWeek = S.week; if (how) pr.how = how;
    if (kept) { Tt.pk++; E.meter13(S, p, 'jInter', W.T2.promiseKept); log(S, 'good', how === 'no' ? 'You told ' + p.name + ' the answer on ' + E.PROMISE13[what] + ' is no, and why. The promise is kept.' : 'Promise kept: ' + p.name + ' got ' + E.PROMISE13[what] + '.', { ic: 'promise13', pid: p.id }); }
    else { Tt.pb++; E.meter13(S, p, 'jInter', W.T2.promiseBroken); bump(p, 'morale', -5); p.sting13 = Math.min(W.T2.stingMax, (p.sting13 || 0) + W.T2.stingBroken); log(S, 'bad', 'Promise broken: ' + p.name + ' was promised ' + E.PROMISE13[what] + ' by week ' + pr.dueWeek + '.', { ic: 'promise13', pid: p.id }); }
    ev(S, { k: kept ? 'kept' : 'broken', pid: p.id, what: what, how: how || null });
    E.eff13(S, p); return true;
  }
  E.openPromises13 = function (S, pid) { var p = S.people[pid]; return p ? (p.promises || []).filter(function (x) { return x.state === 'open'; }) : []; };
  /* the honest way out of a promise: tell them the answer is no, and why. It counts as kept. */
  E.promiseNo13 = function (S, pid, what) {
    var p = S.people[pid]; if (!p || (what !== 'raise' && what !== 'promo') || !E.openPromises13(S, pid).some(function (x) { return x.what === what; })) return { err: 'Not available' };
    var n0 = S.nJ || 0; settle(S, p, what, true, 'no'); bump(p, 'morale', -3);
    E.jot(S, 'People', 'Told ' + p.name + ' the answer on ' + E.PROMISE13[what] + ' is no, and why'); tag(S, n0, { k: 'no', pid: pid, what: what });
    return { ok: true };
  };
  /* training promised and arranged: a short course booked for next week. It counts as kept. */
  E.promiseDone13 = function (S, pid, what) {
    var p = S.people[pid]; if (!p || what !== 'train' || !E.openPromises13(S, pid).some(function (x) { return x.what === 'train'; })) return { err: 'Not available' };
    var cost = 15000; if (S.cash < cost) return { err: 'Not enough cash' };
    var n0 = S.nJ || 0; spend(S, cost); E.motivate13(S, p, W.T4.learn); E.reward13(S, p, 'ach', .3); settle(S, p, 'train', true);
    E.jot(S, 'People', 'Booked the course promised to ' + p.name + ' (' + money(cost) + ')'); tag(S, n0, { k: 'trainDone', pid: pid });
    return { ok: true };
  };
  function dayOff(S, p) { p.off13 = S.week + 1; bump(p, 'stress', -10); bump(p, 'morale', 3); p.fix13.load = Math.min(60, (p.fix13.load || 0) + 15); }
  E.giveDayOff13 = function (S, pid) {
    var p = S.people[pid]; if (!p || !working(p) || E.isMe(S, p)) return { err: 'Not available' };
    if (p.off13 === S.week + 1) return { err: first(p.name) + ' already has a day off next week' };
    T(S); var n0 = S.nJ || 0; dayOff(S, p);
    log(S, 'people', p.name + ' takes a day off next week.', { ic: 'leave', pid: p.id });
    E.jot(S, 'People', 'Gave ' + p.name + ' a day off'); tag(S, n0, { k: 'dayoff', pid: pid });
    settle(S, p, 'dayoff', true);
    return { ok: true };
  };

  /* ---------- T2 fair rules: the same kind of case, decided the same way or with a reason ----------
     jProc drops only when a case is decided differently from the last one of its kind and no reason is given. An explained exception costs nothing,
     so deciding by the book and deciding case by case both stay open to the player. */
  E.reason13 = function (S, id, on) { T(S).why = on ? id : null; return { ok: true }; };
  E.reasonOn13 = function (S, id) { return !!(S.th13 && S.th13.why === id); };
  E.case13 = function (S, kind, ans, pid, reasoned) {
    T(S); var prev = null; for (var i = S.cases.length - 1; i >= 0; i--) if (S.cases[i].kind === kind) { prev = S.cases[i]; break; }
    var inc = !!(prev && prev.ans !== ans), p = S.people[pid], dept = p ? deptOf(S, p) : null;
    S.cases.push({ kind: kind, ans: ans, w: S.week, pid: pid || null, why: reasoned ? 1 : 0, inc: inc ? 1 : 0 });
    if (S.cases.length > 400) S.cases.splice(0, S.cases.length - 400);
    if (inc && !reasoned) {
      var near = E.pol(S, 'hq', 'appeal') ? W.T2.inconsistentAppeal : W.T2.inconsistent;
      staff(S).forEach(function (x) { if (working(x)) E.meter13(S, x, 'jProc', deptOf(S, x) === dept ? near : W.T2.inconsistentOthers); });
      log(S, 'info', 'People notice: the last case like this went the other way, and nobody said why.', { ic: 'scale' });
    }
    ev(S, { k: 'case', kind: kind, ans: ans, inc: inc ? 1 : 0, why: reasoned ? 1 : 0 });
    return { inc: inc, reasoned: !!reasoned };
  };

  /* ---------- T2 fair share: a raise or a step up, seen by the peers who know (same team, same level) ---------- */
  function share(S, p, kind, n0) {
    if (!p || p.jDist == null) return;
    E.meter13(S, p, 'jDist', W.T2.distGot);
    var mine = E.ratio13(S, p), outMine = E.out13(S, p), below = 0;
    E.peersOf13(S, p).forEach(function (y) {
      var d = clamp(W.T2.distK * (E.ratio13(S, y) - mine), W.T2.distLo, W.T2.distHi);
      E.meter13(S, y, 'jDist', d);
      if (y.salary < p.salary && E.out13(S, y) >= outMine) below++;
    });
    var j = lastJ(S, n0); if (j) { j.t13 = j.t13 || {}; j.t13.k = j.t13.k || kind; j.t13.peers = E.peersOf13(S, p).length; j.t13.below = below; j.t13.pid = p.id; }
    ev(S, { k: 'share', what: kind, pid: p.id, peers: E.peersOf13(S, p).length, below: below });
  }
  var raise0 = E.raise;
  E.raise = function (S, pid) {
    var n0 = S.nJ || 0, r = raise0.apply(this, arguments), p = S.people[pid];
    if (r !== false && !(r && r.err) && p && S.th13) { share(S, p, 'raise', n0); settle(S, p, 'raise', true); }
    return r;
  };
  var decide0 = E.decide;
  E.decide = function (S, id, yes) {
    var x = item(S, id), n0 = S.nJ || 0, sup = x && x.kind === 'support' ? { what: x.what, m: x.pid, n: x.pid2 } : null, why = E.reasonOn13(S, id);
    var r = decide0.apply(this, arguments);
    if (!sup || r === false || (r && r.err) || !S.th13) return r;
    var m = S.people[sup.m], n = S.people[sup.n], c = E.case13(S, 'support:' + sup.what, yes ? 'yes' : 'no', sup.n, why), j = lastJ(S, n0);
    if (j) { j.t13 = j.t13 || {}; j.t13.why = why ? 1 : 0; j.t13.inc = c.inc ? 1 : 0; }
    if (!yes && !why && m && m.jDist != null) E.meter13(S, m, 'jInter', W.T2.handedDown);
    if (yes && n && n.jDist != null) {
      if (sup.what === 'promote') { share(S, n, 'promote', n0); E.motivate13(S, n, W.T4.promo); E.reward13(S, n, 'pow', .3); settle(S, n, 'promo', true); if (j) j.t13.seen = n.motiveSeen ? 1 : 0; ev(S, { k: 'move', what: 'promote', pid: n.id, seen: n.motiveSeen ? 1 : 0 }); }
      if (sup.what === 'recog') recognised(S, n);
    }
    T(S).why = null; return r;
  };
  function recognised(S, p) {
    E.motivate13(S, p, W.T4.recog); E.reward13(S, p, 'ach', .4); E.reward13(S, p, 'pow', .15);
    ev(S, { k: 'recog', pid: p.id, seen: p.motiveSeen ? 1 : 0, match: p.motive === 'ach' || p.motive === 'pow' ? 1 : 0 });
  }
  if (E.decideTrain) { var train0 = E.decideTrain; E.decideTrain = function (S, id, ans) {
    var x = item(S, id), pid = x ? x.pid : null, why = E.reasonOn13(S, id), r = train0.apply(this, arguments);
    if (r === false || (r && r.err) || !S.th13 || !pid) return r;
    var yes = ans === 'approve' || ans === 'coach', p = S.people[pid]; E.case13(S, 'train', yes ? 'yes' : 'no', pid, why);
    if (p && p.jDist != null) { if (yes) { E.motivate13(S, p, W.T4.learn); E.reward13(S, p, 'ach', .3); settle(S, p, 'train', true); } else if (!why) E.meter13(S, p, 'jInter', W.T2.handedDown); }
    T(S).why = null; return r;
  }; }
  var assign0 = E.assign;
  E.assign = function (S, pid) {
    var p = S.people[pid], q0 = p ? E.posOf(S, p) : null, l0 = q0 ? q0.lvl : 0, n0 = S.nJ || 0, r = assign0.apply(this, arguments);
    if (r === false || (r && r.err) || !p || !S.th13 || p.jDist == null) return r;
    var q1 = E.posOf(S, p), up = q1 && q1.lvl > l0, j = lastJ(S, n0);
    if (j) { j.t13 = j.t13 || {}; j.t13.k = 'move'; j.t13.seen = p.motiveSeen ? 1 : 0; j.t13.pid = pid; }
    ev(S, { k: 'move', what: up ? 'promote' : 'move', pid: pid, seen: p.motiveSeen ? 1 : 0 });
    if (up) { share(S, p, 'promote', n0); E.motivate13(S, p, W.T4.promo); settle(S, p, 'promo', true); }
    if (q1 && q1.isMgr) E.reward13(S, p, 'pow', .4);
    E.peers13(S); E.eff13(S, p); return r;
  };

  /* ---------- T2 fair rules: ask the team before a change, or change now ---------- */
  var POLFN = { togglePolicy: 1, setPolicy: 1, policyLevel: 1, setBenefit: 1, followHq: 1, copyPolicies: 1 }, polDepth = 0;
  function polLabel(f, a) {
    var id = f === 'followHq' ? a[1] : a[0], P = (D.POLICIES || []).filter(function (x) { return x.id === id; })[0], B = (D.BENEFITS || []).filter(function (x) { return x.id === id; })[0];
    return f === 'copyPolicies' ? 'the branch policies' : P ? P.en : B ? B.en : 'a policy';
  }
  function polLoc(f, a) { return f === 'togglePolicy' ? a[1] : f === 'setPolicy' || f === 'policyLevel' ? a[2] : f === 'followHq' ? a[0] : f === 'copyPolicies' ? a[1] : null; }
  Object.keys(POLFN).forEach(function (f) {
    var f0 = E[f]; if (!f0) return;
    E[f] = function (S) {
      var a = Array.prototype.slice.call(arguments, 1), top = S && S.th13 && polDepth === 0, app = top && S.th13.applying, n0 = S ? S.nJ || 0 : 0;
      var id = f === 'followHq' ? a[1] : a[0], l = polLoc(f, a) || 'hq', P = D.POLICY[id], B = D.BENEFIT && D.BENEFIT[id];
      function now() { return f === 'setBenefit' ? E.ben(S, id) : P ? E.pol(S, l, id) : null; }
      var before = top ? now() : null, appeal0 = top ? E.pol(S, 'hq', 'appeal') : 0;
      polDepth++; var r; try { r = f0.apply(this, arguments); } finally { polDepth--; }
      if (!top || r === false || (r && r.err)) return r;
      var after = now(); if (f !== 'copyPolicies' && before === after) return r;        /* nothing changed */
      function here(p) { return l === 'hq' || (E.locOf(S, p) || 'hq') === l; }
      var appeal1 = E.pol(S, 'hq', 'appeal'); if (appeal1 && !appeal0) E.meterAll13(S, 'jProc', W.T2.appealOn); else if (appeal0 && !appeal1) E.meterAll13(S, 'jProc', -W.T2.appealOn);
      /* fair rules: a change made after asking the team builds trust in the rules; one made without asking costs it */
      E.meterAll13(S, 'jProc', app ? W.T2.consulted : W.T2.noConsult, here);
      ev(S, { k: 'pol', id: id, asked: app ? 1 : 0 });
      if (!app) {
        var j = lastJ(S, n0); if (j) { j.t13 = j.t13 || {}; j.t13.k = 'pol'; j.t13.asked = 0; }
        /* what the team has to be told: a benefit or a freedom taken away is bad news; a new policy is an announcement. Asked first, they already know. */
        if (f === 'setBenefit' && after < before && B) E.news13(S, 1, 'The ' + B.en.toLowerCase() + ' benefit is cut.', 'ben:' + id + ':' + S.week);
        else if (P && before && !after && { flex: 1, hybrid: 1, opendoor: 1 }[id]) E.news13(S, 1, P.en + ' ends.', 'pol:' + id + ':' + S.week);
        else if (P && !before && after) E.news13(S, 0, 'New policy: ' + P.en + '.', 'pol:' + id + ':' + S.week);
      }
      E.hyg13(S); return r;
    };
  });
  E.consultable13 = function (f) { return !!POLFN[f]; };
  E.consult13 = function (S, f) {
    var a = Array.prototype.slice.call(arguments, 2), Tt = T(S); if (!POLFN[f] || !E[f]) return { err: 'Not available' };
    if (Tt.polQ.some(function (q) { return !q.done && q.f === f && String(q.a[0]) === String(a[0]); })) return { err: 'You are already asking the team about this' };
    var n0 = S.nJ || 0, q = { id: ++Tt.nid, f: f, a: a, w: S.week, label: polLabel(f, a) }; Tt.polQ.push(q);
    var at = place(S, { t: 'consult13', q: q.id });
    log(S, 'people', 'You will ask the team before changing ' + q.label + (at >= 0 ? ': ' + E.slotName13(at) + '.' : ': next week.'), { ic: 'ask13' });
    E.jot(S, 'Company', 'Asked the team before changing ' + q.label); tag(S, n0, { k: 'consult', label: q.label });
    return { ok: true, at: at };
  };
  E.slotName13 = function (i) { return D.DAYS[Math.floor(i / 4)] + ' ' + ['09:00', '11:00', '13:30', '15:30'][i % 4]; };
  /* a block the game books for the player: this week if a slot is free, otherwise first thing next week */
  function place(S, b) { var at = E.addBlock(S, b); if (at < 0) T(S).pend = (T(S).pend || []).concat([b]); return at; }
  /* a meeting the player chose and that is no longer on the calendar (the week was cleared, or there was no room): the game books the first free slot again */
  E.ensure13 = function (S) {
    var Tt = S.th13; if (!Tt) return;
    function on(f) { for (var i = E.minIndex(S); i < 20; i++) if (S.cal[i] && f(S.cal[i])) return true; return false; }
    if (Tt.news.some(function (n) { return n.state === 'explain'; }) && !on(function (b) { return b.t === 'townhall'; })) E.addBlock(S, { t: 'townhall' });
    Tt.news.forEach(function (n) { if (n.state === 'short' && !on(function (b) { return b.t === 'announce13' && b.news === n.id; })) E.addBlock(S, { t: 'announce13', news: n.id }); });
    Tt.polQ.forEach(function (q) { if (!q.done && !on(function (b) { return b.t === 'consult13' && b.q === q.id; })) E.addBlock(S, { t: 'consult13', q: q.id }); });
    Tt.pend = [];
  };
  var runDay0 = E.runDay;
  E.runDay = function (S) { if (S && S.th13 && !S.over) E.ensure13(S); return runDay0.apply(this, arguments); };
  /* a resignation is recorded the week it is handed in, whatever a retention talk does afterwards */
  var endWeek13 = E.endWeek;
  E.endWeek = function (S) {
    var was = {}, wk = S.week; if (S.th13) E.people(S).forEach(function (p) { was[p.id] = p.status; });
    var r = endWeek13.apply(this, arguments);
    if (S.th13) E.people(S).forEach(function (p) { if (was[p.id] === 'active' && p.status === 'notice' && !p.letgo13) S.th13.ev.push({ k: 'resign', pid: p.id, w: wk, d: 4 }); });
    return r;
  };
  var planWeek0 = E.planWeek;
  E.planWeek = function (S) {
    var r = planWeek0.apply(this, arguments), Tt = S.th13;
    if (Tt && Tt.pend && Tt.pend.length) { var keep = []; Tt.pend.forEach(function (b) { if (E.addBlock(S, b) < 0) keep.push(b); }); Tt.pend = keep; }
    return r;
  };

  /* ---------- T2a public moments: how the player tells the team ----------
     Explain the why and take questions: jInter +5 for all, at a town hall (2 slots). Short announcement: +1, 1 block. Message only: -4, more for people driven by belonging.
     The outcome scales with the player's communication skill; a player under heavy stress explains less well. */
  E.NEWS13 = { explain: 'Explain the why and take questions', short: 'Short announcement, details later', message: 'Message only, no meeting' };
  E.news13 = function (S, bad, x, key, soft) {
    var Tt = T(S); if (key && Tt.news.some(function (n) { return n.key === key || (n.keys || []).indexOf(key) >= 0; })) return null;
    var open = Tt.news.filter(function (n) { return n.state === 'open' && !!n.bad === !!bad; })[0];
    if (open) { open.more = (open.more || []).concat([x]); if (key) open.keys = (open.keys || []).concat([key]); if (!soft) open.soft = 0; return open; }
    var n = { id: ++Tt.nid, bad: bad ? 1 : 0, x: x, key: key || null, w: S.week, d: Math.min(S.day || 0, 4), state: 'open', soft: soft ? 1 : 0 }; Tt.news.push(n);
    E.pushBacklog(S, { kind: 'news13', news: n.id, due: 999, due13: S.week + 1 });
    log(S, bad ? 'bad' : 'info', (bad ? 'Bad news to tell the team: ' : 'News to tell the team: ') + x, { ic: 'mega' });
    return n;
  };
  E.newsOf13 = function (S, id) { return (T(S).news || []).filter(function (n) { return n.id === id; })[0]; };
  function comF(S) { var c = E.me(S); return clamp(.7 + .1 * E.sk(c, 'com'), .6, 1.3); }
  function tell(S, n, how) {
    var f = comF(S), c = E.me(S), t2 = W.T2;
    if (how === 'explain') E.meterAll13(S, 'jInter', t2.explain * f + (c.stress > 70 ? t2.stressed : 0));
    else if (how === 'short') E.meterAll13(S, 'jInter', t2.short * f);
    else staff(S).forEach(function (p) { if (!working(p)) return;
      E.meter13(S, p, 'jInter', (how === 'grapevine' ? t2.grapevine : t2.message) + (p.motive === 'aff' ? t2.messageAff : 0));
      if (n.bad) p.sting13 = Math.min(t2.stingMax, (p.sting13 || 0) + ((how === 'grapevine' ? t2.stingGrapevine : t2.stingMessage) + (p.motive === 'aff' ? t2.stingMessageAff : 0)) * (n.soft ? t2.stingResign : 1));
    });
    if (how === 'explain') staff(S).forEach(function (p) { E.reward13(S, p, 'aff', .15); if (n.bad && working(p)) { p.sting13 = Math.max(0, (p.sting13 || 0) - .5); p.flight = Math.max(p.fl13 || 0, (p.flight || 0) - t2.explainRelief); } });
    n.state = 'done'; n.told = how; n.toldW = S.week;
    ev(S, { k: 'news', bad: n.bad, how: how });
  }
  E.deliver13 = function (S, id, how) {
    var x = item(S, id), n = x && x.kind === 'news13' ? E.newsOf13(S, x.news) : null; if (!n || n.state !== 'open' || !E.NEWS13[how]) return { err: 'Not available' };
    var n0 = S.nJ || 0, what = n.bad ? 'the bad news' : 'the news', at = null; drop(S, x); n.choice = how; n.choiceW = S.week;
    if (how === 'message') { tell(S, n, 'message'); log(S, 'people', 'You send a message about ' + what + '. No meeting.', { ic: 'mega' }); }
    else if (how === 'short') { n.state = 'short'; at = place(S, { t: 'announce13', news: n.id }); log(S, 'people', 'You will make a short announcement' + (at >= 0 ? ': ' + E.slotName13(at) + '.' : ' next week.'), { ic: 'mega' }); }
    else {
      n.state = 'explain'; var has = -1; for (var i = E.minIndex(S); i < 20; i++) if (S.cal[i] && S.cal[i].t === 'townhall') { has = i; break; }
      at = has >= 0 ? has : place(S, { t: 'townhall' });
      log(S, 'people', 'You will explain ' + what + ' and take questions at a town hall' + (at >= 0 ? ': ' + E.slotName13(at) + '.' : ' next week.'), { ic: 'mega' });
    }
    E.jot(S, 'Company', (n.bad ? 'Bad news' : 'News') + ' (' + n.x + '): ' + E.NEWS13[how].toLowerCase());
    tag(S, n0, { k: 'news', bad: n.bad, how: how });
    return { ok: true, at: at };
  };
  /* the booked blocks, when their time comes */
  E.block13 = function (S, b) {
    var Tt = T(S);
    if (b.t === 'townhall') Tt.news.forEach(function (n) { if (n.state === 'explain') { tell(S, n, 'explain'); log(S, 'good', 'Town hall: you explain why, and take questions. ' + (n.bad ? 'Hard news lands better this way.' : 'People know where they stand.'), { ic: 'mega' }); } });
    else if (b.t === 'announce13') Tt.news.forEach(function (n) { if (n.state === 'short') { tell(S, n, 'short'); log(S, 'info', 'Short announcement made. The details are still to come.', { ic: 'mega' }); } });
    else if (b.t === 'consult13') {
      var q = Tt.polQ.filter(function (x) { return x.id === b.q && !x.done; })[0]; if (!q) return;
      q.done = S.week; Tt.applying = q.id; var r; try { r = E[q.f].apply(null, [S].concat(q.a)); } finally { Tt.applying = 0; }
      staff(S).forEach(function (p) { E.reward13(S, p, 'pow', .15); });
      log(S, r && r.err ? 'info' : 'good', r && r.err ? 'You asked the team about ' + q.label + ', but the change could not be made: ' + r.err + '.' : 'You asked the team first, then changed ' + q.label + '.', { ic: 'ask13' });
    }
  };

  /* ---------- T4: complaints, and the kind of fix that answers them ----------
     complaint chance = trait propensity x max(p.hyg) / 100 x week factor. A comfort complaint closes with the fix for that comfort need.
     A growth complaint closes with recognition, training or a lead task. The wrong kind of fix still does what it does, but the complaint stays open. */
  E.COMPLAINT13 = {
    pay: ['says friends elsewhere earn more for the same job', 'asks why the pay has not moved with the work'],
    load: ['says there are not enough hours in the week', 'says the work keeps piling up and nothing comes off the list'],
    space: ['says the office is too cramped and noisy to think', 'says there is nowhere to sit down and eat or take a break'],
    rules: ['says every small thing needs a form and a signature', 'says the rules slow the work more than they protect it'],
    tools: ['says the laptop and the systems slow everything down', 'says half the day goes on things a proper system would do'],
    grow: ['says the work has stopped teaching them anything', 'feels nobody notices what they deliver', 'wants more say in how the work is done']
  };
  E.FIX13 = {
    pay: { en: 'Raise their pay by 5%', kind: 'comfort', cost: 0 },
    load: { en: 'Bring in help for a month', kind: 'comfort', cost: 20000 },
    space: { en: 'Fix up their workplace', kind: 'comfort', cost: 15000 },
    rules: { en: 'Go through the rules with them and cut what does not apply', kind: 'comfort', cost: 0 },
    tools: { en: 'Buy them better tools', kind: 'comfort', cost: 25000 },
    recog: { en: 'Recognise their work in front of the team', kind: 'growth', cost: 5000 },
    train: { en: 'Send them on a course', kind: 'growth', cost: 15000 },
    lead: { en: 'Give them a piece of work to lead', kind: 'growth', cost: 0 },
    listen: { en: 'Listen, and change nothing', kind: 'none', cost: 0 }
  };
  E.complaintText13 = function (S, x) { var p = S.people[x.pid], a = E.COMPLAINT13[x.c] || ['has a complaint']; return (p ? p.name : 'Someone') + ' ' + a[(x.v || 0) % a.length] + '.'; };
  function propensity(p) { var x = .16; if (has(p, 'straight') || has(p, 'hothead') || has(p, 'ego')) x *= 1.6; if (has(p, 'krengjai')) x *= .4; if (has(p, 'easygoing')) x *= .6; return x; }
  function complain(S, p, c) {
    if (!p || (S.backlog || []).some(function (x) { return x.kind === 'complain13' && x.pid === p.id; })) return null;
    var x = { kind: 'complain13', pid: p.id, c: c, v: Math.floor(rnd(S) * 3), due: 999, due13: S.week + 3, tries: 0 };
    E.pushBacklog(S, x); ev(S, { k: 'complaint', pid: p.id, c: c, growth: c === 'grow' ? 1 : 0 });
    log(S, 'people', E.complaintText13(S, x), { ic: 'complain13', pid: p.id });
    return x;
  }
  E.answer13 = function (S, id, fix) {
    var x = item(S, id), F = E.FIX13[fix]; if (!x || x.kind !== 'complain13' || !F) return { err: 'Not available' };
    var p = S.people[x.pid]; if (!p || !working(p)) { drop(S, x); return { err: 'No longer here' }; }
    if (S.cash < F.cost) return { err: 'Not enough cash' };
    if ((x.tried || {})[fix]) return { err: 'You already tried that' };
    var n0 = S.nJ || 0, growth = x.c === 'grow', match = growth ? F.kind === 'growth' : fix === x.c, t4 = W.T4;
    spend(S, F.cost);
    if (fix === 'pay') E.raise(S, p.id, .05, true);
    if (F.kind === 'comfort') { p.fix13[fix] = Math.min(80, (p.fix13[fix] || 0) + t4.fix); if (fix === 'load') bump(p, 'stress', -6); }
    if (fix === 'recog') recognised(S, p);
    if (fix === 'train') { E.motivate13(S, p, t4.learn); E.reward13(S, p, 'ach', .3); settle(S, p, 'train', true); }
    if (fix === 'lead') { E.motivate13(S, p, t4.lead); E.reward13(S, p, 'pow', .4); }
    if (fix === 'listen') E.meter13(S, p, 'jInter', 1);
    x.tries++; x.tried = x.tried || {}; x.tried[fix] = 1;
    if (match) { drop(S, x); settle(S, p, 'ask', true, null, x.id); bump(p, 'morale', 4); E.meter13(S, p, 'jInter', 2); log(S, 'good', 'You answer ' + p.name + ': ' + F.en.toLowerCase() + '. That was what it was about.', { ic: 'complain13', pid: p.id }); }
    else { bump(p, 'morale', -1); log(S, 'info', 'You answer ' + p.name + ': ' + F.en.toLowerCase() + '. They thank you, but it is still on their mind.', { ic: 'complain13', pid: p.id }); }
    E.jot(S, 'People', 'Answered ' + p.name + ' (' + (E.COMPLAINT13[x.c] || [''])[(x.v || 0) % (E.COMPLAINT13[x.c] || ['']).length] + '): ' + F.en.toLowerCase());
    tag(S, n0, { k: 'answer', pid: p.id, fix: fix, match: match ? 1 : 0, cost: F.cost });
    ev(S, { k: 'answer', pid: p.id, c: x.c, fix: fix, match: match ? 1 : 0, cost: F.cost });
    E.hyg13(S); E.eff13(S, p); return { ok: true, match: match };
  };

  /* ---------- a person asks for a day off ---------- */
  E.dayoffAns13 = function (S, id, ans) {
    var x = item(S, id); if (!x || x.kind !== 'dayoff13' || ['give', 'later', 'no'].indexOf(ans) < 0) return { err: 'Not available' };
    var p = S.people[x.pid], why = E.reasonOn13(S, id), n0 = S.nJ || 0; drop(S, x); if (!p || !working(p)) return { err: 'No longer here' };
    var c = E.case13(S, 'dayoff', ans === 'no' ? 'no' : 'yes', p.id, why);
    if (ans === 'give') { dayOff(S, p); settle(S, p, 'dayoff', true); log(S, 'people', 'You give ' + p.name + ' the day off next week.', { ic: 'leave', pid: p.id }); }
    else if (ans === 'later') { p.promises.push({ what: 'dayoff', madeWeek: S.week, dueWeek: S.week + 3, state: 'open' }); ev(S, { k: 'promise', pid: p.id, what: 'dayoff', due: S.week + 3 }); log(S, 'people', 'Not next week: you promise ' + p.name + ' a day off by week ' + (S.week + 3) + '.', { ic: 'promise13', pid: p.id }); }
    else { bump(p, 'morale', why ? -1 : -3); if (!why) E.meter13(S, p, 'jInter', W.T2.handedDown); log(S, 'people', 'You turn down ' + p.name + '\'s day off' + (why ? ', and say why.' : '.'), { ic: 'leave', pid: p.id }); }
    E.jot(S, 'People', p.name + ' asked for a day off: ' + (ans === 'give' ? 'given' : ans === 'later' ? 'promised for later' : why ? 'turned down, with the reason' : 'turned down'));
    tag(S, n0, { k: 'dayoffAns', pid: p.id, ans: ans, why: why ? 1 : 0, inc: c.inc ? 1 : 0 });
    T(S).why = null; return { ok: true };
  };

  /* ---------- T3: soft hints about what drives a person ---------- */
  E.HINT13 = {
    ach: ['keeps asking how the numbers look', 'lights up when a hard job lands on their desk', 'talks about the result before anything else'],
    aff: ['seems happiest when the whole team is in the room', 'asks about people before asking about the work', 'goes quiet when left out of the group'],
    pow: ['lights up when they lead the room', 'wants a say before things are decided', 'likes their name on the work']
  };
  E.hintText13 = function (S, p) { var a = E.HINT13[p.motive] || ['']; return a[(p.hintV13 || 0) % a.length]; };
  E.hint13 = function (S, p, from) {
    if (!p || p.motiveSeen || !p.motive) return false;
    p.motiveSeen = true; p.hintW13 = S.week; p.hintV13 = Math.floor(rnd(S) * 3);
    log(S, 'insight', (from ? from.name + ' mentions that ' : 'You notice that ') + p.name + ' ' + E.hintText13(S, p) + '.', { ic: 'hint13', pid: p.id });
    ev(S, { k: 'hint', pid: p.id }); return true;
  };
  function maybeHint(S, p, chance) { if (p && working(p) && !p.motiveSeen && rnd(S) < chance) E.hint13(S, p, null); }
  var oneTopic0 = E.oneTopic;
  E.oneTopic = function (S, p, topic) {
    if (!topic) return oneTopic0.apply(this, arguments);
    var r;
    if (topic.k === 'target13') r = E.setTarget13(S, p.id, topic.v === 'hard' ? 'extreme' : topic.v);
    else if (topic.k === 'promise13') { var pv = String(topic.v).split(':'); r = E.promise13(S, p.id, pv[0], S.week + (+pv[1] || 3)); }      /* a 1:1 saved by the first v0.13 preview */
    else if (topic.k === 'ask13' || topic.k === 'stat13') { if (working(p)) { E.meter13(S, p, 'jInter', 1); log(S, 'people', 'You talk with ' + p.name + ' about ' + (topic.k === 'ask13' ? 'what they asked for' : topic.v === 'load' ? 'their workload' : topic.v === 'pay' ? 'their pay' : 'what the job asks of them') + '.', { ic: 'one', pid: p.id }); } }
    else r = oneTopic0.apply(this, arguments);
    /* the tick box: a promise about the very thing that was talked about */
    if (topic.pr && E.PROMISE13[topic.pr.what] && working(p)) E.promise13(S, p.id, topic.pr.what, S.week + (+topic.pr.due || 3), { ref: topic.pr.ref });
    return r;
  };

  /* ---------- the weekly pass, called from the theory tick before the week closes ---------- */
  E.people13Week = function (S, wk) {
    var Tt = T(S), hint = W.T3.hint, t4 = W.T4;
    /* what this week's blocks gave */
    (S.cal || []).forEach(function (b) {
      if (!b || b.t === 'cont') return; var p = b.pid ? S.people[b.pid] : null;
      if (b.t === 'one' && p) { E.reward13(S, p, 'aff', .35); maybeHint(S, p, hint.one); }
      else if (b.t === 'coffee') (b.pids || []).forEach(function (id) { var x = S.people[id]; if (x) { E.reward13(S, x, 'aff', .35); maybeHint(S, x, hint.coffee); } });
      else if (b.t === 'coach' && p) { settle(S, p, 'train', true); p.coachW13 = wk; E.reward13(S, p, 'ach', .3); E.motivate13(S, p, t4.learn); maybeHint(S, p, hint.coach); ev(S, { k: 'coach', pid: p.id, below: p.target !== 'steady' && E.skillFit13(S, p) < .9 ? 1 : 0 }); }
      else if (b.t === 'recog' && p) recognised(S, p);
      else if (b.t === 'promo' && p) settle(S, p, 'promo', true);
      else if (b.t === 'walk') staff(S).forEach(function (x) { if (working(x) && (b.dept === 'all' || deptOf(S, x) === b.dept)) { E.reward13(S, x, 'aff', .15); maybeHint(S, x, hint.walk); } });
      else if (b.t === 'townhall') staff(S).forEach(function (x) { E.reward13(S, x, 'aff', .1); });
    });
    /* heads mention what they see in their own people */
    staff(S).forEach(function (m) { var q = E.posOf(S, m); if (!q || !q.isMgr || !working(m) || rnd(S) >= hint.meet * clamp(E.mgrEff(S, m) + .4, .4, 1.2)) return;
      var team = staff(S).filter(function (x) { return working(x) && !x.motiveSeen && E.mgrOf(S, x) && E.mgrOf(S, x).id === m.id; }); if (team.length) E.hint13(S, team[Math.floor(rnd(S) * team.length)], m); });
    /* promises that fall due */
    staff(S).forEach(function (p) { (p.promises || []).forEach(function (pr) {
      if (pr.state !== 'open') return; var due = pr.dueWeek <= wk, okNow = null;
      if (pr.what === 'fix') { var fe = E.entry ? E.entry(S, pr.ref) : null; if (fe && fe.fixed) okNow = true; }
      else if (pr.what === 'vacancy') { if (vacIn(S, p) < pr.n0) okNow = true; }
      else if (pr.what === 'load' && due) okNow = working(p) ? E.loadOf(S, p) <= 1.02 : true;
      else if (pr.what === 'teamload' && due) okNow = overIn(S, p) < pr.n0;
      if (okNow) settle(S, p, pr.what, true, null, pr.ref == null ? null : pr.ref); else if (due) settle(S, p, pr.what, false, null, pr.ref == null ? null : pr.ref);
    }); });
    /* requests of mine that nobody answered */
    (S.backlog || []).slice().forEach(function (x) {
      if (x.due13 == null || x.due13 > wk) return; var p = S.people[x.pid];
      if (x.kind === 'complain13') {
        if (p && working(p)) {
          if (x.tries) { bump(p, 'morale', -2); log(S, 'info', p.name + ' has stopped raising it, but what they complained about is still there.', { ic: 'complain13', pid: p.id }); ev(S, { k: 'lapsed', pid: p.id, c: x.c }); }
          else { bump(p, 'morale', -5); p.flight = (p.flight || 0) + .01; E.meter13(S, p, 'jInter', -3); log(S, 'bad', p.name + '\'s complaint was never answered.', { ic: 'complain13', pid: p.id }); ev(S, { k: 'unanswered', pid: p.id, c: x.c }); }
        }
        drop(S, x);
      }
      else if (x.kind === 'dayoff13') { if (p && working(p)) { bump(p, 'morale', -3); E.meter13(S, p, 'jInter', -2); log(S, 'bad', p.name + ' asked for a day off and never got an answer.', { ic: 'leave', pid: p.id }); ev(S, { k: 'dayoffLost', pid: p.id }); } drop(S, x); }
      else if (x.kind === 'news13') { var n = E.newsOf13(S, x.news); if (n && n.state === 'open') { tell(S, n, 'grapevine'); log(S, 'bad', 'Nobody told the team. They heard it in the corridor: ' + n.x, { ic: 'mega' }); } drop(S, x); }
    });
    Tt.news.forEach(function (n) { if ((n.state === 'explain' || n.state === 'short') && wk - n.choiceW >= 2) { tell(S, n, 'grapevine'); log(S, 'bad', 'The meeting never happened. The team heard it in the corridor: ' + n.x, { ic: 'mega' }); } });
    Tt.polQ.forEach(function (q) { if (!q.done && wk - q.w >= 2) { q.done = -1; log(S, 'info', 'You never asked the team about ' + q.label + ': the change was not made.', { ic: 'ask13' }); } });
    /* news the team has to hear: people leaving, a client lost */
    staff(S).forEach(function (p) { if (p.status === 'notice' && !p.told13) { p.told13 = wk; E.news13(S, 1, p.name + ' (' + E.titleOf(S, p) + ') is leaving in week ' + (p.leaveAt || wk + 4) + '.', 'leave:' + p.id, !p.letgo13); } });
    var nc = E.activeClients ? E.activeClients(S).length : null;
    if (nc != null) { if (Tt.clients != null && nc < Tt.clients) E.news13(S, 1, 'A client has left: ' + (Tt.clients - nc === 1 ? 'one account fewer.' : (Tt.clients - nc) + ' accounts fewer.'), 'client:' + wk); Tt.clients = nc; }
    if ((S.feed || []).some(function (f) { return f.w === wk && /Penalty notice/.test(f.x || ''); })) E.news13(S, 1, 'The company has been fined.', 'fine:' + wk);
    (S.orders13 || []).forEach(function (o) { if (!o.told && (o.k === 'office' || o.k === 'branch')) { o.told = 1; E.news13(S, 0, o.k === 'office' ? 'The office moves in week ' + o.ready + '.' : 'A branch opens in week ' + o.ready + '.', 'order:' + o.k + o.w); } });
    /* complaints and days off: who speaks up this week */
    var open = (S.backlog || []).filter(function (x) { return x.kind === 'complain13'; }).length;
    staff(S).forEach(function (p) {
      if (!working(p) || p.status !== 'active' || open >= 2 || (p.lastComp13 != null && wk - p.lastComp13 < 4)) return;
      var best = null; for (var k in p.hyg) if (!best || p.hyg[k] > p.hyg[best]) best = k;
      if (best && rnd(S) < propensity(p) * p.hyg[best] / 100 * t4.complaint) { if (complain(S, p, best)) { p.lastComp13 = wk; open++; } }
      else if (p.motivator < t4.growLow && rnd(S) < t4.growChance) { if (complain(S, p, 'grow')) { p.lastComp13 = wk; open++; } }
    });
    if (!(S.backlog || []).some(function (x) { return x.kind === 'dayoff13'; })) {
      var tired = staff(S).filter(function (p) { return working(p) && p.status === 'active' && (p.stress > 55 || E.loadOf(S, p) > 1.05) && p.off13 !== wk + 1 && !(p.promises || []).some(function (x) { return x.state === 'open' && x.what === 'dayoff'; }); });
      if (tired.length && rnd(S) < .12 + .03 * Math.min(4, tired.length)) { var who = tired[Math.floor(rnd(S) * tired.length)]; E.pushBacklog(S, { kind: 'dayoff13', pid: who.id, due: 999, due13: wk + 1 }); ev(S, { k: 'dayoffAsk', pid: who.id }); log(S, 'people', who.name + ' asks for a day off next week.', { ic: 'leave', pid: who.id }); }
    }
    /* the 12-week floor: one comfort complaint, one growth complaint, one comparison between peers, one piece of bad news */
    if (wk <= 12) {
      var E13 = Tt.ev, seen = function (f) { return E13.some(f); }, act = staff(S).filter(function (p) { return working(p) && p.status === 'active'; });
      if (wk >= 4 && act.length && !seen(function (e) { return e.k === 'complaint' && !e.growth; })) { var a1 = act.slice().sort(function (a, b) { return Math.max.apply(null, Object.keys(b.hyg).map(function (k) { return b.hyg[k]; })) - Math.max.apply(null, Object.keys(a.hyg).map(function (k) { return a.hyg[k]; })); })[0], bk = null; for (var k1 in a1.hyg) if (!bk || a1.hyg[k1] > a1.hyg[bk]) bk = k1; complain(S, a1, bk || 'space'); }
      if (wk >= 6 && act.length && !seen(function (e) { return e.k === 'complaint' && e.growth; })) { var a2 = act.filter(function (p) { return !(S.backlog || []).some(function (x) { return x.kind === 'complain13' && x.pid === p.id; }); }).sort(function (a, b) { return a.motivator - b.motivator; })[0]; if (a2) complain(S, a2, 'grow'); }
      if (wk >= 5 && !Tt.cmp && !seen(function (e) { return e.k === 'share' && e.peers > 0; })) {
        var cand = act.filter(function (p) { return E.peersOf13(S, p).length && E.mgrOf(S, p) && !E.isMe(S, E.mgrOf(S, p)) && working(E.mgrOf(S, p)); })[0];
        if (cand && !(S.backlog || []).some(function (x) { return x.kind === 'support' && x.pid2 === cand.id; })) { var m = E.mgrOf(S, cand), it = { kind: 'support', pid: m.id, pid2: cand.id, what: 'raise', due: wk + 3, cmp13: 1 }; E.pushBacklog(S, it); Tt.cmp = wk; log(S, 'people', E.backlogTitle(S, it) + '.'); }
        else if (!cand && wk >= 7) Tt.cmp = wk;      /* a company where nobody has a peer at their level: there is nothing to compare */
      }
      if (wk >= 9 && !seen(function (e) { return e.k === 'news' && e.bad; }) && !Tt.news.some(function (n) { return n.bad; })) E.news13(S, 1, 'This quarter\'s bonus pool will be smaller than people expect.', 'floor');
    }
  };

  /* ---------- titles for the new requests, the floor counts, and the wrappers that journal the new decisions ---------- */
  var title0 = E.backlogTitle;
  E.backlogTitle = function (S, x) {
    if (x && x.kind === 'complain13') return E.complaintText13(S, x).replace(/\.$/, '');
    if (x && x.kind === 'dayoff13') return (S.people[x.pid] ? S.people[x.pid].name : 'Someone') + ' asks for a day off next week';
    if (x && x.kind === 'news13') { var n = E.newsOf13(S, x.news); return (n && n.bad ? 'Bad news to tell the team' : 'News to tell the team') + (n ? ': ' + n.x.replace(/\.$/, '') : ''); }
    return title0.apply(this, arguments);
  };
  E.FLOOR9.bad13 = 1; E.FLOOR9.cmp13 = 1; E.FLOOR9.cmf13 = 1; E.FLOOR9.grw13 = 1;
  var floor0 = E.floorCount9;
  E.floorCount9 = function (S, upto) {
    var c = floor0.apply(this, arguments), u = upto || 12, e = (S.th13 ? S.th13.ev : []).filter(function (x) { return x.w <= u; }), news = (S.th13 ? S.th13.news : []).filter(function (n) { return n.w <= u && n.bad; });
    c.bad13 = news.length; c.cmf13 = e.filter(function (x) { return x.k === 'complaint' && !x.growth; }).length; c.grw13 = e.filter(function (x) { return x.k === 'complaint' && x.growth; }).length;
    c.cmp13 = e.filter(function (x) { return x.k === 'share' && x.peers > 0; }).length + ((S.th13 && S.th13.cmp && S.th13.cmp <= u) ? 1 : 0);
    return c;
  };
  ['setTarget13', 'promise13', 'consult13', 'deliver13', 'answer13', 'dayoffAns13', 'giveDayOff13', 'promiseNo13', 'promiseDone13'].forEach(function (n) { E.wrap9(n); });
})(typeof window !== 'undefined' ? window : globalThis);
