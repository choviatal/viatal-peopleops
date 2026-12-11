/* People Ops v0.8 - simulation engine, part 9: a shorter, sharper game and a read of how you decide. No DOM in here.
   Each block below is one item of the v0.8 scope (see V08-PROGRESS.md). */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = root.PO || require('./engine-core.js');
  var clamp = E.clamp, rnd = E.rnd, log = E.log, has = E.has, sk = E.sk, working = E.working, people = E.people, money = E.money;
  var posOf = E.posOf, mgrOf = E.mgrOf, deptMembers = E.deptMembers, addUnc = E.addUnc, locOf = E.locOf, holder = E.holder;
  function ceo(S) { return E.me(S); }
  function bump(p, k, v) { p[k] = clamp(p[k] + v, 0, 100); }
  function first(n) { return String(n).split(' ')[0]; }

  /* ---------- Item 1: a smaller start: 10 people in 12 seats, 4 clients, 1.5M; heads' judgement varies; some people on fixed-term contracts ---------- */
  E.DEC_XP = 1.8;                       /* coaching Decision Making works faster */
  function seeded(seed) { var t = (seed * 2246822519 + 97) >>> 0; return function () { t = (t + 0x6D2B79F5) >>> 0; var r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  var ng81 = E.newGame;
  E.newGame = function (seed) {
    if (E.LEGACY_START || (typeof window !== 'undefined' && window.PO_LEGACY_START)) return ng81(seed);  /* tests of v0.4 to v0.7 run on the 23-seat company */
    var r = seeded(seed || 1), rows = D.START_ORG_SMALL, heads = rows.filter(function (x) { return x[2] === 'ceo'; }), staff = rows.filter(function (x) { return x[2] !== 'ceo'; }), vac = {};
    function pickOne(list) { var row; do { row = list[Math.floor(r() * list.length)]; } while (vac[row[0]]); vac[row[0]] = true; }
    if (r() < .35) { pickOne(heads); pickOne(staff); } else { pickOne(staff); pickOne(staff); }
    var keep = [D.START_ORG, D.START_VACANT, D.START_CASH, D.START_BACKLOG, E.START_CLIENTS], S;
    D.START_ORG = rows; D.START_VACANT = vac; D.START_CASH = 1500000; D.START_BACKLOG = 650000; E.START_CLIENTS = 4;
    try { S = ng81(seed); } finally { D.START_ORG = keep[0]; D.START_VACANT = keep[1]; D.START_CASH = keep[2]; D.START_BACKLOG = keep[3]; E.START_CLIENTS = keep[4]; }
    S.small = true;
    /* each head's judgement: Decision Making 1 to 4 */
    people(S).forEach(function (p) { var q = posOf(S, p); if (!E.isMe(S, p) && q && q.mgr === 'ceo') p.skills.dec = { l: 1 + Math.floor(r() * 4), xp: 0 }; });
    /* two or three people on fixed-term contracts; one or two have worked over 120 days and end inside 12 weeks */
    var pool = people(S).filter(function (p) { var q = posOf(S, p); return !E.isMe(S, p) && q && !q.isMgr; }), n = 2 + Math.floor(r() * 2);
    for (var i = 0; i < n && pool.length; i++) {
      var p = pool.splice(Math.floor(r() * pool.length), 1)[0], term = r() < .5 ? 6 : 12, tw = E.termWeeks(term), soon = i < 1 + Math.floor(r() * 2), start, end;
      /* ending soon: ends in weeks 3 to 11, so the person has worked well over 120 days by then; later: ends after week 14 */
      if (soon) { end = 3 + Math.floor(r() * 9); start = end - tw; } else { start = 1 - Math.floor(r() * (tw - 14)); end = start + tw; }
      p.contract = { term: term, start: start, end: end, asked: false };
      p.tenure = Math.max(0, 1 - start);
    }
    return S;
  };

  /* ---------- Items 2 and 3: game length (12 weeks or a year) and the timed assessment ---------- */
  /* 12 weeks is the year cut short: same company, same rules; only the end and the objective targets change */
  E.lenOf = function (S) { return S.len || 52; };
  E.started = function (S) { return S.week > 1 || S.day > 0 || (S.history || []).length > 0; };
  E.setLength = function (S, w) {
    if (E.started(S)) return { err: 'The game has started: the length is fixed.' };
    S.len = w === 12 ? 12 : 52; if (S.len !== 12) S.assess = null;
    if (S.len === 12 && S.objective && !E.objOffered(S, S.objective)) S.objective = null;
    return { ok: true };
  };
  E.ASSESS_MIN = [20, 15];
  E.setAssess = function (S, min) {
    if (E.started(S)) return { err: 'The game has started.' };
    if (!min) { S.assess = null; return { ok: true }; }
    E.setLength(S, 12); S.assess = { min: min === 15 ? 15 : 20, used: 0, end: null }; return { ok: true };
  };
  E.assessLeft = function (S) { return S.assess ? Math.max(0, S.assess.min * 60000 - S.assess.used) : null; };
  E.counts = function (S) { return !S.assess || !S.assess.end; };   /* after the clock ends, play goes on but does not count */
  /* the clock runs in the page; the engine only adds the time it is given (never reads a clock itself) */
  E.assessTick = function (S, ms) {
    var A = S.assess; if (!A || A.end || S.over || !S.objective) return false;
    A.used += Math.max(0, Math.min(ms, 120000));  /* a closed or sleeping page does not run the clock: one gap counts 2 minutes at most */
    if (A.used >= A.min * 60000) { E.assessEnd(S, 'clock'); return true; }
    return false;
  };
  E.assessEnd = function (S, why) {
    var A = S.assess; if (!A || A.end) return;
    A.end = { why: why, week: S.week, day: S.day, n: S.nLog, j: (S.journal || []).length, h: (S.history || []).length, used: A.used, obj: E.objective(S), score: E.score(S) };
    log(S, 'info', why === 'clock' ? 'Time is up: the report covers weeks 1 to ' + S.week + ' (day ' + (S.day + 1) + '). You can play on; it does not count.' : 'The twelve weeks are done: the report covers the whole game.');
  };
  /* objectives: the same kinds; the 12-week game has its own targets and no branch */
  E.objOffered = function (S, id) { return !(E.lenOf(S) === 12 && id === 'branch'); };
  E.objList = function (S) { return D.OBJECTIVES.filter(function (o) { return E.objOffered(S, o.id); }).map(function (o) { return E.objFor(S, o.id); }); };
  E.objFor = function (S, id) { var o = D.OBJECTIVE[id]; if (!o) return null; var q = E.lenOf(S) === 12 && o.q ? o.q : null; return q ? Object.assign({}, o, q) : o; };
  var obj82 = E.objective;
  E.objective = function (S) {
    var o = D.OBJECTIVE[S.objective]; if (!o || !o.q || E.lenOf(S) !== 12) return obj82(S);
    var keep = { goal: o.goal, desc: o.desc }, r;
    o.goal = o.q.goal; o.desc = o.q.desc;
    try { r = obj82(S); } finally { o.goal = keep.goal; o.desc = keep.desc; }
    return r;
  };
  var setObj82 = E.setObjective;
  E.setObjective = function (S, id) { if (!E.objOffered(S, id)) return; var o = D.OBJECTIVE[id], k = o && o.desc; if (o && o.q && E.lenOf(S) === 12) o.desc = o.q.desc; try { setObj82(S, id); } finally { if (o) o.desc = k; } };

  var runDay82 = E.runDay;
  E.runDay = function (S) { var r = runDay82.apply(this, arguments); if (S.over && S.assess && !S.assess.end) E.assessEnd(S, 'done'); return r; };

  /* ---------- Item 5: letting someone go under the Labour Protection Act ----------
     s.118 severance by length of service (verified 3 Dec 2026 against law firm summaries of the LPA as amended 2019):
       120 days to under 1 year: 30 days' pay; 1 to under 3 years: 90; 3 to under 6: 180; 6 to under 10: 240; 10 to under 20: 300; 20 years or more: 400.
     s.17 notice: at least one pay period (pay is monthly here), or pay in lieu. s.119: serious grounds, no severance and no notice.
     Game simplification: the only s.119 ground the game records is s.119(4), breaking the rules again within a year of a written warning.
     Ending a fixed-term contract early may owe more under the Civil and Commercial Code; the game uses the same terms (Thai counsel to confirm). */
  E.SEV_SCALE = [[7300, 400], [3650, 300], [2190, 240], [1095, 180], [365, 90], [120, 30]];
  E.sevDays = function (days) { for (var i = 0; i < E.SEV_SCALE.length; i++) if (days >= E.SEV_SCALE[i][0]) return E.SEV_SCALE[i][1]; return 0; };
  E.serviceDays = function (S, p) { return Math.round(Math.max(0, p.contract ? S.week - p.contract.start : p.tenure || 0) * 365 / 52); };  /* weeks to days: 52 weeks is a full year */
  E.severanceOwed = function (S, p) { return Math.round(E.sevDays(E.serviceDays(S, p)) * p.salary / 30); };
  E.misconductOf = function (S, p) {
    if (p.repeatAt == null || p.warnAt == null || p.repeatAt <= p.warnAt || p.repeatAt - p.warnAt > 52) return null;
    return { sec: '119(4)', warnAt: p.warnAt, at: p.repeatAt };
  };
  E.letGoTerms = function (S, p) {
    var days = E.serviceDays(S, p), mis = E.misconductOf(S, p), sd = mis ? 0 : E.sevDays(days);
    var sev = Math.round(sd * p.salary / 30), notice = mis ? 0 : p.salary;
    return { days: days, sevDays: sd, severance: sev, notice: notice, total: sev + notice, mis: mis };
  };
  E.exitCost = function (S, p) { return E.letGoTerms(S, p).total; };
  E.fire = function (S, pid, how) {
    var p = S.people[pid]; if (!p || p.status === 'gone' || E.isMe(S, pid)) return { err: 'Not available' };
    var T = E.letGoTerms(S, p), pay = how !== 'nopay', cost = pay ? T.total : 0, q = E.posOf(S, p);
    /* v0.13 lead times: "works the notice" keeps them for 4 more weeks; the severance is paid, the month in place of notice is not (they work it) */
    if (how === 'notice' && !T.mis && p.status !== 'notice') {
      var nw = (E.LEAD13 && E.LEAD13.letGoNotice) || 4, sev = T.severance;
      S.cash -= sev; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + sev;
      p.status = 'notice'; p.leaveAt = S.week + nw; p.letgo13 = S.week; p.flight = 0;
      var d13 = 'After ' + (E.service8 ? E.service8(p.tenure || 0) : '') + '. Works ' + nw + ' weeks of notice: last day in week ' + p.leaveAt + '. ' + (sev ? 'Paid ' + money(sev) + ' (' + T.sevDays + ' days\' severance).' : 'No severance (under 120 days).');
      if (E.move) E.move(S, 'letgo', p, q ? q.title : '', d13, { owed: sev, paid: sev, mis: false, notice: nw });
      else log(S, 'people', 'You let ' + p.name + ' go with ' + nw + ' weeks of notice.', { pid: p.id });
      S.letgo = S.letgo || []; S.letgo.push({ w: S.week, pid: p.id, name: p.name, pos: q ? q.title : '', dept: p.dept, owed: sev, paid: sev, mis: false, days: T.days, notice: nw, last: p.leaveAt });
      S.backlog = (S.backlog || []).filter(function (x) { return !(x.kind === 'retention' && x.pid === p.id); });
      addUnc(S, 3); E.refreshLoads(S);
      return { ok: true, last: p.leaveAt };
    }
    S.cash -= cost; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + cost;
    var what = T.mis ? 'for breaking the rules again after a written warning (s.119(4)): no severance or notice is owed' :
      pay ? 'and pay what the law says: ' + (T.severance ? money(T.severance) + ' severance (' + T.sevDays + ' days) and ' : 'no severance (under 120 days), ') + money(T.notice) + ' in place of notice' :
      'without paying the ' + money(T.total) + ' the law says is due';
    var lt = q ? q.title : '', d8 = 'After ' + (E.service8 ? E.service8(p.tenure || 0) : '') + '. ' + (T.mis ? 'Rules broken again in week ' + T.mis.at + ' after a written warning in week ' + T.mis.warnAt + ' (s.119(4)): nothing owed.' : pay ? 'Paid what the law says: ' + money(T.total) + (T.severance ? ' (' + T.sevDays + ' days\' severance and a month in place of notice).' : ' (a month in place of notice; under 120 days, no severance).') : 'Not paid: the law says ' + money(T.total) + ' is due.') + ' Your decision.';
    if (E.move) E.move(S, 'letgo', p, lt, d8, { owed: T.total, paid: cost, mis: !!T.mis });
    else log(S, 'people', 'You let ' + p.name + ' go ' + what + '.', { pid: p.id });
    S.letgo = S.letgo || []; S.letgo.push({ w: S.week, pid: p.id, name: p.name, pos: q ? q.title : '', dept: p.dept, owed: T.total, paid: cost, mis: !!T.mis, days: T.days });
    E.depart(S, p, 'released'); addUnc(S, 5); E.refreshLoads(S); S.stops = S.stops.filter(function (x) { return x !== 'left'; });
    if (!pay && T.total > 0) {
      deptMembers(S, p.dept).forEach(function (m) { if (working(m) && m.status !== 'gone') { bump(m, 'morale', -2); bump(m, 'trustCeo', -3); } });
      S.meters.compliance = clamp(S.meters.compliance + 6, 0, 100);
      if (rnd(S) < .6) { S.claims = S.claims || []; S.claims.push({ pid: p.id, at: S.week + 2 + Math.floor(rnd(S) * 3), amt: Math.round(T.total * 1.15) }); }
    }
    return { ok: true, paid: cost, owed: T.total };
  };

  /* ---------- Item 6: company movement lines: every join, leave, move and promotion, with the numbers behind it and what was done ---------- */
  E.MV_IC = { join: 'mvJoin', leave: 'mvLeave', letgo: 'mvLetgo', contract: 'mvEnd', move: 'mvMove', promote: 'mvUp', stay: 'mvStay' };
  E.MV_LABEL = { join: 'Joined', leave: 'Left', letgo: 'Let go', contract: 'Contract ended', move: 'Moved', promote: 'Promoted', stay: 'Stayed' };
  function teamName(S, d) { var u = d && E.unit(S, d); return u ? u.en : ''; }
  function service8(weeks) { var y = Math.floor(weeks / 52), m = Math.floor((weeks % 52) / 4.33); return y ? y + (y === 1 ? ' year' : ' years') + (m ? ' ' + m + (m === 1 ? ' month' : ' months') : '') : m ? m + (m === 1 ? ' month' : ' months') : weeks + (weeks === 1 ? ' week' : ' weeks'); }
  E.service8 = service8;
  /* the figures behind a resignation: the ones past the line where people start to look, else the plain figures */
  E.leaveFacts = function (S, p) {
    var gap = E.payGap(S, p), out = [];
    if (gap < -.05) out.push('pay ' + Math.round(-gap * 100) + '% under market');
    if (p.morale < 55) out.push('morale ' + Math.round(p.morale));
    if (p.stress > 75) out.push('stress ' + Math.round(p.stress));
    if (p.trustMgr < 30) out.push('trust in their manager ' + Math.round(p.trustMgr));
    if (p.offer8) out.push('an outside offer in week ' + p.offer8);
    if (p.promoOut) out.push('passed over for promotion');
    return { past: out.length > 0, list: out.length ? out : ['pay ' + (gap >= 0 ? Math.round(gap * 100) + '% over' : Math.round(-gap * 100) + '% under') + ' market', 'morale ' + Math.round(p.morale), 'stress ' + Math.round(p.stress)] };
  };
  E.actOn = function (S, pid, who, what) { var p = S.people[pid]; if (!p || E.isMe(S, pid)) return; p.acts8 = (p.acts8 || []).concat([{ w: S.week, who: who, what: what }]).slice(-12); };
  function actsSince(p, from) { return (p.acts8 || []).filter(function (x) { return x.w >= from; }); }
  function didText(list) { return list.length ? list.map(function (x) { return x.what + ' (' + x.who + ', week ' + x.w + ')'; }).join('; ') : 'nothing'; }
  /* one movement line: "<Label>: <name>, <seat>, <team>." then the detail. mv carries the parts for the screen and the report */
  function mvData(S, k, p, title, dept, d, extra) {
    var mv = { k: k, pid: p.id, name: p.name, pos: title || '', team: teamName(S, dept || p.dept), d: d };
    if (extra) for (var key in extra) mv[key] = extra[key];
    return mv;
  }
  function mvText(mv) { return E.MV_LABEL[mv.k] + ': ' + mv.name + ', ' + mv.pos + ', ' + mv.team + '. ' + mv.d; }
  E.move = function (S, k, p, title, d, extra, dept) { var mv = mvData(S, k, p, title, dept, d, extra); log(S, 'move', mvText(mv), { ic: E.MV_IC[k], pid: p.id, mv: mv }); return mv; };
  function leaveLine(S, p) {
    var why = p.leftWhy, title = p.lastTitle8 || '', Q = p.quit8;
    if (why === 'released') return;   /* E.fire writes its own line */
    if (why === 'contract') {
      var c = p.contract || {}, owed = E.severanceOwed(S, p);
      E.move(S, 'contract', p, title, 'A ' + c.term + '-month contract. ' + (owed ? 'Severance under the law: ' + money(owed) + (c.plan === 'endPay' ? ', paid.' : c.plan === 'endNo' ? ', not paid.' : ', your decision is due.') : 'No severance due (under 120 days).') + ' HR reminder: ' + (c.reminded ? 'week ' + c.reminded : 'none') + '.', { owed: owed, reminded: c.reminded || null, plan: c.plan || null });
      return;
    }
    var facts = Q ? Q.facts : E.leaveFacts(S, p), did = actsSince(p, (Q ? Q.w : S.week) - 8);
    E.move(S, 'leave', p, title, 'After ' + service8(p.tenure || 0) + '. ' + (Q ? 'At resignation in week ' + Q.w + ': ' : 'When they left: ') + facts.list.join(', ') + (facts.past ? '' : ' (none past the usual lines)') + '. Done: ' + didText(did) + '.', { why: facts.list, past: facts.past, quitW: Q ? Q.w : null, did: did });
  }
  function snap8(S) { var m = {}; for (var k in S.people) { var p = S.people[k]; m[k] = { st: p.status, pos: p.pos }; if (p.status !== 'gone') { var q = posOf(S, p); p.lastTitle8 = q ? q.title : p.lastTitle8; } } return m; }
  function diff8(S, before) {
    for (var k in S.people) {
      var p = S.people[k], was = before[k]; if (E.isMe(S, k) || !was) continue;
      if (was.st === 'active' && p.status === 'notice') p.quit8 = { w: S.week, facts: E.leaveFacts(S, p) };
      else if (was.st === 'notice' && p.status === 'active') {
        var Q = p.quit8 || { w: S.week }, did = actsSince(p, Q.w - 8);
        E.move(S, 'stay', p, p.lastTitle8 || '', 'Withdrew their resignation from week ' + Q.w + '. Done: ' + didText(did) + '.', { quitW: Q.w, did: did });
        p.quit8 = null;
      } else if (was.st !== 'gone' && p.status === 'gone') leaveLine(S, p);
    }
  }
  function watch8(name) {
    var f0 = E[name]; if (!f0) return;
    E[name] = function (S) { if (!S || !S.people || S.inWatch8) return f0.apply(this, arguments); var b = snap8(S); S.inWatch8 = true; try { return f0.apply(this, arguments); } finally { S.inWatch8 = false; diff8(S, b); } };
  }
  ['respondEvent', 'decide', 'decideContract', 'decideTrain'].forEach(watch8);
  /* runDay: the same, plus what you did with people in today's blocks */
  var BLOCK_ACT = { one: '1:1', coffee: 'coffee chat', recog: 'recognition', coach: 'coaching', review: 'performance review', promo: 'promotion review', probation: 'probation review', pay: 'pay talk', retain: 'retention talk', mediate: 'mediation', heads: 'heads-up' };
  var runDay86 = E.runDay;
  E.runDay = function (S) {
    if (!S || !S.people || S.inWatch8) return runDay86.apply(this, arguments);
    var b0 = snap8(S), d = S.day, w = S.week, today = (S.cal || []).slice(d * 4, d * 4 + 4), r; S.inWatch8 = true;
    try { r = runDay86.apply(this, arguments); } finally { S.inWatch8 = false; }
    if (S.day !== d || S.week !== w) today.forEach(function (b) {
      var lab = b && BLOCK_ACT[b.t]; if (!lab) return;
      if (b.t === 'retain' && b.counter) lab += ' with a 12% counter-offer';
      [b.pid, b.pid2].concat(b.pids || []).filter(Boolean).forEach(function (id) { E.actOn(S, id, 'you', lab); });
    });
    diff8(S, b0); return r;
  };
  /* joins and seat changes: the line the old code wrote becomes the movement line */
  function recast(S, n0, re, k, p, title, d, extra, dept) {
    var f = null; for (var i = S.feed.length - 1; i >= 0 && S.feed[i].n > n0; i--) if (re.test(S.feed[i].x)) { f = S.feed[i]; break; }
    if (!f) return E.move(S, k, p, title, d, extra, dept);
    var mv = mvData(S, k, p, title, dept, d, extra); f.t = 'move'; f.ic = E.MV_IC[k]; f.pid = p.id; f.x = mvText(mv); f.mv = mv; return mv;
  }
  var hire86 = E.hire;
  E.hire = function (S, cid, posId) {
    var c = (S.cands || []).filter(function (x) { return x.id === cid; })[0], seat = c ? c.forPos : posId, pool = (S.cands || []).filter(function (x) { return x.forPos === seat; }).length, n0 = S.nLog;
    var r = hire86.apply(this, arguments); if (!r || !r.ok) return r;
    var p = S.people[r.pid], q = posOf(S, p), gap = E.payGap(S, p);
    recast(S, n0, /joins as/, 'join', p, q ? q.title : '', money(p.salary) + ' a month, ' + Math.abs(Math.round(gap * 100)) + '% ' + (gap >= 0 ? 'over' : 'under') + ' market' + (p.contract ? ', ' + p.contract.term + '-month contract' : '') + '. Picked from ' + pool + ' candidate' + (pool === 1 ? '' : 's') + '.', { pool: pool, pay: p.salary, gap: gap, term: p.contract ? p.contract.term : 0 });
    return r;
  };
  var assign86 = E.assign;
  E.assign = function (S, pid, posId) {
    var p = S.people[pid], q0 = p && posOf(S, p), t0 = q0 ? q0.title : '', d0 = p && p.dept, pay0 = p && p.salary, n0 = S.nLog;
    var r = assign86.apply(this, arguments); if (!r || !r.ok) return r;
    var q = posOf(S, p), up = S.feed.some(function (f) { return f.n > n0 && /is promoted to/.test(f.x); }), mood = r.mood && r.mood.text ? ' ' + r.mood.text : '';
    if (up) recast(S, n0, /is promoted to/, 'promote', p, q.title, 'From ' + t0 + (d0 !== p.dept ? ', ' + teamName(S, d0) : '') + '. Pay ' + money(pay0) + ' to ' + money(p.salary) + ' (+' + Math.round((p.salary / pay0 - 1) * 100) + '%).' + mood, { from: t0, fromTeam: teamName(S, d0), pay0: pay0, pay: p.salary });
    else recast(S, n0, /moves to/, 'move', p, q.title, 'From ' + t0 + (d0 !== p.dept ? ', ' + teamName(S, d0) : '') + '.' + mood, { from: t0, fromTeam: teamName(S, d0) });
    return r;
  };
  /* what you and your heads do with a person: raises, people cases, what a head handled */
  var raise86 = E.raise;
  E.raise = function (S, pid, pct, quiet) { var r = raise86.apply(this, arguments); if (r && r.ok && !S.inDeleg8) E.actOn(S, pid, 'you', 'raise ' + Math.round(pct * 100) + '%'); return r; };
  var CASE_NOUN = { offer: 'outside job offer', credit: 'took credit for a colleague', family: 'family emergency', breakdown: 'broke down in a meeting', praise: 'client praise', leak: 'salaries shared', hidden: 'hid a mistake', side: 'freelancing for a competitor', tone: 'complaint about tone', merit: 'team day request' };
  var decideCase86 = E.decideCase;
  E.decideCase = function (S, id, cid) {
    var x = (S.backlog || []).filter(function (y) { return y.id === id; })[0], c = x && E.CASES[x.ev], ch = c && c.ch.filter(function (y) { return y.id === cid; })[0];
    var b = snap8(S), was = S.inWatch8, r; S.inWatch8 = true;
    try { r = decideCase86.apply(this, arguments); } finally { S.inWatch8 = was; }
    if (r && r.ok && x && x.pid) {
      if (x.ev === 'offer' && S.people[x.pid]) S.people[x.pid].offer8 = S.week;
      if (!S.inDeleg8) E.actOn(S, x.pid, 'you', (ch ? ch.label : cid).toLowerCase() + ' (' + (CASE_NOUN[x.ev] || 'a people case') + ')');
    }
    if (!was) diff8(S, b); return r;
  };
  var DELEG_LABEL = { req1on1: '1:1', pay: 'pay talk', conflict: 'stepped into a conflict', grievance: 'complaint review', probation: 'probation review', retention: 'retention talk', train: 'training request' };
  var delegate86 = E.delegateWeek;
  E.delegateWeek = function (S) {
    var items = (S.backlog || []).map(function (x) { return { x: x, id: x.id, kind: x.kind === 'support' ? x.what : x.kind, pid: x.pid }; }), sat0 = (S.sat7 || []).length, heads = {}, r;
    items.forEach(function (it) { var h = it.pid && E.ownerHead ? E.ownerHead(S, it.pid) : null; if (h) heads[it.id] = h; });
    S.inDeleg8 = true;
    try { r = delegate86.apply(this, arguments); } finally { S.inDeleg8 = false; }
    var sat = (S.sat7 || []).slice(sat0);
    items.forEach(function (it) {
      if (S.backlog.indexOf(it.x) >= 0 || !it.pid || !heads[it.id]) return;
      var h = heads[it.id], hn = first(h.name) + ', ' + ((posOf(S, h) || {}).title || 'head'), lab = it.kind === 'case' ? 'dealt with it (' + (CASE_NOUN[it.x.ev] || 'a people case') + ')' : DELEG_LABEL[it.kind] || it.kind;
      var sits = sat.some(function (s) { return s.x.indexOf(first(h.name) + ' sat on') === 0 && S.people[it.pid] && s.x.indexOf(S.people[it.pid].name) >= 0; });
      E.actOn(S, it.pid, hn, sits ? 'sat on the ' + (DELEG_LABEL[it.kind] || 'issue') : lab);
      S.hd8 = S.hd8 || []; S.hd8.push({ w: S.week, d: Math.min(S.day, 4), k: 'People', head: h.id, what: sits ? 'sat on it' : lab, sat: sits ? 1 : 0 });
    });
    items.forEach(function (it) { if (it.x.esc && S.backlog.indexOf(it.x) >= 0) { S.esc8 = S.esc8 || {}; S.esc8[it.id] = it.x.esc; } });
    return r;
  };

  /* ---------- Item 7: tell your Secretary what you want: rule rows, like an email filter; one tap books this week ---------- */
  E.RULE_KINDS = {
    one: { en: '1:1s', fields: ['who', 'topic', 'day', 'often'] },
    skip: { en: 'Skip-level chats', fields: ['team', 'groups', 'mode', 'day', 'often'] },
    relax: { en: 'Relax', fields: ['n', 'day', 'often'] },
    train: { en: 'Train myself', fields: ['skill', 'n', 'day', 'often'] },
    walk: { en: 'Walk the floor', fields: ['team', 'day', 'often'] },
    townhall: { en: 'Town hall', fields: ['day', 'often'] }
  };
  E.RULE_OFTEN = { once: 'this week', w1: 'every week', w2: 'every 2 weeks' };
  E.RULE_MODE = { tell: 'tell the head first', with: 'bring the head', alone: 'just me' };
  function rid(S) { S.ruleSeq8 = (S.ruleSeq8 || 0) + 1; return 'r' + S.ruleSeq8; }
  E.rulesOf = function (S) {
    if (!S.rules8) {
      S.rules8 = [];
      /* likely picks to start from; a v0.7 board carries over */
      var B = S.board, from = S.week;
      S.rules8.push({ id: rid(S), k: 'one', who: 'reports', topic: 'usual', day: 'any', often: B && B.ones && B.ones.on && B.ones.every === 2 ? 'w2' : 'w1', from: from });
      S.rules8.push({ id: rid(S), k: 'relax', n: 1, day: '4', often: 'w1', from: from });
      if (B && B.ones && B.ones.topics) Object.keys(B.ones.topics).forEach(function (pid) { var t = B.ones.topics[pid]; S.rules8.push({ id: rid(S), k: 'one', who: 'p:' + pid, topic: t.v, day: 'any', often: 'w1', from: from }); });
      if (B && B.walks && B.walks.on) S.rules8.push({ id: rid(S), k: 'walk', team: 'all', day: 'any', often: B.walks.every === 2 ? 'w2' : 'w1', from: from });
    }
    return S.rules8;
  };
  E.newRule = function (S) {
    var big = E.unitOrder(S).filter(function (d) { return S.depts[d] && E.MEET_TEAMS.indexOf(d) >= 0; }).sort(function (a, b) { return skipPeople(S, b).length - skipPeople(S, a).length; })[0] || 'sales';
    return { id: rid(S), k: 'skip', team: big, groups: 2, mode: 'tell', day: 'any', often: 'once', from: S.week };
  };
  E.addRule = function (S, r) { if (!E.secretary(S)) return { err: 'Rules come with a Secretary' }; var R = E.rulesOf(S), x = r || E.newRule(S); R.push(x); return { ok: true, id: x.id }; };
  E.setRule = function (S, id, patch) {
    if (!E.secretary(S)) return { err: 'Rules come with a Secretary' };
    var r = E.rulesOf(S).filter(function (x) { return x.id === id; })[0]; if (!r) return { err: 'No such rule' };
    for (var k in patch) r[k] = patch[k];
    if (patch.k) { var f = E.RULE_KINDS[r.k].fields; if (f.indexOf('n') >= 0 && !r.n) r.n = r.k === 'relax' ? 2 : 1; if (f.indexOf('team') >= 0 && !r.team) r.team = r.k === 'walk' ? 'all' : 'sales'; if (f.indexOf('groups') >= 0 && !r.groups) r.groups = 2; if (f.indexOf('mode') >= 0 && !r.mode) r.mode = 'tell'; if (f.indexOf('who') >= 0 && !r.who) r.who = 'reports'; if (f.indexOf('topic') >= 0 && !r.topic) r.topic = 'usual'; if (f.indexOf('skill') >= 0 && !r.skill) r.skill = weakest(S); }
    if (patch.often) r.from = S.week;
    return { ok: true };
  };
  E.delRule = function (S, id) { S.rules8 = E.rulesOf(S).filter(function (x) { return x.id !== id; }); return { ok: true }; };
  function weakest(S) { var c = E.me(S), best = null; D.SKILLS.forEach(function (s) { if (s.cat === 'core' || s.cat === 'lead') { var l = sk(c, s.id); if (!best || l < best.l) best = { id: s.id, l: l }; } }); return best ? best.id : 'pln'; }
  /* people below a team's head: the ones a skip-level chat is for */
  function skipPeople(S, d) { return deptMembers(S, d).filter(function (p) { return !E.isMe(S, p) && working(p) && p.status !== 'gone' && E.skipRisk(S, p); }); }
  E.skipPeople = skipPeople;
  function dueNow(S, r) { return r.often === 'once' ? r.from === S.week : r.often === 'w2' ? (S.week - r.from) % 2 === 0 : true; }
  /* what one rule asks for this week, as blocks */
  E.ruleItems = function (S, r) {
    var out = [], day = r.day === 'any' || r.day == null ? null : +r.day;
    function add(b, label, extra) { var x = { b: b, day: day, label: label, rule: r.id }; if (extra) for (var k in extra) x[k] = extra[k]; out.push(x); }
    if (r.k === 'relax') for (var i = 0; i < (r.n || 1); i++) add({ t: 'relax' }, 'Relax');
    else if (r.k === 'train') for (var j = 0; j < (r.n || 1); j++) add({ t: 'train', skill: r.skill || weakest(S) }, 'Train myself: ' + D.SKILL[r.skill || weakest(S)].en);
    else if (r.k === 'townhall') add({ t: 'townhall' }, 'Town hall');
    else if (r.k === 'walk') (E.walkTargets ? E.walkTargets(S).filter(function (t) { return r.team === 'all' || t.dept === r.team || (t.dept === 'all' && !(S.branch && r.team === S.branch.id)); }).map(function (t) { return t.dept; }) : r.team === 'all' ? E.unitOrder(S).filter(function (d) { return S.depts[d]; }) : [r.team]).forEach(function (d) { add({ t: 'walk', dept: d }, 'Walk the floor: ' + (d === 'all' ? 'whole office' : E.unit(S, d).en)); });   /* v0.9: a Small office is one walk */
    else if (r.k === 'one') {
      var who = r.who === 'reports' ? E.directReports(S) : /^team:/.test(r.who) ? deptMembers(S, r.who.slice(5)).filter(function (p) { return !E.isMe(S, p); }) : [S.people[String(r.who).replace(/^p:/, '')]];
      who.filter(function (p) { return p && working(p) && p.status !== 'gone'; }).forEach(function (p) {
        var b = { t: 'one', pid: p.id };
        if (r.topic && r.topic !== 'usual') { var f = D.TOPICS.filter(function (x) { return x.id === r.topic; })[0]; b.topic = r.topic === 'grow' ? { k: 'grow', v: 'grow', label: 'Develop yourself' } : { k: 'dash', v: r.topic, label: f ? f.en : r.topic }; }
        var m = E.skipRisk(S, p); add(b, '1:1 with ' + p.name, { pid: p.id, heads: m ? m.id : null, specific: r.who !== 'reports' });
      });
    } else if (r.k === 'skip') {
      var ppl = skipPeople(S, r.team), g = Math.max(1, Math.min(r.groups || 1, ppl.length)), grp = [];
      for (var gi = 0; gi < g; gi++) grp.push([]);
      ppl.forEach(function (p, i) { grp[i % g].push(p.id); });
      var head = E.dirHead ? E.dirHead(S, r.team) : null;
      grp.forEach(function (ids, i) {
        if (!ids.length) return;
        var b = ids.length === 1 ? { t: 'one', pid: ids[0] } : { t: 'coffee', pids: ids };
        if (r.mode === 'with' && head && working(head)) { b.skip = 'with'; if (b.t === 'one') b.pid2 = head.id; }
        add(b, (ids.length === 1 ? '1:1 with ' + S.people[ids[0]].name : 'Skip-level chat ' + (i + 1) + ': ' + E.unit(S, r.team).en + ', ' + ids.length + ' people'), { heads: r.mode === 'tell' && head && working(head) ? head.id : null });
      });
    }
    return out;
  };
  /* book into a given day (or the least busy day), then the heads-up before it when the rule says so */
  function putIn(S, b, day) {
    if (day == null) return E.spreadPut(S, b);
    var min = E.minIndex(S), map = E.slotMap(S, b);
    for (var pass = 0; pass < 2; pass++) for (var k = 0; k < 4; k++) {
      var i = day * 4 + k; if (i < min || S.cal[i] || map[i] !== (pass ? 'busy' : 'free') || E.canPlace(S, b, i).err) continue;
      if (E.setBlock(S, i, b)) return i;
    }
    return -1;
  }
  function headsBefore(S, hid, at) {
    if (S.people[hid] && S.people[hid].toldWeek === S.week) return true;
    if (S.cal.some(function (c, i) { return c && c.t === 'heads' && c.pid === hid && i < at; })) return true;
    var hb = { t: 'heads', pid: hid, before: at };
    for (var j = at - 1; j >= E.minIndex(S); j--) if (!S.cal[j] && !E.canPlace(S, hb, j).err && E.setBlock(S, j, hb)) return true;
    return false;
  }
  /* which = 'now' (the tap: every rule due this week) or 'monday' (the standing ones, as the Secretary books them) */
  E.secBook = function (S, which) {
    var sec = E.secretary(S); if (!sec) return { err: 'Rules come with a Secretary' };
    if (S.over) return { err: 'The game is over' };
    var R = E.rulesOf(S), L = Math.max(1, sk(sec, 'pln')), miss = which === 'monday' ? (L >= 3 ? 0 : L === 2 ? .1 : .25) : 0;
    var put = [], missed = [], seen = {}, items = [];
    R.filter(function (r) { return dueNow(S, r) && (which !== 'monday' || r.often !== 'once'); }).forEach(function (r) { items = items.concat(E.ruleItems(S, r)); });
    /* a 1:1 rule for one person wins over the 'my direct reports' rule: one 1:1 each */
    items.sort(function (a, b) { return (b.specific ? 1 : 0) - (a.specific ? 1 : 0); });
    items.forEach(function (x) {
      if (x.pid) { if (seen[x.pid] || S.cal.some(function (c) { return c && c.t === 'one' && c.pid === x.pid; })) return; seen[x.pid] = 1; }
      if (x.b.t === 'walk' && S.cal.some(function (c) { return c && c.t === 'walk' && c.dept === x.b.dept; })) return;
      x.b.sec = 1; x.b.rule = x.rule;
      if (miss && rnd(S) < miss) { missed.push(x.label); return; }
      var at = putIn(S, x.b, x.day);
      if (at < 0) { missed.push(x.label); return; }
      put.push(at);
      if (x.heads && !headsBefore(S, x.heads, at)) missed.push('Heads-up to ' + S.people[x.heads].name + ' (no free block before)');
    });
    if (put.length || missed.length) log(S, 'info', first(sec.name) + ' booked ' + put.length + ' block' + (put.length === 1 ? '' : 's') + ' from your rules' + (missed.length ? '; could not fit: ' + missed.slice(0, 3).join(', ') + (missed.length > 3 ? ' and ' + (missed.length - 3) + ' more' : '') : '') + '.', { ic: 'secretary', pid: sec.id });
    S.secLog8 = S.secLog8 || []; S.secLog8.push({ w: S.week, d: S.day, which: which, put: put.length, missed: missed.length, rules: R.length });
    return { ok: true, put: put, missed: missed };
  };
  /* every Monday the Secretary books the standing rules; one-week rules drop off when the week is over */
  var boardWeek87 = E.boardWeek;
  E.boardWeek = function (S) {
    if (!E.secretary(S)) return null;
    if (!S.rules8 && S.board) return boardWeek87(S);   /* a v0.7 board keeps working until the rules are opened (they take it over) */
    if (S.rules8) S.rules8 = S.rules8.filter(function (r) { return r.often !== 'once' || r.from >= S.week; });
    E.rulesOf(S);   /* a new Secretary starts from the likely picks, so the week is booked from day one */
    return E.secBook(S, 'monday');
  };

  /* ---------- Item 8: what you decided, read from the raw data. Facts only: counts, times, shares, what happened ---------- */
  /* a head handing a problem from the log to someone in their team is the head's decision */
  var fixAssign88 = E.fixAssign;
  E.fixAssign = function (S, n, pid) {
    var r = fixAssign88.apply(this, arguments);
    if (r && r.ok && S.inDeleg8) { var p = S.people[pid], h = p && E.dirHead ? E.dirHead(S, p.dept) : null; S.hd8 = S.hd8 || []; S.hd8.push({ w: S.week, d: Math.min(S.day, 4), k: 'Teams & clients', head: h ? h.id : null, what: 'handed a problem to ' + (p ? first(p.name) : 'someone') }); }
    return r;
  };
  /* the weekly plan line is a summary, not a decision; a decision that a head passed up says so */
  var jot88 = E.jot;
  E.jot = function (S, kind, text, key, came) {
    jot88.apply(this, arguments);
    var j = S.journal[S.journal.length - 1]; if (!j) return;
    if (S.autoJ8) j.auto = 1;
    var m = key && /^b:(.+)$/.exec(key); if (m && S.esc8 && S.esc8[m[1]]) j.up = S.esc8[m[1]];
  };
  /* at the end of each week: where the blocks went, how many the Secretary booked, which issues ran past their date */
  var endWeek88 = E.endWeek;
  E.endWeek = function (S) {
    if (!S || !S.cal) return endWeek88.apply(this, arguments);
    var by = {}, sec = 0, free = 0;
    S.cal.forEach(function (b, i) { if (i >= 20) return; if (!b) { free++; return; } if (b.t === 'cont') b = S.cal[b.of]; if (!b) return; var t = E.describeBlock(S, b).type || 'other'; by[t] = (by[t] || 0) + 1; if (b.sec) sec++; });
    S.alloc8 = S.alloc8 || []; S.alloc8.push({ w: S.week, by: by, free: free, sec: sec });
    (S.backlog || []).forEach(function (x) { if (x.due <= S.week && x.kind !== 'support' && x.kind !== 'union') { S.lapse8 = S.lapse8 || []; S.lapse8.push({ w: S.week, kind: x.kind, pid: x.pid }); } });
    S.autoJ8 = true;
    try { return endWeek88.apply(this, arguments); } finally { S.autoJ8 = false; }
  };
  E.LAPSE_EN = { req1on1: ['1:1 request', '1:1 requests'], pay: ['pay question', 'pay questions'], conflict: ['conflict', 'conflicts'], grievance: ['complaint', 'complaints'], retention: ['resignation', 'resignations'], probation: ['probation review', 'probation reviews'], payroll: ['payroll run', 'payroll runs'] };
  function med(a) { if (!a.length) return null; a = a.slice().sort(function (x, y) { return x - y; }); var m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  E.REPORT_MIN = { weeks: 5, full: 12, map: 5, pace: 8, paceKind: 3, who: 6, time: 3 };
  /* the report covers what counts: in an assessment, up to the moment the clock ran out */
  E.report8 = function (S) {
    var A = S.assess, cut = A && A.end ? A.end : null, M = E.REPORT_MIN;
    var H = (S.history || []).slice(0, cut ? cut.h : undefined), weeks = H.length, lastW = cut ? cut.week : S.week;
    var J = (S.journal || []).slice(0, cut ? cut.j : undefined).filter(function (j) { return !j.auto && j.k !== 'Your week' || /preset|Secretary/i.test(j.x); });
    var HD = (S.hd8 || []).filter(function (x) { return x.w < lastW || (x.w === lastW && (!cut || x.d <= cut.d)); });
    var feed = (S.feed || []).filter(function (f) { return !cut || f.n <= cut.n; });
    var level = weeks < M.weeks ? 'none' : weeks < M.full ? 'early' : 'full';
    var out = { level: level, weeks: weeks, lastW: lastW, len: E.lenOf(S), cut: cut ? { week: cut.week, day: cut.day, why: cut.why } : null,
      mode: A ? A.min + '-minute assessment' : E.lenOf(S) === 12 ? '12-week game' : '1-year game', kinds: E.JKINDS.slice() };
    /* real time */
    var rt = S.rt8 || {}, rtTot = 0; Object.keys(rt).forEach(function (w) { if (+w <= lastW) rtTot += rt[w]; });
    out.realMs = A ? (cut ? cut.used : A.used) : rtTot;
    out.opens = A ? A.opens || 0 : null;
    /* decisions */
    var you = J.length, up = J.filter(function (j) { return j.up; }).length, heads = HD.length, sat = HD.filter(function (x) { return x.sat; }).length;
    var tks = J.filter(function (j) { return j.tk != null; }).map(function (j) { return j.tk; }), waits = J.map(E.jWait).filter(function (g) { return g != null; });
    out.counts = { you: you, up: up, heads: heads, sat: sat, timed: tks.length };
    out.big = [
      { k: 'you', v: you, label: 'decisions you made' },
      { k: 'heads', v: heads, label: 'decided by your heads', sub: up ? up + ' passed up to you' : '' },
      { k: 'median', v: tks.length ? Math.round(med(tks)) : null, unit: 's', label: 'median time to decide', sub: tks.length + ' timed' },
      { k: 'wait', v: waits.length ? med(waits) : null, unit: 'days', label: 'median wait before you decided', sub: 'game days' }
    ];
    /* the map: weeks across, kinds down; a dot per decision, sized by time on screen, coloured by who decided */
    var dots = J.map(function (j) { return { w: j.w, k: j.k, who: j.up ? 'up' : 'you', s: j.tk, x: j.x }; }).concat(HD.map(function (x) { return { w: x.w, k: x.k, who: 'head', s: null, x: (S.people[x.head] ? first(S.people[x.head].name) + ': ' : '') + x.what }; }));
    out.map = { ok: dots.length >= M.map, weeks: lastW, dots: dots, kinds: E.JKINDS.filter(function (k) { return dots.some(function (d) { return d.k === k; }); }) };
    /* pace by kind */
    var pace = E.JKINDS.map(function (k) { var a = J.filter(function (j) { return j.k === k && j.tk != null; }).map(function (j) { return j.tk; }); return { k: k, n: a.length, med: a.length ? med(a) : null }; }).filter(function (x) { return x.n >= M.paceKind; });
    out.pace = { ok: tks.length >= M.pace && pace.length > 0, rows: pace, n: tks.length };
    /* who decided, week by week */
    var byW = []; for (var w = 1; w <= lastW; w++) { byW.push({ w: w, you: J.filter(function (j) { return j.w === w && !j.up; }).length, up: J.filter(function (j) { return j.w === w && j.up; }).length, head: HD.filter(function (x) { return x.w === w; }).length }); }
    out.who = { ok: you + heads >= M.who && byW.filter(function (x) { return x.you + x.up + x.head > 0; }).length >= 3, weeks: byW, share: heads + you ? pct(heads, heads + you) : 0 };
    /* where your week went */
    var AL = (S.alloc8 || []).filter(function (a) { return a.w <= lastW && (!cut || a.w < cut.week || cut.why === 'done'); }), tot = {}, all = 0, secN = 0;
    AL.forEach(function (a) { for (var t in a.by) { tot[t] = (tot[t] || 0) + a.by[t]; all += a.by[t]; } secN += a.sec; });
    out.time = { ok: AL.length >= M.time, weeks: AL, total: tot, blocks: all, free: AL.reduce(function (s, a) { return s + a.free; }, 0), sec: secN, types: Object.keys(tot).sort(function (a, b) { return tot[b] - tot[a]; }) };
    /* people movements */
    var mv = feed.filter(function (f) { return f.t === 'move' && f.mv; }).map(function (f) { return f.mv; }), cnt = {};
    mv.forEach(function (m) { cnt[m.k] = (cnt[m.k] || 0) + 1; });
    var talks = 0, kept = 0;
    mv.forEach(function (m) { if (m.k === 'leave' || m.k === 'stay') { var t = (m.did || []).filter(function (x) { return /retention talk/.test(x.what); }).length; talks += t; if (m.k === 'stay' && t) kept++; } });
    var quits = mv.filter(function (m) { return m.k === 'leave'; }), under = quits.filter(function (m) { return (m.why || []).some(function (x) { return /under market/.test(x); }); }).length;
    var lg = mv.filter(function (m) { return m.k === 'letgo'; }), unpaid = lg.filter(function (m) { return m.owed && !m.paid && !m.mis; });
    var claims = (S.claims || []).filter(function (c) { return c.done && c.at <= lastW && unpaid.some(function (m) { return m.pid === c.pid; }); });
    out.people = { moves: mv, count: cnt, talks: talks, kept: kept, quits: quits.length, underPaid: under, letgo: lg.length, unpaid: unpaid.length, claims: claims.length, claimAmt: claims.reduce(function (s, c) { return s + c.amt; }, 0) };
    /* issues that ran past their date */
    var LP = (S.lapse8 || []).filter(function (x) { return x.w <= lastW; }), lk = {}; LP.forEach(function (x) { lk[x.kind] = (lk[x.kind] || 0) + 1; });
    out.lapse = { n: LP.length, kinds: lk };
    /* money and the objective, at the cut */
    var h0 = (S.history || [])[0], hl = H[H.length - 1];
    out.money = { cashStart: h0 ? h0.cash - (h0.rev - h0.cost) : S.cash, cash: hl ? hl.cash : S.cash, bestMonth: (S.months || []).filter(function (m) { return m.m * 4 <= lastW; }).reduce(function (b, m) { return Math.max(b, m.rev); }, 0), head: hl ? hl.head : E.people(S).length - 1 };
    out.objective = cut && cut.obj ? cut.obj : E.objective(S);
    /* highlights: plain facts; a consequence only where the game itself links the two */
    var hl8 = [];
    if (you) hl8.push(you + ' decisions in ' + Math.max(1, weeks) + ' week' + (weeks === 1 ? '' : 's') + ': ' + (Math.round(you / Math.max(1, weeks) * 10) / 10) + ' a week.');
    if (heads + you >= M.who) hl8.push('Your heads decided ' + heads + ' of ' + (heads + you) + ' (' + out.who.share + '%). ' + (up ? up + ' issue' + (up === 1 ? ' was' : 's were') + ' passed up to you.' : 'None was passed up to you.') + (sat ? ' ' + sat + ' sat with a head and came back later.' : ''));
    if (out.pace.ok && pace.length >= 2) { var ps = pace.slice().sort(function (a, b) { return a.med - b.med; }); hl8.push('Median time to decide: ' + ps[0].k + ' ' + Math.round(ps[0].med) + ' s, ' + ps[ps.length - 1].k + ' ' + Math.round(ps[ps.length - 1].med) + ' s.'); }
    if (LP.length) hl8.push(LP.length + ' issue' + (LP.length === 1 ? '' : 's') + ' ran past the due week (' + Object.keys(lk).sort(function (a, b) { return lk[b] - lk[a]; }).map(function (k) { var nm = E.LAPSE_EN[k] || [k, k]; return (lk[k] === 1 ? nm[0] : nm[1]) + ' ' + lk[k]; }).join(', ') + '). In this game each one lowers that person\'s morale or trust in you.');
    if (quits.length) hl8.push(quits.length + ' resigned and left. Paid more than 5% under market when they resigned: ' + under + ' of ' + quits.length + '. In this game, pay under market raises the chance of resigning.');
    if (talks) hl8.push(talks + ' retention talk' + (talks === 1 ? '' : 's') + ' held; ' + kept + ' person' + (kept === 1 ? '' : 's') + ' stayed after one.');
    if (lg.length) hl8.push(lg.length + ' let go: ' + (lg.length - unpaid.length) + ' paid what the law says' + (unpaid.length ? ', ' + unpaid.length + ' not paid; ' + claims.length + ' labour complaint' + (claims.length === 1 ? '' : 's') + ' followed' + (claims.length ? ' (' + money(out.people.claimAmt) + ' ordered)' : '') : '') + '.');
    if (out.time.ok && all) { var tt = out.time.types.slice(0, 3).map(function (t) { return pct(tot[t], all) + '% ' + ((D.BLOCK_TYPES[t] || {}).en || t).toLowerCase(); }); hl8.push('Your booked blocks: ' + tt.join(', ') + '. ' + out.time.free + ' blocks left free.' + (secN ? ' The Secretary booked ' + secN + ' (' + pct(secN, all) + '%).' : '')); }
    out.highlights = hl8;
    return out;
  };

  /*V8-RULES*/

  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
