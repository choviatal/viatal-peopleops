/* People Ops v0.4 - simulation engine, part 5: the things you settle between the big moves.
   Putting problems right, the monthly payroll review, recruitment by opening, 1:1 series and their topics,
   who picks up the work of an empty seat, handing tasks to people, the extra-work report, and how people
   feel about each other. No DOM in here. */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = root.PO || require('./engine-core.js');
  var clamp = E.clamp, rnd = E.rnd, ri = E.ri, pick = E.pick, tie = E.tie, log = E.log, has = E.has, sk = E.sk, working = E.working, people = E.people, money = E.money;
  var posOf = E.posOf, holder = E.holder, mgrOf = E.mgrOf;
  function ceo(S) { return E.me(S); }
  function copy(o) { return o ? JSON.parse(JSON.stringify(o)) : null; }
  function bump(p, k, v) { p[k] = clamp(p[k] + v, 0, 100); }
  function pl(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  E.entry = function (S, n) { for (var i = S.feed.length - 1; i >= 0; i--) if (S.feed[i].n === n) return S.feed[i]; return null; };
  E.short = function (x) { x = String(x).replace(/\.$/, ''); return x.length > 48 ? x.slice(0, 46).replace(/\s+\S*$/, '') + '…' : x; };

  /* ---------- putting a problem right: hand it to someone, or spend one of your own blocks ---------- */
  E.fixPending = function (S, n) {
    var f = (S.fixes || []).filter(function (x) { return x.n === n; })[0]; if (f) return { owner: f.owner };
    for (var i = 0; i < 20; i++) if (S.cal[i] && S.cal[i].t === 'fix' && S.cal[i].n === n) return { owner: E.meId(S), at: i };
    return null;
  };
  E.fixable = function (S, e, loose) {
    if (!e || e.t !== 'bad' || e.nofix || e.fixed || (e.tried || 0) >= 2 || S.week - e.w > 3) return false;
    return loose || !E.fixPending(S, e.n);
  };
  /* who is good at it depends on the kind of problem: people, the work of a team, or money */
  var FIX_SKILLS = { people: ['erl', 'int', 'cfm', 'led', 'coa'], work: ['pln', 'prb', 'pjm', 'led'], money: ['fin', 'acc', 'neg', 'cus'] };
  E.fixKind = function (e) { return e.amt || e.kind === 'penalty' || e.kind === 'lostwork' ? 'money' : e.kind === 'tasks' || (e.dept && !e.pid) ? 'work' : 'people'; };
  E.fixOdds = function (S, p, e) {
    var me = E.isMe(S, p), rel = 0, q = posOf(S, p);
    FIX_SKILLS[E.fixKind(e || {})].forEach(function (s) { rel = Math.max(rel, sk(p, s)); });
    var x = .24 + .11 * rel + .03 * sk(p, 'prb') + (me ? .08 : 0) + E.tierBonus(S, 'prb', .05, .08);
    if (!me && e) { if (e.dept && e.dept === p.dept) x += .08; var t1 = S.people[e.pid]; if (t1 && t1.id !== p.id && mgrOf(S, t1).id === p.id) x += .08; if (q && q.isMgr) x += .03; }
    if (p.stress > 75) x *= .85;
    if (!me && p.wk && p.wk.load > 1.15) x -= .08;
    return clamp(x, .15, .93);
  };
  function fixApply(S, e, who, ok) {
    var nm = E.isMe(S, who) ? 'You' : who.name, sh = E.short(e.x), bits = [], back;
    if (!ok) { e.tried = (e.tried || 0) + 1; log(S, 'info', nm + ' tried and could not put it right: ' + sh + '.', { ic: 'check', pid: E.isMe(S, who) ? null : who.id }); return false; }
    e.fixed = S.week;
    [e.pid, e.pid2].forEach(function (id) { var p = S.people[id]; if (!working(p) || p.id === who.id) return; bump(p, 'morale', 4); bump(p, 'trustCeo', 3); bump(p, 'stress', -4); });
    if (e.pid && e.pid2 && working(S.people[e.pid]) && working(S.people[e.pid2])) E.addTie(S, e.pid, e.pid2, 8);
    if (e.dept && S.depts[e.dept]) { S.depts[e.dept].align = clamp(S.depts[e.dept].align + 3, 0, 100); S.depts[e.dept].boost = S.week + 1; }
    if (e.amt) {
      back = Math.round(e.amt * .4 / 1000) * 1000;
      if (e.kind === 'lostwork') { S.backlogTHB += back; bits.push(money(back) + ' of work won back'); } else { S.cash += back; bits.push(money(back) + ' recovered'); }
    }
    if (e.kind === 'penalty' || /complaint|compliance/i.test(e.x)) S.meters.compliance = clamp(S.meters.compliance - 3, 0, 100);
    if (/client/i.test(e.x)) S.meters.sat = clamp(S.meters.sat + 3, 0, 100);
    if (!E.isMe(S, who)) bump(who, 'trustCeo', 2);
    log(S, 'good', nm + ' put it right: ' + sh + (bits.length ? ' (' + bits.join(', ') + ')' : '') + '.', { ic: 'check', pid: E.isMe(S, who) ? null : who.id });
    return true;
  }
  E.fixAssign = function (S, n, pid) {
    var e = E.entry(S, n), p = S.people[pid];
    if (!E.fixable(S, e)) return { err: 'That one is closed or already in hand' };
    if (!working(p) || E.isMe(S, pid)) return { err: 'Not available' };
    S.fixes.push({ n: n, owner: pid, w: S.week }); E.refreshLoads(S);
    log(S, 'people', p.name + ' takes on putting right: ' + E.short(e.x) + '.', { ic: 'check', pid: pid });
    return { ok: true };
  };
  E.fixCancel = function (S, n) { S.fixes = S.fixes.filter(function (x) { return x.n !== n; }); E.refreshLoads(S); };
  E.fixBlock = function (S, n) {
    var e = E.entry(S, n), c = ceo(S);
    if (!e || e.fixed) { log(S, 'info', 'A block went unused: that problem was already closed.'); return; }
    fixApply(S, e, c, rnd(S) < E.fixOdds(S, c, e));
  };
  function fixWeek(S) {
    (S.fixes || []).forEach(function (f) {
      var e = E.entry(S, f.n), p = S.people[f.owner]; if (!e || e.fixed) return;
      if (!working(p)) { log(S, 'info', 'Nobody got to: ' + E.short(e.x) + '.', { ic: 'check' }); return; }
      fixApply(S, e, p, rnd(S) < E.fixOdds(S, p, e));
    });
    S.fixes = [];
  }

  /* ---------- payroll: every four weeks it comes to you for review ---------- */
  function finHead(S) { var hp = E.headPos(S, 'fin'), h = hp ? holder(S, hp.id) : null; return working(h) ? h : null; }
  function recruiter(S) {
    var ta = people(S).filter(function (p) { var q = posOf(S, p); return q && q.tpl === 'ta_specialist' && working(p); })[0]; if (ta) return ta;
    var hp = E.headPos(S, 'hr'), h = hp ? holder(S, hp.id) : null; return working(h) ? h : null;
  }
  /* how likely Finance is to spot a gap before the run reaches you */
  E.payCatch = function (S) {
    var h = finHead(S); if (!h) return .2;
    return clamp(.3 + .12 * sk(h, 'acc') + (has(h, 'meticulous') ? .15 : 0) + (has(h, 'stickler') ? .08 : 0) + (S.upgrades.hris ? .2 : 0) - (h.wk && h.wk.load > 1.15 ? .12 : 0), .15, .97);
  };
  function payMake(S, month, due) {
    var ppl = people(S), iss = [], c = E.payCatch(S), k;
    function add(kind, p, text, amt) { if (iss.length < 3) iss.push({ k: kind, pid: p.id, who: p.name, text: text, amt: amt || 0, flagged: rnd(S) < c }); }
    ppl.forEach(function (p) { if (p.lastRaise != null && S.week - p.lastRaise < 4 && rnd(S) < .5) add('raise', p, 'Raise for ' + p.name + ' is not entered'); });
    ppl.forEach(function (p) { if (p.hiredHere && p.tenure <= 4 && rnd(S) < .5) add('joiner', p, p.name + ' is new and not on the list'); });
    for (k in S.people) { var g = S.people[k]; if (g.status === 'gone' && g.leftWeek != null && S.week - g.leftWeek < 4 && rnd(S) < .5) add('leaver', g, g.name + ' has left and is still on the list', g.salary); }
    if (ppl.length && rnd(S) < .2) { var b = pick(S, ppl); add('bank', b, 'Bank details missing for ' + b.name); }
    var over = ppl.filter(function (p) { return p.wk && p.wk.load > 1.1; });
    if (over.length && rnd(S) < .3) { var o = pick(S, over); add('ot', o, 'Overtime sheet missing for ' + o.name); }
    if (ppl.length && rnd(S) < .15) { var d = pick(S, ppl); add('dup', d, 'Allowance entered twice for ' + d.name, 3000 + ri(S, 0, 5) * 1000); }
    S.payrun = { month: month, due: due, issues: iss, total: E.payroll(S), head: ppl.length, prev: S.payPrev || null, approved: false, checked: false, sure: c };
    E.pushBacklog(S, { kind: 'payroll', month: month, due: due });
    log(S, 'money', 'Payroll for month ' + month + ' is ready for your review.', { ic: 'stamp' });
  }
  /* one of your blocks, booked: you go through it line by line and find what Finance missed */
  E.payCheck = function (S) {
    var pr = S.payrun; if (!pr || pr.checked) return 0;
    var found = pr.issues.filter(function (i) { return !i.flagged; });
    found.forEach(function (i) { i.flagged = true; i.byYou = true; }); pr.checked = true;
    log(S, 'insight', found.length ? 'You went through the pay run line by line and found ' + pl(found.length, 'more gap') + '.' : 'You went through the pay run line by line. It is clean.', { ic: 'stamp' });
    return found.length;
  };
  E.payApprove = function (S) {
    var pr = S.payrun; if (!pr || pr.approved) return { err: 'Nothing to approve' };
    pr.approved = true; S.backlog = S.backlog.filter(function (x) { return x.kind !== 'payroll'; });
    var fl = pr.issues.filter(function (i) { return i.flagged; }).length; E.refreshLoads(S);
    log(S, 'money', 'You approved payroll for month ' + pr.month + (fl ? ': Finance fixes ' + pl(fl, 'gap') + ' first.' : '.'), { ic: 'stamp' });
    return { ok: true, fixed: fl };
  };
  E.payLate = function (S) {
    people(S).forEach(function (p) { bump(p, 'morale', -3); bump(p, 'trustCeo', -3); });
    S.meters.compliance = clamp(S.meters.compliance + 3, 0, 100); S.payrun = null;
    log(S, 'bad', 'Payroll was not approved in time: everyone was paid late.', { ic: 'stamp' });
  };
  /* what Finance missed and you did not check goes out wrong */
  function payOut(S) {
    var pr = S.payrun;
    pr.issues.forEach(function (i) {
      if (i.flagged) return;
      var p = S.people[i.pid], m = { ic: 'stamp', pid: i.pid };
      if (i.k === 'leaver') { S.cash -= i.amt; m.amt = i.amt; log(S, 'bad', i.who + ' was paid after leaving: ' + money(i.amt) + ' gone.', m); return; }
      if (i.k === 'dup') { S.cash -= i.amt; m.amt = i.amt; log(S, 'bad', 'An allowance was paid twice to ' + i.who + ': ' + money(i.amt) + '.', m); return; }
      if (!working(p)) return;
      if (i.k === 'raise') { bump(p, 'morale', -6); bump(p, 'trustCeo', -6); log(S, 'bad', 'Payroll went out without the raise for ' + i.who + '.', m); }
      else if (i.k === 'joiner') { bump(p, 'morale', -8); bump(p, 'trustCeo', -6); log(S, 'bad', i.who + ' was not paid: they were missing from the pay run.', m); }
      else if (i.k === 'bank') { bump(p, 'morale', -5); bump(p, 'trustCeo', -4); log(S, 'bad', i.who + ' was paid late: bank details were missing.', m); }
      else if (i.k === 'ot') { bump(p, 'morale', -4); S.meters.compliance = clamp(S.meters.compliance + 2, 0, 100); log(S, 'bad', 'Overtime for ' + i.who + ' was not paid.', m); }
    });
    S.payPrev = pr.total; S.payrun = null;
  }

  /* ---------- recruitment: seats of the same kind in the same place are one opening ---------- */
  E.openKey = function (S, q) { return q.tpl + '@' + E.locOfUnit(S, q.dept); };
  E.openings = function (S) {
    var map = {}, out = [];
    S.order.forEach(function (id) {
      var q = S.pos[id]; if (id === 'ceo' || q.holder) return;
      var k = E.openKey(S, q);
      if (!map[k]) { map[k] = { key: k, tpl: q.tpl, title: q.title, th: q.th, dept: q.dept, loc: E.locOfUnit(S, q.dept), seats: [], cands: [] }; out.push(map[k]); }
      map[k].seats.push(id);
    });
    S.cands.forEach(function (c) { var q = S.pos[c.forPos]; if (q && !q.holder && map[E.openKey(S, q)]) map[E.openKey(S, q)].cands.push(c); });
    out.forEach(function (g) { g.more = !!(S.sourcing && S.sourcing[g.key] > S.week); });
    return out;
  };
  E.candSeats = function (S, c) {
    var q0 = S.pos[c.forPos]; if (!q0) return [];
    var k = E.openKey(S, q0);
    return S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder && E.openKey(S, S.pos[id]) === k; })
      .sort(function (a, b) { return a === c.forPos ? -1 : b === c.forPos ? 1 : S.pos[a].openSince - S.pos[b].openSince; });
  };
  /* a seat was filled or closed: its candidates stay in the pool if a twin seat is still open */
  E.repool = function (S, posId) {
    var q = S.pos[posId]; if (!q) return;
    var k = E.openKey(S, q), rest = S.order.filter(function (id) { return id !== posId && id !== 'ceo' && !S.pos[id].holder && E.openKey(S, S.pos[id]) === k; });
    if (rest.length) S.cands.forEach(function (c) { if (c.forPos === posId) c.forPos = rest[0]; });
    else S.cands = S.cands.filter(function (c) { return c.forPos !== posId; });
  };
  E.rejectCand = function (S, cid) {
    var c = S.cands.filter(function (x) { return x.id === cid; })[0]; if (!c) return { err: 'Candidate gone' };
    var q = S.pos[c.forPos];
    S.cands = S.cands.filter(function (x) { return x.id !== cid; });
    for (var i = E.minIndex(S); i < 20; i++) if (S.cal[i] && S.cal[i].t === 'interview' && S.cal[i].cid === cid) S.cal[i] = null;
    log(S, 'info', 'You turn down ' + c.person.name + (q ? ' for ' + q.title : '') + '.', { ic: 'ban' });
    /* v0.5: three turn-downs a week per opening are free; each one past that wears HR down */
    var rk = q ? E.openKey(S, q) : '-'; S.wk.rej = S.wk.rej || {}; S.wk.rej[rk] = (S.wk.rej[rk] || 0) + 1;
    if (S.wk.rej[rk] > 3) {
      E.deptMembers(S, 'hr').forEach(function (h) { if (working(h)) h.stress = clamp(h.stress + 2.5, 0, 100); });
      if (S.wk.rej[rk] === 4) log(S, 'bad', 'HR is worn down by the turn-downs' + (q ? ' for ' + q.title : '') + ': each one past three a week adds to their stress.', { ic: 'ban', nofix: 1 });
      return { ok: true, over: true };
    }
    return { ok: true };
  };
  E.requestMore = function (S, key) {
    var g = E.openings(S).filter(function (x) { return x.key === key; })[0]; if (!g) return { err: 'That opening is closed' };
    S.sourcing = S.sourcing || {};
    if (S.sourcing[key] > S.week) return { err: 'Already asked: they arrive next week' };
    S.sourcing[key] = S.week + 1; E.refreshLoads(S);
    var r = recruiter(S);
    log(S, 'people', 'You ask for more candidates for ' + g.title + '. They arrive next week' + (r ? ', and it costs ' + r.name + ' about three hours.' : '. Nobody in HR is free to look, so expect fewer.'), { ic: 'userplus' });
    return { ok: true };
  };
  function sourcingArrives(S) {
    var so = S.sourcing || {}, k;
    for (k in so) {
      if (so[k] !== S.week + 1) { if (so[k] <= S.week) delete so[k]; continue; }
      var g = E.openings(S).filter(function (x) { return x.key === k; })[0]; if (!g) continue;
      var n = recruiter(S) ? 2 + (E.taInSeat(S) ? 1 : 0) : 1;
      E.genCandidates(S, g.seats[0], n);
      log(S, 'people', pl(n, 'new candidate') + ' for ' + g.title + '.', { ic: 'userplus' });
    }
  }

  /* ---------- 1:1 series and what a 1:1 is about ---------- */
  E.seriesFor = function (S, pid) { return (S.series || []).filter(function (x) { return x.pid === pid; })[0] || null; };
  E.addSeries = function (S, pid, every, slot, topic) {
    S.series = (S.series || []).filter(function (x) { return x.pid !== pid; });
    var s = { id: 's' + (++S.seq), pid: pid, every: every === 2 ? 2 : 1, slot: slot == null ? 0 : slot, topic: topic ? copy(topic) : null, from: S.week };
    S.series.push(s); return s;
  };
  E.stopSeries = function (S, id) {
    S.series = (S.series || []).filter(function (x) { return x.id !== id; });
    S.cal.forEach(function (b) { if (b && b.series === id) delete b.series; });
  };
  E.teamOf = function (S, p) {
    var q = posOf(S, p), ids = {};
    if (!q) return ids;
    (q.isMgr ? E.subtree(S, q.id) : E.reportsOf(S, q.mgr)).forEach(function (id) { var h = holder(S, id); if (h && h.id !== p.id && !E.isMe(S, h)) ids[h.id] = 1; });
    return ids;
  };
  /* what you could put on the table: a dashboard figure, a recent line about them or their team, a recent event */
  E.topicsFor = function (S, p) {
    var out = { dash: D.TOPICS.map(function (f) { return { k: 'dash', v: f.id, label: f.en }; }), own: [], team: [], events: [] }, team = E.teamOf(S, p);
    for (var i = S.feed.length - 1; i >= 0 && S.week - S.feed[i].w <= 3; i--) {
      var e = S.feed[i]; if (e.t === 'insight' || e.t === 'money' || e.t === 'info' || e.talked || e.fixed) continue;
      var mine = e.pid === p.id || e.pid2 === p.id, theirs = !mine && (team[e.pid] || team[e.pid2]);
      if (mine && out.own.length < 4) out.own.push({ k: 'log', v: e.n, label: E.short(e.x), tone: e.t });
      else if (theirs && out.team.length < 4) out.team.push({ k: 'log', v: e.n, label: E.short(e.x), tone: e.t, team: true });
    }
    (S.evlog || []).slice().reverse().forEach(function (x) {
      if (S.week - x.w <= 3 && out.events.length < 3) out.events.push({ k: 'event', v: x.ev + ':' + x.w, label: x.title + ' (' + ({ win: 'won', part: 'partly', lose: 'lost', skip: 'missed' }[x.out] || '') + ')' });
    });
    return out;
  };
  E.oneTopic = function (S, p, topic) {
    if (!topic || !working(p)) return;
    var m = { ic: 'one', pid: p.id }, e, sh;
    if (topic.k === 'dash') {
      if (has(p, 'krengjai') && (E.jInterOf13 ? E.jInterOf13(p) : p.trustCeo) < 55) { log(S, 'insight', 'On ' + String(D.FOCUS_NAME[topic.v]).toLowerCase() + ', ' + p.name + ' says everything is fine. You are not sure it is.', m); return; }
      var x = E.insightOn(S, topic.v, { p: p }); if (!x) return;
      S.insights.push({ w: S.week, key: topic.v, x: x, via: 'your 1:1 with ' + p.name }); if (S.insights.length > 60) S.insights.shift();
      log(S, 'insight', D.FOCUS_NAME[topic.v] + ', from ' + p.name + ': ' + x, m); return;
    }
    if (topic.k === 'log') {
      e = E.entry(S, topic.v); if (!e || e.talked) return; e.talked = S.week; sh = E.short(e.x);
      if (e.pid === p.id || e.pid2 === p.id) {
        if (e.t === 'bad') { bump(p, 'stress', -3); bump(p, 'trustCeo', 2); p.talked = S.week + 1; log(S, 'people', 'You and ' + p.name + ' talk through: ' + sh + '. They leave lighter.', m); }
        else { bump(p, 'morale', 2); p.glow += 1.5; log(S, 'people', 'You bring up: ' + sh + '. ' + p.name + ' is glad you noticed.', m); }
        return;
      }
      /* something in their team: whether it lands depends on how good a manager they are */
      var q = posOf(S, p), eff = q && q.isMgr ? E.mgrEff(S, p) : .3;
      if (e.t !== 'bad') { bump(p, 'morale', 1); log(S, 'people', 'You and ' + p.name + ' talk about: ' + sh + '.', m); return; }
      if (rnd(S) < .3 + eff * .65) {
        [e.pid, e.pid2].forEach(function (id) { var o = S.people[id]; if (!working(o) || id === p.id) return; bump(o, 'stress', -2); bump(o, 'morale', 2); if (has(o, 'gossip')) o.warned = S.week + 4; });
        if (e.pid && e.pid2 && working(S.people[e.pid]) && working(S.people[e.pid2])) E.addTie(S, e.pid, e.pid2, 5);
        bump(p, 'trustCeo', 2);
        log(S, 'people', p.name + ' takes it up in the team: ' + sh + '.', m);
      } else log(S, 'info', p.name + ' hears you out on: ' + sh + '. Nothing changes yet.', m);
      return;
    }
    if (topic.k === 'event') {
      var id = String(topic.v).split(':')[0], ev = (S.evlog || []).filter(function (z) { return z.ev === id; }).pop(); if (!ev) return;
      E.addXpTo(S, p, ev.skill, 8 * p.potential); p.k = clamp(p.k + .05, 0, 1);
      log(S, 'people', 'You debrief ' + ev.title + ' with ' + p.name + '. They learn from it.', m);
    }
  };
  /* each week, a due series books itself: its own slot if free, else the nearest one */
  E.planMore = function (S) {
    (S.series || []).slice().forEach(function (s) {
      var p = S.people[s.pid]; if (!p || p.status === 'gone') { S.series = S.series.filter(function (x) { return x !== s; }); return; }
      if (s.topic && s.topic.k !== 'dash' && s.topic.k !== 'grow') { var e = s.topic.k === 'log' ? E.entry(S, s.topic.v) : null; if (!e || e.talked || S.week - e.w > 3) s.topic = null; }
      if ((S.week - s.from) % s.every !== 0) return;
      var at = -1; S.cal.forEach(function (b, i) { if (at < 0 && b && b.t === 'one' && b.pid === s.pid) at = i; });
      if (at >= 0) { S.cal[at].series = s.id; if (s.topic && !S.cal[at].topic) S.cal[at].topic = copy(s.topic); return; }
      if (!working(p)) { log(S, 'info', 'No 1:1 with ' + p.name + ' this week: they are off.', { ic: 'one', pid: p.id }); return; }
      var b = { t: 'one', pid: s.pid, series: s.id }; if (s.topic) b.topic = copy(s.topic);
      var map = E.slotMap(S, b), i = -1, k, j;
      for (k = 0; k < 20 && i < 0; k++) { j = (s.slot + k) % 20; if (map[j] === 'free') i = j; }
      for (k = 0; k < 20 && i < 0; k++) { j = (s.slot + k) % 20; if (map[j] === 'busy') i = j; }
      if (i < 0) log(S, 'info', 'No room this week for your 1:1 with ' + p.name + '.', { ic: 'one', pid: p.id }); else S.cal[i] = b;
    });
  };

  /* ---------- an empty seat: who picks up its work ---------- */
  E.takeover = function (S, posId, why, base) {
    var q = S.pos[posId]; if (!q || q.holder || !q.tasks.length) return null;
    var pool = {}, by = {}, taken = 0;
    function addP(p, w) { if (p && !E.isMe(S, p) && working(p) && p.status === 'active') pool[p.id] = Math.max(pool[p.id] || 0, w); }
    E.reportsOf(S, q.mgr).forEach(function (id) { if (id !== posId) addP(holder(S, id), 0); });
    addP(holder(S, q.mgr), .15);
    E.reportsOf(S, posId).forEach(function (id) { addP(holder(S, id), .05); });
    q.tasks.forEach(function (t) {
      if (t.cover) return;
      var local = {}, k, c = E.contactOf(S, q, t), best = null;
      for (k in pool) local[k] = pool[k];
      if (c && !E.isMe(S, c) && working(c) && c.status === 'active') local[c.id] = Math.max(local[c.id] || 0, .05);
      for (k in local) {
        var p = S.people[k], L = E.loadOf(S, p), fit = sk(p, t.skill) - t.req;
        var will = base + local[k] + (has(p, 'carrier') ? .3 : 0) + (has(p, 'dedicated') ? .2 : 0) + (has(p, 'krengjai') ? .3 : 0) + (has(p, 'gogetter') ? .15 : 0)
          - (has(p, 'slacker') ? .3 : 0) - (has(p, 'private') ? .12 : 0) - (has(p, 'easygoing') ? .08 : 0) - (has(p, 'ego') && q.lvl < p.lvl ? .25 : 0)
          - (L > 1.05 && !has(p, 'krengjai') ? (L - 1.05) * 1.5 + .15 : 0) + clamp(fit * .06, -.15, .1) - (by[k] || 0) * .2;
        var score = will + rnd(S) * .25;
        if (!best || score > best.score) best = { p: p, will: will, score: score };
      }
      if (best && rnd(S) < clamp(best.will, .03, .95)) { t.cover = best.p.id; by[best.p.id] = (by[best.p.id] || 0) + 1; taken++; }
    });
    E.refreshLoads(S);
    var names = Object.keys(by).map(function (id) { return S.people[id].name + ' takes ' + pl(by[id], 'task'); }), left = q.tasks.filter(function (t) { return !t.cover; }).length;
    log(S, 'people', (why ? 'After ' + why + ': ' : q.title + ' is open: ') + (taken ? names.join(', ') + '. ' : 'nobody picks up the work. ') + (left ? left + ' of ' + pl(q.tasks.length, 'task') + ' have no owner.' : 'Every task is covered.'), { ic: 'swap' });
    return { taken: taken, of: q.tasks.length, by: by };
  };

  /* ---------- handing tasks to people: one or several tasks, one or several people ---------- */
  E.fitFor = function (S, taskId, p) {
    var f = E.findTask(S, taskId); if (!f) return null;
    return { lvl: sk(p, f.task.skill), req: f.task.req + (f.task.skill === 'dig' ? S.digitalBar : 0), skill: f.task.skill };
  };
  E.assignTasks = function (S, taskIds, pids) {
    pids = (pids || []).filter(function (id) { return !E.isMe(S, id) && working(S.people[id]); });
    if (!pids.length) return { err: 'Pick at least one person' };
    var seen = {}, n = 0, first = null, notes = [];
    (taskIds || []).forEach(function (tid) {
      var f = E.findTask(S, tid); if (!f) return;
      var t = f.task, q = f.pos, list = pids.slice(), hi = list.indexOf(q.holder);
      /* the seat's own holder leads when picked; otherwise the first person you picked does */
      if (hi >= 0) { list.splice(hi, 1); t.cover = null; t.also = list; } else { t.cover = list[0]; t.also = list.slice(1); }
      n++; first = first || t.name;
      pids.forEach(function (id) { var p = S.people[id], x = seen[id] = seen[id] || { low: false, cross: false, own: true }; if (q.holder !== id) { x.own = false; if (q.lvl < p.lvl) x.low = true; if (q.dept !== p.dept) x.cross = true; } });
    });
    if (!n) return { err: 'No task picked' };
    E.refreshLoads(S);
    pids.forEach(function (id) {
      var p = S.people[id], x = seen[id], d = 0, st = 0, why = '';
      if (p.wk.handed === S.week) return; p.wk.handed = S.week;
      if (x.own) { if (pids.length > 1) bump(p, 'morale', has(p, 'private') ? -1.5 : 1); return; }
      if (has(p, 'ego') && x.low) { d -= 2.5; why = 'thinks it is beneath them'; }
      if (has(p, 'private') && pids.length > 1) { d -= 2; why = why || 'would rather work alone'; }
      if (has(p, 'stickler') && x.cross) { d -= 1.5; why = why || 'dislikes work from outside the team'; }
      if (has(p, 'creative') || has(p, 'restless')) d += 1.5;
      if (has(p, 'carrier') || has(p, 'dedicated')) d += .5;
      if (has(p, 'worrier')) st += 3;
      if (has(p, 'krengjai')) st += 2;
      if (p.wk.load > 1.15 && !has(p, 'carrier') && !has(p, 'dedicated') && !has(p, 'krengjai')) { d -= 2; why = why || 'already has a full week'; }
      bump(p, 'morale', d); bump(p, 'stress', st);
      if (d <= -1.5) notes.push(p.name + ' ' + why + '.');
    });
    log(S, 'people', 'You hand ' + (n === 1 ? '"' + first + '"' : n + ' tasks') + ' to ' + pids.map(function (id) { return S.people[id].name; }).join(' and ') + '.' + (notes.length ? ' ' + notes.join(' ') : ''), { ic: 'swap' });
    return { ok: true, notes: notes };
  };
  E.unassignTask = function (S, taskId) { var f = E.findTask(S, taskId); if (!f) return { err: 'No such task' }; f.task.cover = null; f.task.also = []; E.refreshLoads(S); return { ok: true }; };

  /* ---------- how one person feels about another: the tie they share, plus their own lean ---------- */
  function h32(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; }
  E.feel = function (S, a, b) {
    var t = tie(S, a.id, b.id), lean = (h32(S.seed + a.id + '>' + b.id) - .5) * 24, m = mgrOf(S, a);
    if (has(a, 'friendly')) lean += 6; if (has(a, 'easygoing')) lean += 3; if (has(a, 'ego')) lean -= 6; if (has(a, 'hothead')) lean -= 4; if (has(a, 'private')) lean -= 2;
    if (has(a, 'envious') && b.lvl > a.lvl) lean -= 6;
    if (m && m.id === b.id) lean += (a.trustMgr - 50) / 4;
    return clamp(t + lean * Math.min(1, Math.abs(t) / 12 + .25), -100, 100);
  };

  /* ---------- extra work: what started and what ended, and why ---------- */
  E.extrasMore = function (S, p, q, out) {
    (S.fixes || []).forEach(function (f) { if (f.owner === p.id) { var e = E.entry(S, f.n); out.push({ name: 'Put right: ' + (e ? E.short(e.x) : 'a problem'), hrs: 4, src: 'A problem you assigned' }); } });
    var pr = S.payrun;
    if (pr && pr.approved) { var n = pr.issues.filter(function (i) { return i.flagged; }).length, h = finHead(S); if (n && h && h.id === p.id) out.push({ name: 'Fix ' + pl(n, 'payroll gap'), hrs: 2 * n, src: 'Payroll review' }); }
    var so = S.sourcing || {}, n2 = 0, k; for (k in so) if (so[k] > S.week) n2++;
    if (n2) { var r = recruiter(S); if (r && r.id === p.id) out.push({ name: 'Find more candidates', hrs: 3 * n2, src: 'Your recruitment request' }); }
  };
  E.workNow = function (S) {
    var out = {};
    people(S).forEach(function (p) {
      E.extras(S, p).forEach(function (x) { var k = p.id + '|' + x.name; if (out[k]) out[k].hrs += x.hrs; else out[k] = { pid: p.id, who: p.name, name: x.name, hrs: x.hrs, src: x.src || 'Your calendar' }; });
    });
    return out;
  };
  function grouped(list) {
    var map = {}, out = [];
    list.forEach(function (x) { var k = x.src + '|' + x.name + '|' + x.hrs; if (!map[k]) { map[k] = { src: x.src, name: x.name, hrs: x.hrs, who: [] }; out.push(map[k]); } map[k].who.push(x.who); });
    return out;
  }

  /* ---------- end of week, after the report is written ---------- */
  E.weekMore = function (S) {
    var now = E.workNow(S), prev = S.workPrev || {}, ins = [], outs = [], k;
    for (k in now) if (!prev[k]) ins.push(now[k]);
    for (k in prev) if (!now[k] && E.active(S.people[prev[k].pid])) outs.push(prev[k]);
    S.report.workIn = grouped(ins); S.report.workOut = grouped(outs); S.workPrev = now;
    fixWeek(S);
    if (S.payrun && S.payrun.approved && S.payrun.due <= S.week) payOut(S);
    if (S.week % 4 === 3 && S.week < (S.len || 52) && !S.payrun) payMake(S, (S.week + 1) / 4, S.week + 1);
    sourcingArrives(S);
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
