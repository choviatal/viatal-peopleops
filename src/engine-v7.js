/* People Ops v0.7 - simulation engine, part 8: lead through others. No DOM in here.
   Each block below is one item of the v0.7 scope (see V07-PROGRESS.md). */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = root.PO || require('./engine-core.js');
  var clamp = E.clamp, rnd = E.rnd, log = E.log, has = E.has, sk = E.sk, working = E.working, people = E.people, money = E.money;
  var posOf = E.posOf, mgrOf = E.mgrOf, deptMembers = E.deptMembers, addUnc = E.addUnc, locOf = E.locOf, holder = E.holder;
  function ceo(S) { return E.me(S); }
  function bump(p, k, v) { p[k] = clamp(p[k] + v, 0, 100); }
  function first(n) { return String(n).split(' ')[0]; }

  /* ---------- Item 2: a block says who it is with: the position for one person, the teams for several ---------- */
  var GENERIC7 = { Care: 1, Develop: 1, Hiring: 1, Organisation: 1, 'Own work': 1, 'Self-development': 1, Event: 1 };
  E.titleOf = function (S, p) { var q = p && p.pos ? S.pos[p.pos] : null; return p && p.id === 'ceo' ? 'CEO' : q && q.title ? q.title : ''; };
  E.blockWho = function (S, b) {
    if (!b) return '';
    if (b.t === 'interview') { var c = (S.cands || []).filter(function (x) { return x.id === b.cid; })[0], q = c ? S.pos[c.forPos] : null; return q ? 'for ' + q.title : ''; }
    var ids = E.blockPeople(S, b); if (!ids.length) return '';
    if (ids.length === 1) return E.titleOf(S, S.people[ids[0]]);
    var ds = []; ids.forEach(function (id) { var p = S.people[id], d = p && p.dept ? E.unit(S, p.dept).en : null; if (d && ds.indexOf(d) < 0) ds.push(d); });
    return ds.length > 2 ? ds.slice(0, 2).join(', ') + ' +' + (ds.length - 2) : ds.join(', ');
  };
  var describe72 = E.describeBlock;
  E.describeBlock = function (S, b) {
    var r = describe72(S, b); if (!b || !r || b.t === 'cont') return r;
    var who = E.blockWho(S, b); if (!who) return r;
    var o = {}; for (var k in r) o[k] = r[k];
    o.sub = GENERIC7[r.sub] || /^\d+ people$/.test(r.sub || '') ? who : who + ' · ' + r.sub;
    return o;
  };

  /* ---------- Item 4: waiting work lands on the delivery team as hours, so the workload map and the bottleneck agree ---------- */
  E.WAIT_OK = 3;           /* weeks of signed work a delivery team carries as a normal queue */
  E.WAIT_ALARM = 4;        /* the weekly report calls it a bottleneck above this, and only while it grows */
  E.pressureHrs = function (S, p) {
    if (!p || E.isMe(S, p) || p.dept !== 'delivery' || !working(p)) return 0;
    var ww = E.waitWeeks ? E.waitWeeks(S) : 0; if (ww <= E.WAIT_OK) return 0;
    var q = posOf(S, p), h = Math.min(9, (ww - E.WAIT_OK) * 3);
    return q && q.isMgr ? h * .5 : h;
  };
  var loadOf74 = E.loadOf;
  E.loadOf = function (S, p) { return loadOf74(S, p) + E.pressureHrs(S, p) / 40; };
  /* people who push harder get some of it done: half of the extra hours turn into delivery */
  var capF74 = E.capF;
  E.capF = function (S) {
    var f = capF74 ? capF74(S) : 1, ds = deptMembers(S, 'delivery').filter(function (p) { return working(p) && p.status !== 'gone'; });
    if (!ds.length) return f;
    var hrs = 0; ds.forEach(function (p) { hrs += E.pressureHrs(S, p); });
    return f * (1 + hrs / ds.length / 40 * .6);
  };
  /* the queue is a bottleneck when it is long and still growing */
  E.waitAlarm = function (S, rp) {
    var H = S.history || [], cap = rp ? rp.cap : 0, wait = rp && rp.backlog != null ? rp.backlog : S.backlogTHB, at = rp ? H.map(function (x) { return x.w; }).lastIndexOf(rp.week) : H.length - 1;
    var prev = at > 0 ? H[at - 1].backlog : null;
    return !!(cap && wait > cap * E.WAIT_ALARM && (prev == null || wait > prev * 1.02));
  };

  /* ---------- Item 5: temporary seats. Fewer, weaker candidates and no benefits; the contract ends unless someone acts ---------- */
  E.TERMS = [3, 6, 12];                                   /* months */
  E.termWeeks = function (m) { return Math.round(m * 52 / 12); };
  /* Thai LPA s.118 (checked 2 Dec 2026, law firm summaries): under 120 days nothing; 120 days to under 1 year 30 days' wages; 1 to under 3 years 90 days */
  E.severanceOwed = function (S, p) { var days = Math.max(0, S.week - (p.contract ? p.contract.start : p.since || S.week)) * 7; return days < 120 ? 0 : days < 365 ? p.salary : days < 365 * 3 ? p.salary * 3 : p.salary * 6; };
  E.setTerm = function (S, posId, m) {
    var q = S.pos[posId]; if (!q || q.holder || posId === 'ceo') return { err: 'Only an open seat' };
    m = m ? +m : null; if (m && E.TERMS.indexOf(m) < 0) return { err: 'Three, six or twelve months' };
    if ((q.term || null) === m) return { ok: true, same: true };
    q.term = m;
    /* the advert changes: people who applied for the other kind of job move on; those you interviewed stay */
    S.cands = S.cands.filter(function (c) { return c.forPos !== posId || c.interviewed; });
    E.genCandidates(S, posId);
    log(S, 'people', q.title + ' is now advertised as ' + (m ? 'a ' + m + '-month contract' : 'a permanent job') + '.', { ic: 'contract' });
    return { ok: true };
  };
  var gen75 = E.genCandidates;
  E.genCandidates = function (S, posId, extra) {
    var q = S.pos[posId], before = (S.cands || []).map(function (c) { return c.id; });
    gen75(S, posId, extra);
    if (!q || !q.term) return;
    var fresh = S.cands.filter(function (c) { return c.forPos === posId && before.indexOf(c.id) < 0; });
    /* half as many apply for a contract job, and they are weaker */
    var drop = Math.floor(fresh.length / 2), gone = fresh.slice(fresh.length - drop).map(function (c) { return c.id; });
    S.cands = S.cands.filter(function (c) { return gone.indexOf(c.id) < 0; });
    fresh.filter(function (c) { return gone.indexOf(c.id) < 0; }).forEach(function (c) {
      c.term = q.term;
      for (var k in c.person.skills) { var s = c.person.skills[k]; if (s.l > 1 && rnd(S) < .5) { s.l--; if (c.claimed[k] > 1) c.claimed[k]--; } }
      c.ask = Math.round(c.ask * .95 / 500) * 500;
    });
  };
  var hire75 = E.hire;
  E.hire = function (S, cid, posId) {
    var c = S.cands.filter(function (x) { return x.id === cid; })[0], seats = c ? E.candSeats(S, c) : [], q = c ? S.pos[posId && seats.indexOf(posId) >= 0 ? posId : seats[0]] : null, term = q && q.term;
    var r = hire75(S, cid, posId);
    if (r && r.ok && term) { var p = S.people[r.pid]; p.contract = { term: term, start: S.week, end: S.week + E.termWeeks(term) }; log(S, 'people', p.name + ' is on a ' + term + '-month contract: it ends in week ' + p.contract.end + '.', { ic: 'contract', pid: p.id }); }
    return r;
  };
  var addPos75 = E.addPosition;
  E.addPosition = function (S, tpl, mgr, term) {
    var r = addPos75(S, tpl, mgr); if (r && r.ok && term) { S.pos[r.id].term = null; E.setTerm(S, r.id, term); }
    return r;
  };
  /* benefits are for permanent staff */
  function permStaff(S) { return people(S).filter(function (p) { return !p.contract; }); }
  E.benefitCost = function (S) {
    var ps = permStaff(S), n = ps.length, pay = 0, t = 0; ps.forEach(function (p) { pay += p.salary; });
    D.BENEFITS.forEach(function (b) { var L = b.levels[E.ben(S, b.id)] || b.levels[0]; t += (L.head || 0) * n + (L.pct || 0) * pay; });
    return Math.round(t);
  };
  E.benefitCostOf = function (S, id, lvl) {
    var b = D.BENEFIT[id], L = b.levels[lvl] || b.levels[0], ps = permStaff(S), pay = 0; ps.forEach(function (p) { pay += p.salary; });
    return Math.round((L.head || 0) * ps.length + (L.pct || 0) * pay);
  };
  /* who in HR keeps track of dates: their Planning & Organising */
  function hrPlanner(S) { var best = 0; deptMembers(S, 'hr').forEach(function (p) { if (working(p) && p.status !== 'gone') best = Math.max(best, sk(p, 'pln')); }); return best; }
  E.contractWeek = function (S) {
    people(S).forEach(function (p) {
      var c = p.contract; if (!c || p.status === 'gone' || E.isMe(S, p)) return;
      if (!c.reminded && !c.asked && S.week >= c.end - 4 && S.week < c.end) {
        c.asked = true; var L = hrPlanner(S);
        if (L >= 3 || (L === 2 && rnd(S) < .5)) { c.reminded = S.week; E.pushBacklog(S, { kind: 'support', what: 'contract', step: 'remind', pid: p.id, due: c.end }); log(S, 'people', 'HR reminds you: ' + p.name + '\'s contract ends in week ' + c.end + '.', { ic: 'contract', pid: p.id }); }
      }
      if (S.week >= c.end) E.contractEnd(S, p, c.plan || null);
    });
  };
  /* the end of a contract: it ends, and you choose whether to pay severance (a plan made earlier is followed) */
  E.contractEnd = function (S, p, plan) {
    var owed = E.severanceOwed(S, p);
    S.backlog = S.backlog.filter(function (x) { return !(x.what === 'contract' && x.pid === p.id); });
    log(S, 'people', p.name + '\'s ' + p.contract.term + '-month contract has ended. ' + (owed ? 'Severance under the law: ' + money(owed) + '.' : 'They worked under 120 days: no severance is due.'), { ic: 'door', pid: p.id });
    p.contract.ended = S.week; E.depart(S, p, 'contract'); E.refreshLoads(S);
    if (plan === 'endPay' || plan === 'endNo') { E.settleSeverance(S, p, plan === 'endPay'); return; }
    E.pushBacklog(S, { kind: 'support', what: 'contract', step: 'ended', pid: p.id, owed: owed, due: S.week + 2 });
  };
  E.settleSeverance = function (S, p, pay) {
    var owed = E.severanceOwed(S, p), mates = deptMembers(S, p.dept).filter(function (m) { return working(m) && m.status !== 'gone'; });
    if (pay) {
      var amt = owed || Math.round(p.salary * .5);
      S.cash -= amt; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + amt;
      if (!owed) mates.forEach(function (m) { bump(m, 'morale', 1); });
      log(S, 'people', 'You pay ' + p.name + ' ' + money(amt) + (owed ? ' severance.' : ' as a thank-you: none was due. The team notices.'), { ic: 'money', pid: p.id });
      return { ok: true, msg: 'Paid ' + money(amt) + '.' };
    }
    if (!owed) { log(S, 'people', p.name + ' leaves at the end of the contract. Nothing was due.', { ic: 'door', pid: p.id }); return { ok: true, msg: 'Nothing was due.' }; }
    mates.forEach(function (m) { bump(m, 'morale', -2); bump(m, 'trustCeo', -3); });
    S.meters.compliance = clamp(S.meters.compliance + 6, 0, 100);
    if (rnd(S) < .6) { S.claims = S.claims || []; S.claims.push({ pid: p.id, at: S.week + 2 + Math.floor(rnd(S) * 3), amt: Math.round(owed * 1.15) }); }
    log(S, 'bad', 'You do not pay ' + p.name + ' severance. The law says ' + money(owed) + ' is due; the team talks about it.', { ic: 'scale', pid: p.id });
    return { ok: true, msg: 'Not paid. They may complain to the labour office.' };
  };
  /* a labour complaint: the labour office orders the severance plus interest, and the inspection raises compliance risk */
  E.claimWeek = function (S) {
    (S.claims || []).forEach(function (cl) {
      if (cl.done || S.week < cl.at) return; cl.done = true; var p = S.people[cl.pid];
      S.cash -= cl.amt; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + cl.amt; S.meters.compliance = clamp(S.meters.compliance + 8, 0, 100); addUnc(S, 3);
      log(S, 'bad', (p ? p.name : 'A former employee') + ' complained to the labour office. You are ordered to pay ' + money(cl.amt) + ' (severance plus interest), and the inspectors look closer.', { ic: 'scale' });
    });
  };
  E.decideContract = function (S, id, ans) {
    var x = S.backlog.filter(function (y) { return y.id === id && y.what === 'contract'; })[0]; if (!x) return { err: 'Already decided' };
    var p = S.people[x.pid]; if (!p) return { err: 'Not available' };
    if (x.step === 'remind') {
      if (!p.contract || p.status === 'gone') return { err: 'Already ended' };
      S.backlog = S.backlog.filter(function (y) { return y !== x; });
      if (ans === 'renew') { p.contract.end += E.termWeeks(p.contract.term); p.contract.asked = false; p.contract.reminded = null; log(S, 'people', 'You renew ' + p.name + '\'s contract to week ' + p.contract.end + '.', { ic: 'contract', pid: p.id }); return { ok: true, msg: 'Renewed to week ' + p.contract.end + '.' }; }
      if (ans === 'perm') { var c = p.contract; p.contract = null; p.perm = { from: S.week, start: c.start }; bump(p, 'morale', 6); bump(p, 'trustCeo', 4); log(S, 'people', p.name + ' is now permanent.', { ic: 'contract', pid: p.id }); return { ok: true, msg: first(p.name) + ' is permanent.' }; }
      if (ans === 'endPay' || ans === 'endNo') { p.contract.plan = ans; log(S, 'people', p.name + '\'s contract will end in week ' + p.contract.end + (ans === 'endPay' ? ', with severance.' : ', without severance.'), { ic: 'contract', pid: p.id }); return { ok: true, msg: 'It ends in week ' + p.contract.end + '.' }; }
      return { err: 'Pick one' };
    }
    if (ans !== 'pay' && ans !== 'nopay') return { err: 'Pick one' };
    S.backlog = S.backlog.filter(function (y) { return y !== x; });
    return E.settleSeverance(S, p, ans === 'pay');
  };
  var decide75 = E.decide;
  E.decide = function (S, id, yes) {
    var x = S.backlog.filter(function (y) { return y.id === id; })[0];
    if (x && x.what === 'contract') return E.decideContract(S, id, x.step === 'remind' ? (yes === 2 ? 'perm' : yes ? 'renew' : 'endPay') : (yes ? 'pay' : 'nopay'));
    return decide75(S, id, yes);
  };
  var bt75 = E.backlogTitle;
  E.backlogTitle = function (S, x) {
    if (x && x.what === 'contract') { var p = S.people[x.pid], nm = p ? p.name : 'Someone'; return x.step === 'remind' ? nm + '\'s contract ends in week ' + (p && p.contract ? p.contract.end : x.due) : nm + '\'s contract has ended: severance?'; }
    return bt75(S, x);
  };
  /* an ended-contract card left unanswered counts as not paid */
  E.contractIgnored = function (S) {
    S.backlog.filter(function (x) { return x.what === 'contract' && x.step === 'ended' && S.week > x.due; }).forEach(function (x) { var p = S.people[x.pid]; S.backlog = S.backlog.filter(function (y) { return y !== x; }); if (p) E.settleSeverance(S, p, false); });
  };
  var planMore75 = E.planMore;
  E.planMore = function (S) { E.contractWeek(S); E.contractIgnored(S); E.claimWeek(S); planMore75(S); };

  /* ---------- Item 6: a Secretary runs your standing schedule and moves blocks when an event lands ---------- */
  E.secretary = function (S) { var out = null; people(S).forEach(function (p) { var q = posOf(S, p); if (!out && q && q.tpl === 'secretary' && working(p) && p.status !== 'gone') out = p; }); return out; };
  function secLevel(S) { var s = E.secretary(S); return s ? Math.max(1, sk(s, 'pln')) : 0; }
  var preset76 = E.applyPreset;
  E.applyPreset = function (S, kind, opt) { if (!E.secretary(S)) return { err: 'Presets come with a Secretary. Open the seat in Org Explorer: Add position.' }; return preset76(S, kind, opt); };
  E.boardOf = function (S) { return S.board || (S.board = { from: S.week, ones: { on: false, every: 1, topics: {} }, walks: { on: false, every: 1 }, own: { on: false } }); };
  E.setBoard = function (S, row, patch) {
    if (!E.secretary(S)) return { err: 'The schedule board comes with a Secretary' };
    var B = E.boardOf(S), r = B[row]; if (!r) return { err: 'No such row' };
    for (var k in patch) { if (k === 'topic') { if (patch.topic.v) r.topics[patch.topic.pid] = { k: patch.topic.k || 'dash', v: patch.topic.v, label: patch.topic.label || '' }; else delete r.topics[patch.topic.pid]; } else r[k] = patch[k]; }
    return { ok: true };
  };
  function dueThisWeek(S, r) { var B = E.boardOf(S); return r.on && (r.every !== 2 || (S.week - B.from) % 2 === 0); }
  /* every Monday the secretary books what the board says, around what is already there */
  E.boardWeek = function (S) {
    var sec = E.secretary(S); if (!sec || !S.board) return null;
    var L = secLevel(S), miss = L >= 3 ? 0 : L === 2 ? .1 : .25, B = S.board, put = 0, missed = [], n = { ones: 0, walks: 0, own: 0 };
    ['ones', 'walks', 'own'].forEach(function (row) {
      if (!dueThisWeek(S, B[row])) return;
      E.presetPlan(S, row, {}).items.forEach(function (x) {
        if (row === 'ones' && B.ones.topics[x.b.pid]) x.b.topic = JSON.parse(JSON.stringify(B.ones.topics[x.b.pid]));
        x.b.sec = 1;
        if (rnd(S) < miss) { missed.push(x.label); return; }
        if (E.spreadPut(S, x.b) >= 0) { put++; n[row]++; } else missed.push(x.label);
      });
    });
    if (put || missed.length) log(S, 'info', first(sec.name) + ' booked your standing week: ' + [n.ones ? n.ones + ' 1:1' + (n.ones > 1 ? 's' : '') : '', n.walks ? n.walks + ' walk' + (n.walks > 1 ? 's' : '') : '', n.own ? n.own + ' block' + (n.own > 1 ? 's' : '') + ' of own work' : ''].filter(Boolean).join(', ') + (missed.length ? '. Could not fit: ' + missed.slice(0, 3).join(', ') + (missed.length > 3 ? ' and ' + (missed.length - 3) + ' more' : '') : '') + '.', { ic: 'secretary', pid: sec.id });
    return { put: put, missed: missed };
  };
  /* when an event takes a slot, the secretary finds the block a new time later in the week */
  E.secReshuffle = function (S) {
    var sec = E.secretary(S); if (!sec || !(S.bumped || []).length) return 0;
    var L = secLevel(S), ok = L >= 3 ? 1 : L === 2 ? .7 : .4, moved = 0, keep = [];
    S.bumped.forEach(function (x) {
      if (x.tried) { keep.push(x); return; }
      x.tried = true;
      if (rnd(S) >= ok) { keep.push(x); log(S, 'info', first(sec.name) + ' did not find a new time for: ' + E.describeBlock(S, x.b).label + '.', { ic: 'secretary', pid: sec.id }); return; }
      var at = E.putFree(S, x.b, Math.max(E.minIndex(S), x.i));
      if (at < 0) { keep.push(x); log(S, 'info', 'No free time left this week for: ' + E.describeBlock(S, x.b).label + '.', { ic: 'secretary', pid: sec.id }); return; }
      moved++; log(S, 'info', first(sec.name) + ' moved ' + E.describeBlock(S, x.b).label + ' to ' + D.DAYS[Math.floor(at / 4)] + ' ' + D.SLOTS[at % 4] + '.', { ic: 'secretary', pid: sec.id });
    });
    S.bumped = keep;
    return moved;
  };
  var planMore76 = E.planMore;
  E.planMore = function (S) { planMore76(S); E.boardWeek(S); E.secReshuffle(S); };
  var runDay76 = E.runDay;
  E.runDay = function (S) { var r = runDay76(S); if (!S.over) E.secReshuffle(S); return r; };

  /* ---------- Items 7 and 8: what you know, and the management meeting where the heads report ---------- */
  function avgOf(list, f) { var s = 0; list.forEach(function (p) { s += f(p); }); return list.length ? s / list.length : 0; }
  function lastH(S) { var H = S.history || []; return H[H.length - 1] || null; }
  /* figures you see without anyone telling you: cash, revenue, costs, clients and their value, headcount, vacancies, the org chart.
     These need the right head with the right skill, or your own time: */
  E.KNOW = {
    sat: { team: 'sales', skill: 'cus', en: 'Client satisfaction', bad: -1, pct: 1, get: function (S) { return S.meters.sat; } },
    pipeline: { team: 'sales', skill: 'cus', en: 'Sales pipeline', get: function (S) { return (S.clients || []).filter(function (c) { return c.st === 'lead' || c.st === 'proposal'; }).length; } },
    wait: { team: 'delivery', skill: 'pln', en: 'Work waiting', bad: 1, get: function (S) { return E.waitWeeks ? E.waitWeeks(S) : 0; } },
    cap: { team: 'delivery', skill: 'pln', en: 'Delivery capacity', get: function (S) { var l = lastH(S); return l ? l.cap : 0; } },
    credit: { team: 'fin', skill: 'fin', en: 'Credit line', get: function (S) { return E.credit(S); } },
    compliance: { team: 'fin', skill: 'fin', en: 'Compliance risk', bad: 1, pct: 1, get: function (S) { return S.meters.compliance; } },
    morale: { team: 'hr', skill: 'int', en: 'Morale', bad: -1, pct: 1, get: function (S) { return E.summary(S).morale; } },
    stress: { team: 'hr', skill: 'int', en: 'Stress', bad: 1, pct: 1, get: function (S) { return E.summary(S).stress; } }
  };
  E.KNOW_HEAD = { sales: 'Head of Sales', delivery: 'Head of Delivery', fin: 'Finance head', hr: 'HR head' };
  E.knowOf = function (S, key) {
    if ((key === 'morale' || key === 'stress') && S.upgrades && S.upgrades.hris) return { v: E.KNOW[key].get(S), w: S.week, q: 'clear', src: 'hris' };
    return (S.known && S.known[key]) || null;
  };
  function setKnown(S, key, v, q, src, by) {
    var K = E.KNOW[key]; if (K.pct) v = clamp(v, 0, 100);
    S.known = S.known || {}; S.known[key] = { v: v, w: S.week, d: Math.min(S.day, 4), q: q, src: src, by: by || null };
    S.kh = S.kh || {}; var h = S.kh[key] || (S.kh[key] = []); if (h.length && h[h.length - 1].w === S.week) h[h.length - 1].v = v; else h.push({ w: S.week, v: v }); if (h.length > 60) h.shift();
    if (key === 'sat' && S.clients) { S.known.satPer = {}; S.clients.forEach(function (c) { if (c.st === 'active') S.known.satPer[c.id] = q === 'clear' ? c.sat : clamp(c.sat * (1 + (rnd(S) - .5) * .2), 0, 100); }); }
  }
  E.setKnown = setKnown;
  /* a head's figure: clear at level 3 or more; below that rough, and now and then well off.
     A krengjai head who does not trust you makes bad news look better. */
  function headFig(S, key, p) {
    var K = E.KNOW[key], tv = K.get(S), L = sk(p, K.skill), v = tv, q = L >= 3 ? 'clear' : 'rough';
    if (q === 'rough') v = tv * (1 + (rnd(S) - .5) * .24 * (rnd(S) < .25 ? 2.5 : 1));
    if (has(p, 'krengjai') && (E.jInterOf13 ? E.jInterOf13(p) : p.trustCeo) < 55 && K.bad) v = K.bad > 0 ? v * .75 : v * 1.12;
    return { v: v, q: q };
  }
  E.figText = function (key, k) {
    var v = k.v, ab = k.q === 'rough' ? 'about ' : '';
    if (key === 'sat') return 'client satisfaction ' + ab + Math.round(v);
    if (key === 'pipeline') return ab + Math.round(v) + ' deal' + (Math.round(v) === 1 ? '' : 's') + ' in the pipeline';
    if (key === 'wait') return ab + v.toFixed(1) + ' weeks of work waiting';
    if (key === 'cap') return ab + money(Math.round(v / 1000) * 1000) + ' a week of delivery';
    if (key === 'credit') return 'credit line ' + ab + money(Math.round(v / 10000) * 10000);
    if (key === 'compliance') return 'compliance risk ' + ab + Math.round(v);
    if (key === 'morale') return 'morale ' + ab + Math.round(v);
    if (key === 'stress') return 'stress ' + ab + Math.round(v);
    return key;
  };
  /* people open up to a manager they trust, who is a decent manager */
  E.teamTalks = function (S, head) {
    var ms = deptMembers(S, head.dept).filter(function (m) { return m.id !== head.id && working(m) && m.status !== 'gone'; });
    if (!ms.length) return true;
    return avgOf(ms, function (m) { return m.trustMgr; }) >= 45 && E.mgrEff(S, head) >= .22;
  };
  E.MEET_TEAMS = ['sales', 'delivery', 'fin', 'hr'];
  /* the management meeting: each head reports figures and news from their team */
  E.meeting = function (S) {
    if (S.meeting && S.meeting.w === S.week) return S.meeting;
    var rows = [];
    E.MEET_TEAMS.forEach(function (d) {
      var p = E.dirHead ? E.dirHead(S, d) : null, u = E.unit(S, d).en;
      if (!p) { rows.push({ d: d, none: true }); log(S, 'insight', 'Management meeting: nobody reports for ' + u + '. No head is in the seat.', { ic: 'meeting', meet: d }); return; }
      var figs = [];
      Object.keys(E.KNOW).forEach(function (key) { if (E.KNOW[key].team !== d) return; var f = headFig(S, key, p); setKnown(S, key, f.v, f.q, 'meeting', p.id); figs.push(E.figText(key, S.known[key])); });
      var fine = has(p, 'krengjai') && (E.jInterOf13 ? E.jInterOf13(p) : p.trustCeo) < 55, talks = E.teamTalks(S, p), news = [];
      if (talks && !fine) {
        var ms = deptMembers(S, d).filter(function (m) { return m.id !== p.id && working(m) && m.status !== 'gone'; }), ch = .25 + .1 * Math.max(sk(p, 'int'), sk(p, 'com'));
        var hid = ms.filter(function (m) { return m.traits.some(function (t) { return m.seen.indexOf(t) < 0; }); });
        if (hid.length && rnd(S) < ch) { var m = hid[Math.floor(rnd(S) * hid.length)], out = E.reveal(S, m, 1); if (out.length && out[0].id) news.push(m.name + ' is ' + D.TRAIT[out[0].id].en + '.'); m.k = clamp(m.k + .05, 0, 1); }
        var low = ms.slice().sort(function (a, b) { return a.morale - b.morale; })[0];
        if (low && low.morale < 50 && rnd(S) < ch + .2) { news.push(low.name + ' ' + (E.payGap(S, low) < -.05 ? 'feels underpaid' : E.loadOf(S, low) > 1.1 ? 'is stretched' : low.trustMgr < 45 ? 'does not get on with their manager' : 'is unsettled') + '.'); low.k = clamp(low.k + .05, 0, 1); }
        if (d === 'delivery' && E.waitAlarm && E.waitAlarm(S, S.report) && sk(p, 'pln') >= 3) news.push('Work is piling up faster than the team can deliver it.');
      }
      rows.push({ d: d, p: p.id, figs: figs, news: news, quiet: !talks, fine: fine });
      log(S, 'insight', 'Management meeting, ' + p.name + ' (' + u + '): ' + figs.join('; ') + '.' + (fine ? ' Says everything is fine.' : !talks ? ' Nothing about the team: people do not open up to them.' : news.length ? ' ' + news.join(' ') : ''), { ic: 'meeting', pid: p.id, meet: d });
    });
    S.meeting = { w: S.week, d: Math.min(S.day, 4), rows: rows };
    return S.meeting;
  };
  var talk78 = E.talk;
  E.talk = function (S, sc) { if (sc && sc.via === 'the management meeting') E.meeting(S); return talk78(S, sc); };
  /* what you see with your own eyes: a walk in Delivery shows the queue; your client time shows the clients; your bank time shows the credit line */
  function seeYourself(S, b) {
    function own(key, v, q) { var k = S.known && S.known[key]; if (!k || k.w < S.week || k.src === 'you') setKnown(S, key, v, q, 'you'); }
    if (b.t === 'walk' && b.dept) {
      if (b.dept === 'delivery') { own('wait', E.KNOW.wait.get(S), 'clear'); own('cap', E.KNOW.cap.get(S), 'clear'); }
      var team = deptMembers(S, b.dept).filter(function (m) { return working(m) && m.status !== 'gone'; });
      if (team.length) { own('morale', avgOf(team, function (m) { return m.morale; }), 'rough'); own('stress', avgOf(team, function (m) { return m.stress; }), 'rough'); }
    }
    if (b.t === 'own' && b.task === 'clients') { own('sat', E.KNOW.sat.get(S), 'clear'); own('pipeline', E.KNOW.pipeline.get(S), 'clear'); }
    if (b.t === 'own' && b.task === 'bank') own('credit', E.KNOW.credit.get(S), 'clear');
  }
  var runDay78 = E.runDay;
  E.runDay = function (S) {
    var d = Math.min(S.day, 4), today = S.phase === 'run' || S.day < 5 ? S.cal.slice(d * 4, d * 4 + 4).filter(function (b) { return b && b.t !== 'cont' && b.t !== 'event'; }) : [];
    var r = runDay78(S);
    if (!S.over) today.forEach(function (b) { seeYourself(S, b); });
    return r;
  };

  /* ---------- Item 9: heads handle what comes up in their own team; what reaches you depends on the policy, their judgement and their traits ---------- */
  var DELEG = { req1on1: 1, pay: 1, conflict: 1, grievance: 1, probation: 1, retention: 1, case: 1, train: 1, fix: 1 };
  /* the head of the person's team (never the person themselves, never you) */
  E.ownerHead = function (S, pid) {
    var p = S.people[pid]; if (!p || E.isMe(S, p) || !p.dept) return null;
    var h = E.dirHead ? E.dirHead(S, p.dept) : null;
    return h && h.id !== p.id && working(h) && h.status === 'active' ? h : null;
  };
  /* the chance a head passes it up to you */
  E.escalateP = function (S, h) {
    var ap = E.pol(S, locOf(S, h), 'approvals'), L = sk(h, 'dec');
    var p = (ap === 2 ? .7 : ap === 1 ? .3 : .15) + (L <= 1 ? .55 : L === 2 ? .25 : L === 3 ? 0 : L === 4 ? -.08 : -.12);
    if (has(h, 'krengjai')) p += .25; if (has(h, 'meticulous')) p += .1; if (has(h, 'ego')) p -= .2; if (has(h, 'gogetter')) p -= .1;
    return clamp(p, .05, 1);
  };
  var CASE_PICK = { offer: function (S, x) { return E.payGap(S, S.people[x.pid]) < -.05 ? 'counter' : 'talk'; }, credit: 'private', family: 'approve', breakdown: 'home', praise: 'private', leak: 'explain', hidden: 'own', side: 'talk', tone: 'coach', merit: 'half' };
  function kindOf(x) { return x.kind === 'support' ? (x.what === 'case' || x.what === 'train' ? x.what : null) : DELEG[x.kind] ? x.kind : null; }
  /* what the head does with it: a good call on success, a poor one on failure */
  function handle(S, x, h, k) {
    var p = S.people[x.pid], ok = rnd(S) < .4 + .6 * E.mgrEff(S, h), nm = p ? p.name : 'someone', hn = first(h.name), t = '';
    if (k === 'case') { var c = E.CASES[x.ev], pick = CASE_PICK[x.ev]; pick = typeof pick === 'function' ? pick(S, x) : pick; E.decideCase(S, x.id, ok ? pick : c.ch[2].id); t = hn + ' dealt with it: ' + E.caseTitle(S, x).toLowerCase(); }
    else if (k === 'train') { var cheap = (x.cost || 0) <= 20000 && S.cash > 1200000; E.decideTrain(S, x.id, ok ? (cheap ? 'approve' : 'coach') : 'decline'); t = hn + (ok ? (cheap ? ' approved ' : ' offered coaching for ') : ' turned down ') + nm + '\'s training request'; }
    else {
      S.backlog = S.backlog.filter(function (y) { return y !== x; });
      if (!p || !working(p)) return '';
      if (k === 'req1on1') { bump(p, 'trustMgr', ok ? 5 : -2); bump(p, 'morale', ok ? 1.5 : -2); if (!ok) bump(p, 'trustCeo', -2); t = hn + ' held the 1:1 ' + nm + ' asked you for' + (ok ? '' : '. It did not land'); }
      else if (k === 'pay') { if (ok) { bump(p, 'morale', 2); p.flight = Math.max(0, (p.flight || 0) - .01); } else { bump(p, 'morale', -4); p.flight = (p.flight || 0) + .015; } t = hn + ' talked pay with ' + nm + (ok ? ' and promised a review' : '. ' + first(nm) + ' left unhappy'); }
      else if (k === 'conflict') { var q2 = S.people[x.pid2]; if (q2) E.addTie(S, p.id, q2.id, ok ? 8 : -4); t = hn + ' stepped into the conflict between ' + nm + ' and ' + (q2 ? q2.name : 'a colleague') + (ok ? '. It has calmed down' : '. It did not help'); }
      else if (k === 'grievance') { bump(p, 'morale', ok ? 3 : -5); S.meters.compliance = clamp(S.meters.compliance + (ok ? -1 : 1), 0, 100); t = hn + ' looked into ' + nm + '\'s complaint' + (ok ? '' : ', badly'); }
      else if (k === 'probation') { p.k = clamp(p.k + .05, 0, 1); t = hn + ' held ' + nm + '\'s probation review'; }
      else if (k === 'retention') { if (ok && rnd(S) < .6) { p.status = 'active'; p.flight = 0; p.leaveAt = null; bump(p, 'morale', 4); t = hn + ' talked ' + nm + ' into staying'; } else { t = hn + ' could not keep ' + nm + ': they leave'; E.depart(S, p, 'resigned'); } }
    }
    return t;
  }
  /* Big ego heads now and then sit on a problem: it is gone from your desk, and it comes back worse */
  function sitOn(S, x, h, k) {
    var p = S.people[x.pid]; S.backlog = S.backlog.filter(function (y) { return y !== x; });
    if (p && working(p)) { bump(p, 'morale', -6); bump(p, 'trustMgr', -6); p.flight = (p.flight || 0) + .02; }
    S.sat7 = S.sat7 || []; S.sat7.push({ at: S.week + 2, x: first(h.name) + ' sat on ' + (p ? p.name + '\'s ' : 'a ') + ({ req1on1: '1:1 request', pay: 'pay question', conflict: 'conflict', grievance: 'complaint', probation: 'probation review', retention: 'resignation', case: 'problem', train: 'training request' }[k] || 'issue') + ' and never told you. It has got worse.', pid: h.id });
  }
  E.satWeek = function (S) { (S.sat7 || []).forEach(function (s) { if (!s.done && S.week >= s.at) { s.done = true; log(S, 'bad', s.x, { ic: 'warn', pid: s.pid }); } }); };
  E.delegateWeek = function (S) {
    if (E.NO_DELEG) return null;
    var rec = { w: S.week, heads: 0, you: 0, lines: [] }; S.noJot = true;
    try {
      S.backlog.slice().forEach(function (x) {
        if (x.tri) return; x.tri = S.week;
        var k = kindOf(x); if (!k) return;
        var h = E.ownerHead(S, x.pid); if (!h || x.pid2 === h.id) return;
        if (rnd(S) < E.escalateP(S, h)) { x.esc = h.id; rec.you++; return; }
        if (has(h, 'ego') && rnd(S) < .3) { sitOn(S, x, h, k); rec.heads++; return; }
        var t = handle(S, x, h, k); rec.heads++; if (t) rec.lines.push(t);
      });
      /* problems from the log: the head hands them to someone in the team */
      S.feed.forEach(function (e) {
        if (e.tri7 || !E.fixable(S, e) || E.fixPending(S, e.n)) return; e.tri7 = 1;
        var pid = e.pid, d = pid && S.people[pid] ? S.people[pid].dept : null;
        if (!d) E.unitOrder(S).forEach(function (u) { if (!d && e.x.indexOf(E.unit(S, u).en + ':') === 0) d = u; });
        if (!d && /^Clients are waiting too long/.test(e.x)) d = 'delivery';
        var h = d && E.dirHead ? E.dirHead(S, d) : null; if (!h || !working(h)) return;
        if (rnd(S) < E.escalateP(S, h)) { e.esc = h.id; rec.you++; return; }
        var team = deptMembers(S, d).filter(function (m) { return working(m) && m.status === 'active' && !E.isMe(S, m); }).sort(function (a, b) { return E.loadOf(S, a) - E.loadOf(S, b); }), who = team[0] || h;
        if (E.fixAssign(S, e.n, who.id).ok) rec.heads++;
      });
      /* someone close to burnout: the head lightens their week before it reaches you */
      people(S).forEach(function (p) {
        if (E.isMe(S, p) || !working(p) || p.stress <= 80 || p.burn7 === S.week) return;
        var h = E.ownerHead(S, p.id); if (!h) return;
        p.burn7 = S.week;
        if (rnd(S) < E.escalateP(S, h)) { rec.you++; return; }
        var ok = rnd(S) < .4 + .6 * E.mgrEff(S, h); p.stress = clamp(p.stress - (ok ? 14 : 5), 0, 100); if (ok) bump(p, 'trustMgr', 3);
        rec.heads++; rec.lines.push(first(h.name) + (ok ? ' gave ' + p.name + ' a lighter week' : ' tried to ease ' + p.name + '\'s week'));
      });
    } finally { delete S.noJot; }
    if (rec.lines.length) log(S, 'team', 'Your heads handled ' + rec.lines.length + ' thing' + (rec.lines.length > 1 ? 's' : '') + ' this week: ' + rec.lines.slice(0, 4).join('; ') + (rec.lines.length > 4 ? '; and ' + (rec.lines.length - 4) + ' more' : '') + '.', { ic: 'people' });
    S.deleg = S.deleg || []; S.deleg.push({ w: rec.w, heads: rec.heads, you: rec.you }); if (S.deleg.length > 60) S.deleg.shift();
    return rec;
  };
  var bt79 = E.backlogTitle;
  E.backlogTitle = function (S, x) { var t = bt79(S, x), h = x && x.esc ? S.people[x.esc] : null; return h ? t + ' (passed up by ' + first(h.name) + ')' : t; };
  var planMore79 = E.planMore;
  E.planMore = function (S) { planMore79(S); E.delegateWeek(S); E.satWeek(S); };

  /* ---------- Item 10: how much your heads carry, and the objective "Runs without you" ---------- */
  E.handledShare = function (S, n) {
    var d = (S.deleg || []).slice(-(n || 4)), h = 0, y = 0; d.forEach(function (x) { h += x.heads; y += x.you; });
    return h + y ? { share: h / (h + y), heads: h, you: y, weeks: d.length } : null;
  };
  /* a quiet week: the heads carried at least 3 in 4, nothing on your desk is overdue, and the week made a profit */
  E.quietWeek = function (S) {
    var d = (S.deleg || [])[(S.deleg || []).length - 1], l = (S.history || [])[S.history.length - 1]; if (!d || !l) return null;
    var tot = d.heads + d.you, share = tot ? d.heads / tot : 1, overdue = S.backlog.some(function (x) { return x.due < S.week; });
    var q = share >= .75 && !overdue && l.rev - l.cost >= 0;
    S.quiet = S.quiet || { streak: 0, best: 0 }; S.quiet.streak = q ? S.quiet.streak + 1 : 0; S.quiet.best = Math.max(S.quiet.best, S.quiet.streak); S.quiet.last = { w: S.week - 1, q: q, share: share, overdue: overdue, profit: l.rev - l.cost };
    return q;
  };
  var planMore710 = E.planMore;
  E.planMore = function (S) { planMore710(S); if (S.week > 1) E.quietWeek(S); };
  var objective710 = E.objective;
  E.objective = function (S) {
    if (S.objective !== 'runs') return objective710(S);
    var o = D.OBJECTIVE.runs, Q = S.quiet || { streak: 0, best: 0 }, hs = E.handledShare(S, 4), met = Q.best >= o.goal;
    var lines = [['Quiet weeks in a row', Q.streak + ' now, best ' + Q.best + ' of ' + o.goal, met], ['Your heads carry', hs ? Math.round(hs.share * 100) + '% of the last 4 weeks (goal 75%)' : 'nothing yet', !!hs && hs.share >= .75]];
    if (Q.last) lines.push(['Last week', (Q.last.q ? 'quiet' : Q.last.overdue ? 'something was overdue on your desk' : Q.last.profit < 0 ? 'a loss' : 'too much came up to you'), Q.last.q]);
    return { id: o.id, en: o.en, th: o.th, desc: o.desc, pct: clamp(Q.best / o.goal, 0, 1), met: met, lines: lines, final: !!S.over };
  };

  /*V7-RULES*/

  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
