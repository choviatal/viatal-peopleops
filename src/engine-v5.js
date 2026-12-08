/* People Ops v0.5 - simulation engine, part 6: the v0.5 rules.
   Own work past the need, stress that costs you blocks, skip-level choices, orders to managers and "verify first",
   the interview odds, and the one list of warnings. No DOM in here. */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = root.PO || require('./engine-core.js');
  var clamp = E.clamp, rnd = E.rnd, log = E.log, has = E.has, sk = E.sk, working = E.working, people = E.people, money = E.money;
  var posOf = E.posOf, mgrOf = E.mgrOf, deptMembers = E.deptMembers, addUnc = E.addUnc, locOf = E.locOf;
  function ceo(S) { return S.people.ceo; }
  function bump(p, k, v) { p[k] = clamp(p[k] + v, 0, 100); }
  function first(n) { return String(n).split(' ')[0]; }

  /* ---------- N3: your own work past the need ---------- */
  /* v0.6 note 3: each block over the need is one roll at the reward (more blocks: a chance of a bigger one).
     Two or more over adds a risk that grows with every block. Your level in the linked skill moves both. */
  E.ownPlus = function (S, id, blocks) {
    var ct = D.CEO_TASKS.filter(function (x) { return x.id === id; })[0]; if (!ct) return null;
    var c = ceo(S), over = Math.max(0, blocks - ct.need), L = sk(c, ct.skill);
    var p = clamp(.3 + .08 * (L - 2) - (c.stress > 75 ? .06 : 0), .12, .7);
    var riskP = over >= 2 ? clamp(.18 + .14 * (over - 2) - .05 * (L - 2), .04, .75) : 0;
    return { need: ct.need, blocks: blocks, met: blocks >= ct.need, over: over, buff: over >= 1, risk: over >= 2, p: p, winP: over ? 1 - Math.pow(1 - p, over) : 0, riskP: riskP, skill: ct.skill, level: L, text: D.OWN_PLUS[id] };
  };
  E.ownExtra = function (S, res) {
    var c = ceo(S); S.ownBuff = {};
    (res || []).forEach(function (r) {
      var o = E.ownPlus(S, r.id, r.blocks); r.buff = false; r.risk = false; r.wins = 0; r.extra = !!(o && o.over);
      if (!o || !o.over) return;
      var wins = 0; for (var k = 0; k < o.over; k++) if (rnd(S) < o.p) wins++;
      r.wins = wins; r.buff = wins > 0;
      if (wins) S.ownBuff[r.id] = wins;
      var x = wins > 1 ? ' (' + wins + ' of ' + o.over + ' extra blocks paid off)' : '';
      if (!wins) log(S, 'info', 'Extra time on ' + D.OWN_SHORT[r.id] + ': nothing extra came of it this week.', { ic: 'brief' });
      else if (r.id === 'strategy') { E.unitOrder(S).forEach(function (d) { S.depts[d].align = clamp(S.depts[d].align + 1.2 * wins, 0, 100); }); if (wins > 1) S.meters.uncertainty = clamp(S.meters.uncertainty - 2 * (wins - 1), 0, 100); log(S, 'good', 'Extra strategy time: every team is clearer on the direction' + (wins > 1 ? ', and people worry less' : '') + '.' + x, { ic: 'brief' }); }
      else if (r.id === 'clients') {
        var h = S.history.slice(-4), av = 0; h.forEach(function (y) { av += y.sales; });
        var amt = Math.max(60000, Math.round((h.length ? av / h.length : 200000) * .5 / 10000) * 10000) * wins;
        S.backlogTHB += amt; r.deal = amt;
        var top = E.activeClients ? E.activeClients(S).slice().sort(function (p1, p2) { return p2.mo - p1.mo; }).slice(0, 2) : [];
        top.forEach(function (k2) { k2.sat = clamp(k2.sat + 3 * wins, 0, 100); });
        log(S, 'good', 'Your extra time with clients brought in ' + (wins > 1 ? wins + ' deals worth ' : 'a deal worth ') + money(amt) + (top.length ? ', and your biggest accounts feel looked after' : '') + '.' + x, { ic: 'brief', amt: amt });
      }
      else if (r.id === 'bank') { S.meters.bank = clamp(S.meters.bank + 4 * wins, 0, 100); log(S, 'good', 'Extra time with the bank: your credit line is now ' + money(E.credit(S)) + '.' + x, { ic: 'brief' }); }
      else if (r.id === 'mgmt') log(S, 'good', 'Extra management time: hand-offs between teams run smoother next week.' + x, { ic: 'meeting' });
      if (!o.risk || rnd(S) >= o.riskP) return;
      r.risk = true;
      if (r.id === 'strategy') { addUnc(S, 5); log(S, 'bad', 'You reworked the direction again. People are no longer sure what the plan is.', { ic: 'brief', nofix: 1 }); }
      else if (r.id === 'clients') { deptMembers(S, 'sales').forEach(function (p) { if (working(p)) bump(p, 'morale', -2.5); }); log(S, 'bad', 'Sales feel you are going around them with their clients.', { ic: 'brief', nofix: 1 }); }
      else if (r.id === 'bank') { S.meters.compliance = clamp(S.meters.compliance + 7, 0, 100); addUnc(S, 2); log(S, 'bad', 'So many bank meetings raised questions. They want a closer look at your books: compliance risk is up.', { ic: 'brief', nofix: 1 }); }
      else if (r.id === 'mgmt') { S.mgmtDrag = S.week + 1; log(S, 'bad', 'Too many management meetings: your managers lose working hours next week.', { ic: 'meeting', nofix: 1 }); }
    });
  };
  /* risk in words (v0.6 notes 3 and 10: no exact rates on screen) */
  E.riskWord = function (p) { return p <= 0 ? { word: 'No risk', cls: 'good' } : p < .15 ? { word: 'Low risk', cls: 'good' } : p < .3 ? { word: 'Some risk', cls: 'warn' } : p < .45 ? { word: 'High risk', cls: 'bad' } : { word: 'Very high risk', cls: 'bad' }; };

  /* ---------- N4: stress costs you blocks next week ---------- */
  E.usedBlocks = function (S) { var n = 0; for (var i = 0; i < 20; i++) if (S.cal[i]) n++; return n; };
  E.CAP_FREE = { event: 1, mand: 1, paycheck: 1, cont: 1 };
  E.stressCutOf = function (sd) {
    var cut = 0, i; sd = sd || [];
    for (i = 0; i < 4; i++) if (sd[i] >= 1 && sd[i + 1] >= 1) cut = Math.max(cut, 1);
    for (i = 0; i < 5; i++) if (sd[i] === 2) cut = Math.max(cut, 2);
    for (i = 0; i < 4; i++) if (sd[i] === 2 && sd[i + 1] === 2) cut = 3;
    return cut;
  };
  E.stressCut = function (S) {
    var cut = E.stressCutOf(S.wk && S.wk.sd);
    S.usableNext = 20 - cut; S.cutWhy = cut === 3 ? 'two days running in red' : cut === 2 ? 'a day in red' : cut === 1 ? 'two days running in yellow' : '';
    if (cut) log(S, 'bad', 'You ended ' + S.cutWhy + ': ' + cut + ' block' + (cut > 1 ? 's' : '') + ' fewer next week.', { ic: 'frown', nofix: 1 });
    return cut;
  };
  E.trimToCap = function (S) {
    var cap = S.usable == null ? 20 : S.usable, out = [];
    for (var i = 19; i >= 0 && E.usedBlocks(S) > cap; i--) {
      var b = S.cal[i]; if (!b) continue;
      var hd = b.t === 'cont' ? b.of : i, hb = S.cal[hd];
      if (!hb || E.CAP_FREE[hb.t]) continue;
      out.push(E.describeBlock(S, hb).label); E.rawClear(S, hd);
    }
    if (out.length) log(S, 'info', 'Worn down, you can use ' + cap + ' of 20 blocks this week. Dropped: ' + out.join(', ') + '.', { ic: 'frown' });
    return out;
  };

  /* ---------- N5: seeing people below your direct reports ---------- */
  E.skipMgrs = function (S, pids) {
    var out = []; pids = (pids || []).filter(function (x) { return x; });
    pids.forEach(function (id) { var p = S.people[id]; if (!p) return; var m = E.skipRisk(S, p); if (m && out.indexOf(m.id) < 0 && pids.indexOf(m.id) < 0) out.push(m.id); });
    return out;
  };
  E.headsUp = function (S, b) {
    var ids = [b.pid].concat(b.pids || []).filter(function (x) { return x && S.people[x] && working(S.people[x]); });
    if (!ids.length) { log(S, 'info', 'Wasted block: the manager was not around for your heads-up.'); return; }
    ids.forEach(function (id) { var m = S.people[id]; m.toldWeek = S.week; bump(m, 'trustCeo', 1); });
    log(S, 'people', 'You tell ' + ids.map(function (id) { return S.people[id].name; }).join(' and ') + ' you will be seeing their people this week. No surprises.');
  };

  /* ---------- N6: have the manager do it ---------- */
  var ORDER_WORD = { one: 'hold a 1:1 with', coffee: 'take out for coffee:', coach: 'coach', recog: 'recognise', review: 'run a performance review of', promo: 'run a promotion review of' };
  E.ORDER_KINDS = ORDER_WORD;
  E.canOrder = function (S, kind, pid) {
    var p = S.people[pid]; if (!p || !working(p)) return { err: 'That person is not around' };
    var m = mgrOf(S, p); if (!m || m.id === 'ceo') return { err: p.name + ' reports to you: this one is yours to do' };
    if (!working(m)) return { err: m.name + ' is not around this week' };
    if ((S.orders || []).some(function (o) { return o.mgr === m.id && o.week === S.week; })) return { err: 'One order per manager a week: ' + m.name + ' already has one' };
    return { ok: true, mgr: m };
  };
  E.order = function (S, kind, pid, opt) {
    if (!ORDER_WORD[kind]) return { err: 'A manager cannot do that for you' };
    var chk = E.canOrder(S, kind, pid); if (chk.err) return chk;
    var m = chk.mgr, p = S.people[pid], o = { id: 'o' + (++S.seq), kind: kind, mgr: m.id, pid: pid, week: S.week };
    if (opt) { if (opt.skill) o.skill = opt.skill; if (opt.pids) o.pids = opt.pids.slice(); }
    (S.orders = S.orders || []).push(o); E.refreshLoads(S);
    log(S, 'team', 'You ask ' + m.name + ' to ' + ORDER_WORD[kind] + ' ' + (o.pids ? o.pids.map(function (id) { return S.people[id].name; }).join(', ') : p.name) + ' this week.', { ic: 'send', pid: m.id, pid2: pid });
    return { ok: true, order: o };
  };
  E.cancelOrder = function (S, id) { S.orders = (S.orders || []).filter(function (o) { return o.id !== id; }); E.refreshLoads(S); return { ok: true }; };
  E.orderHrs = function (S, p) { var h = 0; (S.orders || []).forEach(function (o) { if (o.mgr === p.id && o.week === S.week) h += o.kind === 'coffee' || o.kind === 'review' || o.kind === 'promo' ? 3 : 2; }); return h; };
  E.orderTitle = function (S, o) {
    var m = S.people[o.mgr], names = (o.pids || [o.pid]).map(function (id) { return S.people[id] ? S.people[id].name : '?'; }).join(', ');
    return (m ? m.name : '?') + ': ' + ORDER_WORD[o.kind] + ' ' + names;
  };
  E.runOrders = function (S) {
    var list = (S.orders || []).filter(function (o) { return o.week === S.week; }); S.orders = [];
    list.forEach(function (o) {
      var m = S.people[o.mgr], t = S.people[o.pid];
      if (!m || !working(m) || !t || !working(t)) { log(S, 'info', 'The order you gave ' + (m ? m.name : 'a manager') + ' did not happen: someone was away.', { ic: 'send' }); return; }
      var eff = E.mgrEff(S, m), meta = { ic: D.BLOCK_IC[o.kind] || 'send', pid: t.id, pid2: m.id }, shade = has(m, 'politician') || has(m, 'ego'), ok = false, rate = t.lastRate == null ? 1 : t.lastRate, msg = '';
      bump(m, 'stress', 1.5);
      if (o.kind === 'one') {
        ok = rnd(S) < .4 + eff * .5 + sk(m, 'int') * .03;
        bump(t, 'trustMgr', ok ? 5 : -1); if (ok) bump(t, 'morale', 1.5); t.lastOneMgr = S.week;
        var rep;
        if (!ok) rep = 'It did not go well, and there is little to pass on.';
        else if (shade && rnd(S) < .5) rep = first(m.name) + ' reports that all is fine.';
        else { E.sawLoad(S, t); rep = first(m.name) + ' reports: ' + first(t.name) + (t.wk && t.wk.load > 1.1 ? ' is stretched.' : t.morale < 50 ? ' is low.' : t.stress > 65 ? ' is under strain.' : ' is doing fine.'); }
        msg = m.name + ' held the 1:1 with ' + t.name + ' for you. ' + rep;
      } else if (o.kind === 'coffee') {
        var grp = (o.pids || [o.pid]).map(function (id) { return S.people[id]; }).filter(working), mo = 0;
        grp.forEach(function (g, gi) { bump(g, 'morale', 1); mo += g.morale; for (var gj = gi + 1; gj < grp.length; gj++) E.addTie(S, g.id, grp[gj].id, 1.5); E.addTie(S, g.id, m.id, 1); });
        mo = grp.length ? mo / grp.length : 50;
        msg = m.name + ' took ' + grp.map(function (g) { return first(g.name); }).join(', ') + ' for coffee for you. ' + (shade && rnd(S) < .5 ? first(m.name) + ' reports that all is fine.' : first(m.name) + ' reports the mood is ' + (mo >= 62 ? 'good' : mo >= 48 ? 'mixed' : 'low') + '.');
      } else if (o.kind === 'coach') {
        var q = posOf(S, t), skl = o.skill, weak = null;
        if (!skl && q) { q.tasks.forEach(function (x) { if (!weak || sk(t, x.skill) - x.req < sk(t, weak.skill) - weak.req) weak = x; }); skl = weak && weak.skill; }
        ok = !!skl && rnd(S) < .3 + .1 * sk(m, 'coa') + eff * .3; if (ok) E.addXpTo(S, t, skl, 12 * t.potential);
        msg = skl ? m.name + ' coached ' + t.name + ' on ' + D.SKILL[skl].en + ' for you' + (ok ? '.' : '. Little of it stuck.') : m.name + ' found nothing to coach ' + t.name + ' on.';
      } else if (o.kind === 'recog') {
        var des = rate >= .8; bump(t, 'morale', 3); t.lastRecog = S.week;
        if (!des) deptMembers(S, t.dept).forEach(function (x) { if (x.id !== t.id) bump(x, 'morale', -(has(x, 'envious') ? 2 : .5)); });
        msg = m.name + ' recognised ' + t.name + ' in front of the team for you.' + (des ? '' : ' The team did not think it was earned.');
      } else if (o.kind === 'review') {
        var well = rnd(S) < .35 + eff * .4; t.k = Math.max(t.k, .5); t.observed = true;
        bump(t, 'morale', rate >= .8 ? (well ? 4 : 1.5) : (well ? 1 : -4));
        if (S.depts[t.dept]) S.depts[t.dept].align = clamp(S.depts[t.dept].align + .8, 0, 100);
        msg = m.name + ' ran the performance review of ' + t.name + ' for you: ' + Math.round(rate * 100) + '% of tasks landed last week.' + (rate < .8 && !well ? ' The conversation went badly.' : '');
        if (!E.inWindow(S, locOf(S, t))) { bump(t, 'morale', -1.5); addUnc(S, 1); msg += ' It is outside the review period, and it was read as a warning.'; }
      } else if (o.kind === 'promo') {
        var ready = E.mgrEff(S, t) >= .4 || (shade && E.tie(S, m.id, t.id) > 20);
        t.promoReview = S.week; t.mgrSeen = true;
        if (ready && !S.backlog.some(function (x) { return x.kind === 'support' && x.pid === m.id; })) {
          E.pushBacklog(S, { kind: 'support', pid: m.id, pid2: t.id, what: 'promote', due: S.week + 3 }); m.askWeek = S.week;
          msg = m.name + ' ran the promotion review of ' + t.name + ' for you and puts them forward. The request is waiting for your answer.';
        } else msg = m.name + ' ran the promotion review of ' + t.name + ' for you: ' + (ready ? 'ready' : 'not ready yet') + ', in ' + first(m.name) + '\'s view.';
      }
      if (msg) log(S, o.kind === 'coach' && ok ? 'good' : 'team', msg, meta);
    });
  };

  /* a manager asks for your backing: you can ask for the record first */
  E.verifyAsk = function (S, x) {
    if (x.verify || x.verified) return { err: 'You already asked for the record' };
    var m = S.people[x.pid], n = S.people[x.pid2];
    x.verify = S.week + 1; x.due = S.week + 3;
    log(S, 'team', x.what === 'headcount' ? 'You ask ' + (m ? m.name : 'the manager') + ' to bring the numbers on the team\'s workload before you decide.' : 'You ask ' + (m ? m.name : 'the manager') + ' to bring the record on ' + (n ? n.name : 'their nominee') + ' before you decide.', { ic: 'thumb' });
    return { ok: true, verify: true };
  };
  E.verifyWeek = function (S) {
    S.backlog.slice().forEach(function (x) {
      if (x.kind !== 'support' || !x.verify || x.verified || x.verify > S.week) return;
      if (x.what === 'headcount') { E.headcountRecord(S, x); return; }
      var m = S.people[x.pid], n = S.people[x.pid2]; if (!working(m) || !working(n)) return;
      var rate = n.lastRate == null ? 1 : n.lastRate, fav = has(m, 'politician') || has(m, 'ego');
      x.rate = rate;
      if (rate < .8 && !fav) {
        S.backlog.splice(S.backlog.indexOf(x), 1); bump(m, 'trustCeo', 1);
        log(S, 'team', m.name + ' looked at the record and withdraws the request for ' + n.name + ': ' + Math.round(rate * 100) + '% of tasks landed.', { ic: 'thumb' }); return;
      }
      x.verified = true; x.verify = 0; x.due = S.week + 3; n.k = Math.max(n.k, .6);
      log(S, 'team', m.name + ' is back with the record on ' + n.name + ': ' + Math.round(rate * 100) + '% of tasks landed. ' + first(m.name) + ' still backs ' + first(n.name) + '.', { ic: 'thumb' });
    });
  };

  /* ---------- N9: how well you read a candidate: the company's practice level plus your own skill ---------- */
  E.interviewOdds = function (S) {
    var c = ceo(S), tr = E.tierOf(S, 'tal'), base = tr === 1 ? .55 : tr === 2 ? .9 : .95, a = sk(c, 'int'), b = sk(c, 'ana');
    var bonus = Math.min(tr === 1 ? .2 : .05, .02 * (a + b));
    return { tier: tr, base: base, int: a, ana: b, bonus: bonus, acc: Math.min(.97, base + bonus), n: tr === 1 ? 1 : 2 };
  };

  /* ---------- N2: one list of warnings, each with its sign ---------- */
  var alerts0 = E.alerts;
  var AL_IC = [[/Cash runs out/, 'money'], [/Due this week/, 'clock'], [/vacant seat|new seat/, 'userplus'], [/Uncertainty/, 'mega'], [/alignment/, 'lines'], [/desks/, 'building'], [/visited/, 'pin'],
    [/burnout|sick/, 'frown'], [/Own work short/, 'brief'], [/exhausted|Worn down/, 'frown'], [/Compliance/, 'shield'], [/Strike/, 'union'], [/under market/, 'money']];
  E.alerts = function (S) {
    /* payroll has its own line in the list, so its "due" warning is not shown twice */
    var out = alerts0(S).filter(function (x) { return !(S.payrun && !S.payrun.approved && /^Due this week: Payroll/.test(x.text)); }), low = people(S).filter(function (p) { return working(p) && E.knows(S, p) && E.payGap(S, p) < -.08; });
    if (low.length) out.push({ sev: 'warn', text: (low.length === 1 ? low[0].name + ' is' : low.length + ' people are') + ' paid well under market: they will start to look around.', go: 'org', pid: low[0].id });
    if (S.usable != null && S.usable < 20) out.push({ sev: 'warn', text: 'Worn down: ' + S.usable + ' of 20 blocks usable this week.', go: 'calendar' });
    /* v0.5.1: a seat a manager asked for has no work until it is filled, so it is not a seat whose tasks fail */
    var nNew = S.order.filter(function (id) { var q = S.pos[id]; return q.relief && !q.holder && !q.tasks.length; }).length;
    if (nNew) out.forEach(function (a) {
      if (!/vacant seat/.test(a.text)) return;
      var nV = S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder; }).length - nNew;
      a.text = (nV ? nV + ' vacant seat' + (nV > 1 ? 's' : '') + ': their tasks fail every week until covered or filled. ' : '') + nNew + ' new seat' + (nNew > 1 ? 's are' : ' is') + ' open: nothing is lost while ' + (nNew > 1 ? 'they are' : 'it is') + ' empty.';
    });
    out.forEach(function (a) {
      if (a.go === 'directory') a.go = 'org';
      if (!a.ic) for (var i = 0; i < AL_IC.length; i++) if (AL_IC[i][0].test(a.text)) { a.ic = AL_IC[i][1]; break; }
      if (!a.ic) a.ic = 'warn';
    });
    return out;
  };
  /* problems still open: things to find the cause of, and things that can be put right */
  E.openProblems = function (S) {
    var d = (S.diag || []).filter(function (x) { return !x.done; }), f = S.feed.filter(function (e) { return E.fixable(S, e, true); });
    return { diag: d, fix: f, n: d.length + f.filter(function (e) { return !E.fixPending(S, e.n); }).length };
  };
  /* what waits for you: the bell counts these */
  E.waiting = function (S) {
    var al = E.alerts(S), pr = E.openProblems(S), sup = S.backlog.filter(function (x) { return x.kind === 'support'; }).length, pay = S.payrun && !S.payrun.approved && !S.payrun.checked ? 1 : 0;
    return { alerts: al, problems: pr, n: al.length + sup + pay + pr.n };
  };

  /* ---------- v0.5.1: a manager asks for another seat on the team ---------- */
  var holder = E.holder;
  function pct(x) { return Math.round(x * 100) + '%'; }
  /* how full the weeks of a manager's direct team are, in the words of the chart: heavy is over 102% of a full week, overloaded over 115%.
     "real" = half the team or more has a heavy week, or someone is overloaded, and there is no vacancy to fill first. */
  E.teamLoad = function (S, seatId) {
    var ids = E.reportsOf(S, seatId), team = ids.map(function (id) { return holder(S, id); }).filter(working), sum = 0, hot = 0, heavy = 0, top = null;
    team.forEach(function (p) { var L = E.loadOf(S, p); sum += L; if (L > 1.15) hot++; if (L > 1.02) heavy++; if (!top || L > top.L) top = { p: p, L: L }; });
    var vac = ids.filter(function (id) { return !S.pos[id].holder; }).length, avg = team.length ? sum / team.length : 0;
    return { n: team.length, avg: avg, hot: hot, heavy: heavy, vac: vac, top: top, real: team.length >= 2 && !vac && (hot >= 1 || heavy * 2 >= team.length) };
  };
  /* once a week: a stretched team's manager asks; a manager who likes a bigger team may ask anyway */
  E.headcountWeek = function (S) {
    if (S.week < 4 || S.backlog.some(function (x) { return x.kind === 'support' && x.what === 'headcount'; })) return;
    var asked = false;
    people(S).forEach(function (m) {
      var q = posOf(S, m); if (asked || !q || !q.isMgr || !working(m) || m.status !== 'active') return;
      var tl = E.teamLoad(S, q.id); if (tl.n < 2) return;
      m.hotWk = tl.real ? (m.hotWk || 0) + 1 : 0;
      if (S.week - (m.hcWeek || -99) < 12 || S.backlog.some(function (x) { return x.kind === 'support' && x.pid === m.id; })) return;
      var shade = has(m, 'ego') || has(m, 'politician') || has(m, 'gogetter');
      var chance = tl.real ? (m.hotWk >= 2 ? .4 : 0) : (shade ? .012 : .002) + (tl.avg >= 1 && !tl.vac ? .004 : 0);
      if (rnd(S) >= chance) return;
      var tq = posOf(S, tl.top.p), tpl = tq ? tq.tpl : null;
      if (!D.POS[tpl] || D.POS[tpl].mgr) { var alt = E.reportsOf(S, q.id).map(function (id) { return S.pos[id]; }).filter(function (x) { return !x.isMgr; })[0]; if (!alt) return; tpl = alt.tpl; }
      var item = { kind: 'support', what: 'headcount', pid: m.id, tpl: tpl, seat: q.id, due: S.week + 2 };
      m.hcWeek = S.week; m.askWeek = S.week; asked = true; E.pushBacklog(S, item);
      log(S, 'people', E.backlogTitle(S, item) + ': ' + first(m.name) + ' says the team cannot keep up.', { ic: 'userplus', pid: m.id });
    });
  };
  /* the seat: no work exists until someone is hired into it; then it carries the core of the role and picks up overflow */
  E.addRelief = function (S, tpl, seatId, by) {
    var key = 'x' + (++S.seq), q = E.makePosition(S, key, tpl, seatId);
    if (seatId !== 'ceo') q.dept = S.pos[seatId].dept;
    q.reliefTasks = q.tasks.filter(function (t, i) { return i % 2 === 0; }); q.tasks = [];
    q.relief = 1; q.askedBy = by || null;
    E.genCandidates(S, key);
    return q;
  };
  /* hours a filled relief seat takes off teammates who are over a full week */
  E.reliefCalc = function (S) {
    S.relief = {};
    var out = {};
    S.order.forEach(function (id) {
      var q = S.pos[id]; if (!q || !q.relief) return;
      q.reliefNow = null;
      var hp = q.holder ? S.people[q.holder] : null; if (!hp) return;
      if (q.reliefTasks) { q.tasks = q.reliefTasks; delete q.reliefTasks; }
      if (!working(hp)) return;
      var spare = Math.max(0, 38 - E.loadOf(S, hp) * 40) * (hp.ramp > 0 ? .5 : 1), given = 0, names = [];
      E.reportsOf(S, q.mgr).filter(function (x) { return x !== id; }).map(function (x) { return holder(S, x); }).filter(working)
        .map(function (p) { return { p: p, over: E.loadOf(S, p) * 40 + (out[p.id] || 0) - 38 }; }).filter(function (x) { return x.over > .5; }).sort(function (a, b) { return b.over - a.over; })
        .forEach(function (x) { var g = Math.min(x.over, spare - given); if (g <= .5) return; out[x.p.id] = (out[x.p.id] || 0) - g; given += g; names.push(x.p.name); });
      if (given > 0) { out[hp.id] = (out[hp.id] || 0) + given; q.reliefNow = { hrs: Math.round(given), names: names }; }
    });
    S.relief = out;
  };
  /* the reasons another team has to mind a seat that was not needed: each one is about themselves */
  E.sorePoints = function (S, dept, tl) {
    var out = [];
    E.unitOrder(S).forEach(function (d) {
      if (d === dept) return;
      var mem = deptMembers(S, d).filter(working); if (!mem.length) return;
      var vac = null, sum = 0, gap = 0;
      S.order.forEach(function (id) { var q = S.pos[id]; if (id !== 'ceo' && q.dept === d && !q.holder && !q.relief && S.week - q.openSince >= 2 && (!vac || q.openSince < vac.openSince)) vac = q; });
      mem.forEach(function (p) { sum += E.loadOf(S, p); gap += E.payGap(S, p); }); sum /= mem.length; gap /= mem.length;
      if (vac) out.push({ dept: d, why: 'their own ' + vac.title + ' seat has been open for ' + (S.week - vac.openSince) + ' weeks' });
      else if (sum >= tl.avg + .04 && sum >= 1) out.push({ dept: d, why: 'they carry more than the team that got it, ' + pct(sum) + ' of a full week against ' + pct(tl.avg) });
      else if (gap < -.05) out.push({ dept: d, why: 'they are paid ' + pct(-gap) + ' under the market while money goes to a new seat' });
    });
    return out;
  };
  E.headcountRecord = function (S, x) {
    var m = S.people[x.pid], mq = S.pos[x.seat]; if (!working(m) || !mq || !D.POS[x.tpl]) return;
    var tl = E.teamLoad(S, mq.id), shade = has(m, 'politician') || has(m, 'ego');
    E.reportsOf(S, mq.id).forEach(function (id) { var p = holder(S, id); if (working(p)) E.sawLoad(S, p); });
    x.load = tl.avg; x.hot = tl.hot; x.heavy = tl.heavy; x.n = tl.n; x.real = tl.real;
    if (!tl.real && !shade) {
      S.backlog.splice(S.backlog.indexOf(x), 1); bump(m, 'trustCeo', 1);
      log(S, 'team', m.name + ' went through the team\'s week and withdraws the request for another ' + D.POS[x.tpl].title + ': the team is at ' + pct(tl.avg) + ' of a full week.', { ic: 'thumb', pid: m.id }); return;
    }
    x.verified = true; x.verify = 0; x.due = S.week + 3;
    log(S, 'team', m.name + ' is back with the numbers: the team is at ' + pct(tl.avg) + ' of a full week. ' + tl.heavy + ' of ' + tl.n + ' have a heavy week, ' + tl.hot + ' overloaded.' + (tl.real ? '' : ' ' + first(m.name) + ' still wants the seat.'), { ic: 'thumb', pid: m.id });
  };
  var decide0 = E.decide;
  E.decide = function (S, id, yes) {
    var x = S.backlog.filter(function (y) { return y.id === id; })[0];
    if (!x || x.kind !== 'support' || x.what !== 'headcount') return decide0(S, id, yes);
    if (yes === 2) return E.verifyAsk(S, x);
    var m = S.people[x.pid], mq = S.pos[x.seat]; S.backlog.splice(S.backlog.indexOf(x), 1);
    if (!working(m) || !mq || !D.POS[x.tpl]) return { ok: true };
    var tl = E.teamLoad(S, mq.id), team = E.reportsOf(S, mq.id).map(function (i) { return holder(S, i); }).filter(working), un = E.unit(S, mq.dept).en, title = D.POS[x.tpl].title, meta = { ic: 'userplus', pid: m.id };
    if (!yes) {
      bump(m, 'trustCeo', -((has(m, 'ego') ? 6 : 3) + (tl.real ? 1 : -1)));
      if (tl.real) team.forEach(function (p) { bump(p, 'morale', -1.5); bump(p, 'stress', 2); });
      log(S, tl.real ? 'bad' : 'people', 'You turn down ' + m.name + '\'s request for another ' + title + '.' + (tl.real ? ' The team hears that no help is coming.' : ''), tl.real ? { ic: 'userplus', pid: m.id, nofix: 1 } : meta);
      return { ok: true, yes: false, right: !tl.real, msg: tl.real ? 'Declined. The team was counting on it.' : 'Declined.' };
    }
    var q = E.addRelief(S, x.tpl, mq.id, m.id); bump(m, 'trustCeo', 3);
    if (tl.real) {
      team.forEach(function (p) { bump(p, 'morale', 1.5); bump(p, 'stress', -2); });
      log(S, 'good', 'You approve another ' + title + ' for ' + m.name + '. The team hears that help is coming. The seat is open in Recruitment.', meta);
      return { ok: true, yes: true, right: true, pos: q.id, msg: 'Approved. The seat is open in Recruitment.' };
    }
    var sore = E.sorePoints(S, mq.dept, tl);
    sore.forEach(function (s) {
      deptMembers(S, s.dept).forEach(function (p) { if (working(p)) bump(p, 'morale', -(has(p, 'envious') ? 3.5 : 2)); });
      var hp = E.headPos(S, s.dept), hh = hp ? holder(S, hp.id) : null; if (working(hh)) bump(hh, 'trustCeo', -3);
      if (S.depts[s.dept]) S.depts[s.dept].align = clamp(S.depts[s.dept].align - 1.5, 0, 100);
      log(S, 'bad', E.unit(S, s.dept).en + ' are upset about the new ' + title + ' seat in ' + un + ': ' + s.why + '.', { ic: 'userplus', nofix: 1 });
    });
    if (!sore.length) addUnc(S, 1);
    log(S, 'people', 'You approve another ' + title + ' for ' + m.name + ', though the team was not stretched: ' + pct(tl.avg) + ' of a full week.' + (sore.length ? '' : ' Nobody objects, but people wonder why.'), meta);
    return { ok: true, yes: true, right: false, pos: q.id, sore: sore.length, msg: sore.length ? 'Approved. ' + (sore.length === 1 ? 'Another team is' : 'Other teams are') + ' not happy.' : 'Approved.' };
  };
  var managerWeek0 = E.managerWeek, refresh0 = E.refreshLoads, endWeek0 = E.endWeek;
  E.managerWeek = function (S) {
    managerWeek0(S); E.headcountWeek(S); E.reliefCalc(S);
    S.order.forEach(function (id) {
      var q = S.pos[id]; if (!q || !q.relief || !q.reliefNow || q.reliefSaid) return;
      q.reliefSaid = S.week; log(S, 'good', S.people[q.holder].name + ' now takes about ' + q.reliefNow.hrs + ' hours a week off ' + q.reliefNow.names.join(', ') + '.', { ic: 'userplus', pid: q.holder });
    });
  };
  E.refreshLoads = function (S) { E.reliefCalc(S); refresh0(S); };
  E.endWeek = function (S) { E.reliefCalc(S); return endWeek0(S); };

  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
