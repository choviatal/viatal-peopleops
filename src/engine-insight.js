/* People Ops v0.4 - simulation engine, part 4: what you know and how you find out.
   Workload you have seen, work your calendar creates for others, notes on people, focus and insights,
   problem diagnosis, and managers acting on their own teams. No DOM in here. */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = root.PO || require('./engine-core.js');
  var clamp = E.clamp, rnd = E.rnd, pick = E.pick, tie = E.tie, log = E.log, has = E.has, sk = E.sk, working = E.working, people = E.people;
  var posOf = E.posOf, holder = E.holder, mgrOf = E.mgrOf, deptMembers = E.deptMembers, locOf = E.locOf;
  function pct(x) { return Math.round(x * 100) + '%'; }
  function ceo(S) { return E.me(S); }

  /* ---------- workload: you only know it for people you have dealt with lately ---------- */
  /* what you saw stays on the map; it just gets older */
  E.sawLoad = function (S, p) { if (p && !E.isMe(S, p)) { p.loadSeen = S.week; p.loadSnap = E.loadOf(S, p); } };
  E.loadKnown = function (S, p) { return !!S.upgrades.hris || p.loadSeen != null; };
  E.loadView = function (S, p) {
    if (S.upgrades.hris) return { L: E.loadOf(S, p), age: 0, live: true };
    if (p.loadSeen == null) return null;
    return { L: p.loadSnap == null ? E.loadOf(S, p) : p.loadSnap, age: S.week - p.loadSeen };
  };

  /* ---------- work your own calendar creates for other people this week ---------- */
  E.extras = function (S, p) {
    var out = [], q = posOf(S, p), isM = !!(q && q.isMgr), seen = {}, l = locOf(S, p);
    function add(k, name, hrs, src) { if (seen[k]) return; seen[k] = 1; out.push({ name: name, hrs: hrs, src: src }); }
    var ck = E.pol(S, l, 'checkins');
    if (isM && ck) add('ckp', 'Run team check-ins', ck === 4 ? 3 : 2, 'Policy: ' + D.POLICY.checkins.en);
    (S.cal || []).forEach(function (b) {
      if (!b) return;
      if (b.t === 'townhall' || (b.t === 'mand' && b.id === 'townhallm' && b.loc === l)) add('th', isM ? 'Prepare their part of the town hall' : 'Attend the town hall', isM ? 2 : 1, b.t === 'mand' ? 'Policy: ' + D.POLICY.townhallm.en : 'Town hall on your calendar');
      else if (b.t === 'learn' && (b.how || 'peer') === 'peer') { var en = E.enablerFor(S, b.skill); if (en && en.id === p.id) add('teach' + b.skill, 'Teach you ' + D.SKILL[b.skill].practice.en, 2, 'Your learning block'); }
      else if (b.t === 'walk' && b.dept === p.dept && isM) add('walk', 'Show you round the floor', 1, 'Your floor walk');
      else if (b.t === 'visit' && l !== 'hq') add('visit', isM ? 'Host your visit' : 'Meet you during your visit', isM ? 3 : 1, 'Your branch visit');
      else if ((b.t === 'review' || b.t === 'promo' || b.t === 'probation') && b.pid === p.id) add(b.t, 'Prepare for their ' + (b.t === 'promo' ? 'promotion review' : b.t === 'probation' ? 'probation review' : 'performance review'), 2, 'Their review on your calendar');
      else if (b.t === 'coffee' && b.pids && b.pids.indexOf(p.id) >= 0) add('coffee', 'Coffee chat with you', 1, 'Your coffee chat');
      else if (b.t === 'mand' && b.id === 'checkins' && isM && b.loc === l) add('ck', 'Write up check-in notes', 2, 'Policy: ' + D.POLICY.checkins.en);
      else if (b.t === 'mand' && b.id === 'stratq' && isM) add('sq', 'Prepare for the strategy review', 2, 'Practice: quarterly strategy review');
    });
    (S.inbox || []).forEach(function (it) {
      if (it.done || it.mode === 'skip' || !D.EVENT[it.ev]) return;
      var ev = D.EVENT[it.ev];
      if (it.delegate === p.id) out.push({ name: 'Lead in your place: ' + ev.title, hrs: 5, src: 'Event: ' + ev.title });
      else if ((it.extra || []).indexOf(p.id) >= 0) out.push({ name: 'Join you at: ' + ev.title, hrs: 3, src: 'Event: ' + ev.title });
      else if (q && (ev.team || []).indexOf(q.tpl) >= 0) out.push({ name: 'Prepare for: ' + ev.title, hrs: 2, src: 'Event: ' + ev.title });
    });
    (S.diag || []).forEach(function (d) { if (!d.done && d.owner === p.id) out.push({ name: 'Find out ' + E.diagTitle(d), hrs: 6, src: 'A problem you assigned' }); });
    if (E.extrasMore) E.extrasMore(S, p, q, out);
    return out;
  };
  function carriedBy(S, p) { var n = 0; S.order.forEach(function (id) { var q = S.pos[id]; if (q.holder !== p.id) q.tasks.forEach(function (t) { if (t.cover === p.id || (t.also && t.also.indexOf(p.id) >= 0)) n++; }); }); return n; }
  E.carriedBy = carriedBy;

  /* ---------- one line on a person: only what you could know ---------- */
  E.blurb = function (S, p) {
    function r(tone, text) { return { tone: tone, text: text }; }
    if (p.status === 'notice') return r('bad', 'Has resigned and is working their notice.');
    if (p.sick > 0 && p.offWhy === 'start') return r('info', p.startW13 ? 'Hired. Starts in week ' + p.startW13 + '.' : 'Hired. Starts next week.');
    if (p.sick > 0) return r('bad', 'Off sick this week: burned out.');
    var bl = S.backlog.filter(function (x) { return x.pid === p.id && x.kind !== 'support'; })[0];
    if (bl) return r('warn', 'Waiting on you: ' + ({ req1on1: 'asked for a 1:1', pay: 'wants to talk about pay', conflict: 'in open conflict with a colleague', grievance: 'filed a complaint', probation: 'probation review is due' }[bl.kind] || 'needs a decision') + '.');
    if (!E.knows(S, p)) return r('unk', p.hiredHere && p.tenure < 9 ? 'New here. You have not got to know them yet.' : 'You do not know them well. A 1:1 would tell you more.');
    var st = E.shownStress(S, p), gap = E.payGap(S, p), m = mgrOf(S, p), lv = E.loadView(S, p), lk = !!lv && lv.age <= 4, L = lk ? lv.L : 0, q = posOf(S, p);
    if (st > 78) return r('bad', 'Close to burning out.' + (lk && L > 1.1 ? ' Their week is ' + pct(L) + ' full.' : ''));
    if (p.morale < 45) return r('bad', 'Unhappy: ' + (gap < -.06 ? 'paid ' + pct(-gap) + ' under the market' : lk && L > 1.15 ? 'overloaded' : !E.isMe(S, m) && p.trustMgr < 35 ? 'does not trust ' + m.name : 'no single reason you can see') + '.');
    if (p.promoHope) return r('warn', 'Waiting for an answer on promotion since week ' + p.promoHope + '.');
    if (lk && L > 1.15) { var cn = carriedBy(S, p); return r('warn', 'Overloaded' + (cn ? ': carries ' + cn + ' task' + (cn > 1 ? 's' : '') + ' for other seats' : ': ' + pct(L) + ' of a full week') + '.'); }
    if (p.lastRate != null && p.lastRate < .75 && q) { var weak = null; q.tasks.forEach(function (t) { if (!weak || sk(p, t.skill) - t.req < sk(p, weak.skill) - weak.req) weak = t; }); return r('warn', 'Struggling: ' + pct(p.lastRate) + ' of tasks landed last week.' + (weak && sk(p, weak.skill) < weak.req ? ' Weak on ' + D.SKILL[weak.skill].en + '.' : '')); }
    if (p.ramp > 0) return r('info', 'New in the seat: still finding their feet.');
    if (gap < -.08) return r('warn', 'Paid ' + pct(-gap) + ' under the market. Has not raised it yet.');
    var seen = p.seen;
    if (seen.indexOf('gossip') >= 0) return r('warn', 'Talks colleagues down when work is slow.');
    if (seen.indexOf('krengjai') >= 0) return r('info', 'Will not tell you when it is too much. Ask twice.');
    if (seen.indexOf('carrier') >= 0) return r('good', 'Quietly rescues teammates when their tasks fail.');
    if (seen.indexOf('mentor') >= 0) return r('good', 'Teaches the people around them.');
    if (seen.indexOf('hothead') >= 0) return r('warn', 'Blows up under stress. Keep their load in check.');
    if (p.lastRate != null && p.lastRate >= .95 && p.morale >= 62) return r('good', 'Reliable and in good spirits.');
    return r('ok', 'Steady. Nothing stands out.');
  };

  /* ---------- focus: up to two things you make the talking point of the week ---------- */
  var REL = { cash: 'revenue', objective: 'revenue', revenue: 'revenue', costs: 'revenue', sales: 'revenue', delivery: 'revenue', clients: 'revenue', productivity: 'tasks', workload: 'tasks', vacancies: 'tasks', compliance: 'tasks', morale: 'people', cohesion: 'people', alignment: 'people', demand: 'revenue', prices: 'revenue', marketpay: 'people', uncertainty: 'people' };
  E.toggleFocus = function (S, key) {
    var i = S.focus.indexOf(key);
    if (i >= 0) S.focus.splice(i, 1); else if (D.FOCUS_OK[key]) { if (S.focus.length >= 2) S.focus.shift(); S.focus.push(key); }
  };
  function scopePeople(S, sc) {
    if (sc.group) return sc.group.slice();
    if (sc.p) { var ps = [sc.p], q = posOf(S, sc.p); if (q && q.isMgr) E.subtree(S, q.id).forEach(function (id) { var h = holder(S, id); if (h && h.id !== sc.p.id && working(h)) ps.push(h); }); return ps; }
    return (sc.dept ? deptMembers(S, sc.dept) : people(S)).filter(working);
  }
  function seats(S, ps, sc) {
    var ids = {}, depts = {};
    ps.forEach(function (p) { if (p.pos) ids[p.pos] = 1; depts[p.dept] = 1; });
    if (!sc.group) S.order.forEach(function (id) { var q = S.pos[id]; if (id !== 'ceo' && !q.holder && depts[q.dept]) ids[id] = 1; });
    return Object.keys(ids).map(function (id) { return S.pos[id]; }).filter(Boolean);
  }
  function worstTask(S, qs, filter) {
    var best = null;
    qs.forEach(function (q) {
      q.tasks.forEach(function (t) {
        if (filter && !filter(t)) return;
        var fails = t.hist.filter(function (x) { return x === 0; }).length, doer = E.doerOf(S, q, t), p = doer ? E.taskOdds(S, q, t, doer).p : 0, score = fails * .15 + (1 - p);
        if (!best || score > best.score) best = { q: q, t: t, doer: doer, p: p, fails: fails, score: score };
      });
    });
    return best && (best.fails >= 1 || best.p < .85) ? best : null;
  }
  function whyTask(S, w) {
    if (!w.doer) return 'nobody is doing it, because the ' + w.q.title + ' seat is vacant';
    var lvl = sk(w.doer, w.t.skill), req = w.t.req + (w.t.skill === 'dig' ? S.digitalBar : 0);
    if (lvl < req) return w.doer.name + ' has ' + D.SKILL[w.t.skill].en + ' at level ' + lvl + ' and it needs level ' + req;
    var parts = E.taskOdds(S, w.q, w.t, w.doer).parts.slice(1).sort(function (a, b) { return a[1] - b[1]; });
    return parts.length && parts[0][1] < -.02 ? w.doer.name + ' has the skill. What drags it down: ' + parts[0][0].toLowerCase() : w.doer.name + ' has the skill. It was bad luck';
  }
  function taskLine(S, w) { return '"' + w.t.name + '" (' + w.q.title + ') is the weak spot: ' + whyTask(S, w) + '.'; }
  function insight(S, key, ps, sc) {
    var qs = seats(S, ps, sc), rp = S.report || {}, w, cap = rp.cap || 0;
    if (!ps.length) return null;
    switch (key) {
      case 'cash':
        w = rp.leak > 0 ? worstTask(S, qs, function (t) { return t.target === 'cash'; }) : null; if (w) return 'Cash leaks through ' + taskLine(S, w);
        var sm0 = E.summary(S), wk0 = sm0.weeks ? (sm0.rev4 - sm0.cost4) / sm0.weeks : 0;
        if (wk0 < 0) return 'You lose about ' + E.money(-wk0) + ' a week. Cash and credit last about ' + Math.max(0, Math.round(sm0.runway || 0)) + ' weeks.' + (rp.idle > .12 ? ' Delivery has spare capacity: the gap is new deals.' : cap && S.backlogTHB > cap * 3 ? ' Signed work is waiting: the gap is delivery.' : '');
        return 'Cash grows by about ' + E.money(wk0) + ' a week.' + (cap && S.backlogTHB > cap * 2 ? ' About ' + Math.round(S.backlogTHB / cap) + ' weeks of signed work are still to be delivered and billed.' : '');
      case 'objective':
        var ob = E.objective(S); if (!ob) return null;
        var via = { revenue: 'revenue', cash: 'cash', people: ps.some(function (p) { return p.morale < 55; }) ? 'morale' : 'vacancies', culture: 'alignment', branch: 'cash' }[S.objective] || 'revenue';
        var sub = insight(S, via, ps, sc);
        return 'Objective ' + Math.round(Math.min(1, ob.pct) * 100) + '% of the way. In the way: ' + (sub || 'nothing you can see from here.');
      case 'productivity': w = worstTask(S, qs); return w ? taskLine(S, w) : 'Nothing here fails often. The weak spot is somewhere else.';
      case 'delivery':
        w = worstTask(S, qs, function (t) { return t.kind === 'deliver'; }); if (w) return taskLine(S, w);
        return rp.idle > .12 ? 'Delivery had ' + pct(rp.idle) + ' spare capacity last week. It is not the limit: new deals are.' : 'Delivery work is landing here.';
      case 'sales':
        w = worstTask(S, qs, function (t) { return t.kind === 'sell'; }); if (w) return taskLine(S, w);
        return rp.idle > .12 ? 'Selling lands here, yet Delivery still had ' + pct(rp.idle) + ' spare capacity: there are too few sellers, not weak ones.' : 'Selling is landing here.';
      case 'revenue':
        if (rp.idle > .12) return 'New deals are the limit: Delivery had ' + pct(rp.idle) + ' spare capacity last week.';
        if (cap && S.backlogTHB > cap * (E.WAIT_ALARM || 3)) return 'Delivery is the limit: about ' + Math.round(S.backlogTHB / cap) + ' weeks of signed work are waiting.';
        if (S.meters.sat < 60) return 'Client satisfaction at ' + Math.round(S.meters.sat) + ' takes about ' + Math.round((68 - S.meters.sat) * .6) + '% off the value of every deal.';
        w = worstTask(S, qs, function (t) { return t.kind === 'sell' || t.kind === 'deliver'; }); return w ? taskLine(S, w) : 'Sales and delivery are in step. Growth now needs more seats on both sides.';
      case 'costs':
        w = rp.leak > 0 ? worstTask(S, qs, function (t) { return t.target === 'cash'; }) : null; if (w) return 'Cash leaks through ' + taskLine(S, w);
        var pay = E.payroll(S), ben = E.benefitCost(S); return 'Pay is ' + E.money(pay) + ' a month and benefits ' + E.money(ben) + ': together ' + pct((pay + ben) / (pay + ben + E.rent(S) + E.upkeep(S) + E.overhead(S))) + ' of your running costs.';
      case 'skills':
        var sg = E.skillStats9 ? E.skillStats9(S, ps) : null; if (!sg) return null;
        if (!sg.blocked.length) return 'Everyone here holds the skills their tasks need. ' + sg.covered + ' of ' + sg.seats + ' seats are fully covered.';
        return sg.blocked.length + ' task' + (sg.blocked.length === 1 ? ' needs' : 's need') + ' more skill than the person doing ' + (sg.blocked.length === 1 ? 'it' : 'them') + ' has: ' + sg.blocked.slice(0, 2).map(function (b) { return b.name + ' on ' + b.task + ' (' + b.skillEn + ' ' + b.has + ' of ' + b.req + ')'; }).join('; ') + '.';
      case 'workload':
        var top = null; ps.forEach(function (p) { E.sawLoad(S, p); var L = E.loadOf(S, p); if (!top || L > top.L) top = { p: p, L: L }; });
        if (top.L > 1.08) { var cn = carriedBy(S, top.p), ex = E.extras(S, top.p); return top.p.name + ' is at ' + pct(top.L) + ' of a full week' + (cn ? ', carrying ' + cn + ' task' + (cn > 1 ? 's' : '') + ' for other seats' : '') + (ex.length ? ', plus "' + ex[0].name + '" from your calendar' : '') + '.'; }
        return 'Nobody here is overloaded. The fullest week is ' + top.p.name + '\'s at ' + pct(top.L) + '.';
      case 'vacancies':
        var vac = qs.filter(function (q) { return !q.holder && !(q.relief && !q.tasks.length); }); if (!vac.length) return 'No vacant seat here.';
        vac.sort(function (a, b) { function v(q) { var s = 0; q.tasks.forEach(function (t) { if (!E.doerOf(S, q, t)) s += (t.kind === 'sell' || t.kind === 'deliver' ? t.amt : 20000); }); return s; } return v(b) - v(a); });
        var open = vac[0].tasks.filter(function (t) { return !E.doerOf(S, vac[0], t); }).length;
        return 'The vacant ' + vac[0].title + ' seat hurts most: ' + (open ? open + ' of its tasks fail every week' : 'its tasks are covered, at a cost to whoever covers them') + '.';
      case 'morale':
        var low = ps.slice().sort(function (a, b) { return a.morale - b.morale; })[0]; low.k = clamp(low.k + .1, 0, 1);
        if (low.morale >= 60) return 'Spirits are fine here.';
        var g = E.payGap(S, low), mm = mgrOf(S, low), LL = E.loadOf(S, low);
        return low.name + ' is the unhappiest here: ' + (g < -.06 ? 'paid ' + pct(-g) + ' under the market' : LL > 1.15 ? 'overloaded' : !E.isMe(S, mm) && low.trustMgr < 35 ? 'does not trust ' + mm.name : 'no single cause, it has built up') + '.';
      case 'cohesion':
        var pool = ps.length > 1 ? ps : deptMembers(S, ps[0].dept).filter(working), worst = null;
        for (var i = 0; i < pool.length; i++) for (var j = i + 1; j < pool.length; j++) { var tv = tie(S, pool[i].id, pool[j].id); if (!worst || tv < worst.v) worst = { a: pool[i], b: pool[j], v: tv }; }
        return worst && worst.v < -15 ? worst.a.name + ' and ' + worst.b.name + ' do not get on. It is the sorest spot here.' : 'This group gets on with each other.';
      case 'alignment':
        var d = ps.map(function (p) { return p.dept; }).sort(function (a, b) { return (S.depts[a] ? S.depts[a].align : 50) - (S.depts[b] ? S.depts[b].align : 50); })[0], hp = E.headPos(S, d), h = hp ? holder(S, hp.id) : null, un = E.unit(S, d).en;
        if (!h) return un + ' has no head: nobody carries your direction to them.';
        if (E.mgrEff(S, h) < .42) return un + ' does not get clear direction from ' + h.name + '.';
        if (h.trustCeo < 40) return h.name + ' does not buy your direction, and ' + un + ' follows them.';
        if (S.meters.uncertainty > 50) return 'People in ' + un + ' are unsure where the company is going.';
        var gos = ps.filter(function (p) { return has(p, 'gossip'); })[0]; if (gos && rnd(S) < .5) { if (gos.seen.indexOf('gossip') < 0) gos.seen.push('gossip'); return 'In ' + un + ', ' + gos.name + ' talks colleagues down behind their backs.'; }
        return un + ' knows the direction.';
      case 'accounts':
        var acA = E.activeClients ? E.activeClients(S).slice().sort(function (a, b) { return b.mo - a.mo; }) : [], moA = E.clientsMonthly ? E.clientsMonthly(S) : 0;
        if (!acA.length) return 'You have no clients right now.';
        var opA = (S.clients || []).filter(function (c) { return c.st === 'lead' || c.st === 'proposal'; }).length;
        return acA.length + ' client' + (acA.length === 1 ? '' : 's') + ', ' + E.money(moA) + ' a month. The biggest, ' + acA[0].name + ', is ' + Math.round(acA[0].mo / Math.max(1, moA) * 100) + '% of it.' + (opA ? ' ' + opA + ' lead' + (opA === 1 ? ' or proposal is' : 's or proposals are') + ' open.' : ' Nothing new is in the pipeline.');
      case 'clients':
        w = worstTask(S, qs, function (t) { return t.target === 'client'; }); if (w) return taskLine(S, w);
        return S.meters.keyClient < 45 ? 'Key clients say they have not seen you lately.' : 'Client care is landing here.';
      case 'demand':
        var dmN = E.demandNow(S), fN = 1 + .09 * Math.sin(2 * Math.PI * (S.week + S.phase0) / 36), f4 = 1 + .09 * Math.sin(2 * Math.PI * (S.week + 4 + S.phase0) / 36), shk = S.shocks.slice().sort(function (a, b) { return b.weeks - a.weeks; })[0];
        var sellers = ps.some(function (p) { var pq = posOf(S, p); return !!pq && pq.tasks.some(function (t) { return t.kind === 'sell'; }); });
        return 'Demand is at ' + pct(dmN) + ' of normal' + (shk ? (shk.amt < 0 ? ', held down by a slowdown with about ' : ', lifted for about ') + shk.weeks + ' more week' + (shk.weeks === 1 ? '' : 's') + (shk.amt < 0 ? ' to run' : '') : '') + '. ' +
          (sellers ? 'The people who sell expect it to ' + (f4 > fN + .012 ? 'pick up' : f4 < fN - .012 ? 'soften' : 'hold where it is') + ' over the next month.' : 'Nobody here sells, so nobody can say where it is heading. Ask Sales.');
      case 'prices':
        return 'Clients pay ' + pct(S.idx.price) + ' of what they paid when the year began. Prices slip a little every month and you cannot hold them. ' +
          (S.meters.sat < 60 ? 'Client satisfaction at ' + Math.round(S.meters.sat) + ' cuts the value of deals further, and that part is yours.' : 'Client satisfaction at ' + Math.round(S.meters.sat) + ' is protecting the value of your deals.');
      case 'marketpay':
        var beh = ps.slice().sort(function (a, b) { return E.payGap(S, a) - E.payGap(S, b); })[0], bg = E.payGap(S, beh);
        return 'Market pay is at ' + pct(S.idx.pay) + ' of where the year began, and it keeps rising. ' + (bg < -.03 ? beh.name + ' is furthest behind it here: ' + pct(-bg) + ' under.' : 'Nobody here is more than 3% behind it.');
      case 'uncertainty':
        var sinceTH = S.week - (S.lastTownhall || 0);
        return 'Uncertainty is at ' + Math.round(S.meters.uncertainty) + ' of 100. ' + (S.shocks.some(function (s2) { return s2.amt < 0; }) ? 'The slowdown is on people\'s minds. ' : '') +
          (sinceTH > 8 ? (S.lastTownhall ? 'The last town hall was ' + sinceTH + ' weeks ago' : 'There has been no town hall yet') + ': past eight weeks it climbs faster.' : 'It rises on its own every week. Town halls and clear messages bring it down.');
      case 'compliance': w = worstTask(S, qs, function (t) { return t.target === 'compliance'; }); return w ? taskLine(S, w) : 'Compliance work is landing here.';
    }
    return null;
  }
  E.insightOn = function (S, key, sc) { return insight(S, key, scopePeople(S, sc), sc); };
  /* every talking action passes through here */
  E.talk = function (S, sc) {
    var out = [];
    if (!S.focus || !S.focus.length) return out;
    if (sc.p && has(sc.p, 'krengjai') && sc.p.trustCeo < 55) { log(S, 'insight', 'In ' + sc.via + ', ' + sc.p.name + ' says everything is fine. You are not sure it is.'); return out; }
    var ps = scopePeople(S, sc);
    S.focus.forEach(function (key) {
      if (sc.light && rnd(S) < .6) return;
      var x = insight(S, key, ps, sc); if (!x) return;
      if (S.insights.some(function (i) { return i.x === x && S.week - i.w < 5; })) return;
      S.insights.push({ w: S.week, key: key, x: x, via: sc.via }); if (S.insights.length > 60) S.insights.shift();
      log(S, 'insight', 'Focus on ' + D.FOCUS_NAME[key].toLowerCase() + ', from ' + sc.via + ': ' + x);
      out.push(x);
      S.diag.forEach(function (dg) { if (!dg.done && dg.kind === REL[key]) diagAdd(S, dg, .04, E.isMe(S, dg.owner) ? ceo(S) : (S.people[dg.owner] || ceo(S))); });
    });
    return out;
  };

  /* ---------- diagnosis: working out what is wrong, which can itself go wrong ---------- */
  var DKIND = { revenue: 'why the company is losing money', tasks: 'why so many tasks fail', people: 'why morale is falling' };
  E.diagTitle = function (d) { return d ? DKIND[d.kind] : 'a closed problem'; };
  function running(S) { return E.payroll(S) + E.benefitCost(S) + E.rent(S) + E.upkeep(S) + E.overhead(S); }
  function vacantTitles(S, fam) { var out = []; S.order.forEach(function (id) { var q = S.pos[id]; if (id !== 'ceo' && !q.holder && (!fam || E.famOf(q) === fam) && out.indexOf(q.title) < 0) out.push(q.title); }); return out.slice(0, 2).map(function (t) { return 'the vacant ' + t + ' seat'; }).join(' and '); }
  function weakest(S, filter) {
    var best = null;
    S.order.forEach(function (id) { var q = S.pos[id], h = holder(S, id); if (!h || E.isMe(S, h) || !q.tasks.some(filter)) return; var r = h.lastRate == null ? 1 : h.lastRate; if (!best || r < best.r) best = { p: h, r: r }; });
    return best && best.r < .9 ? best.p.name : '';
  }
  E.causes = function (S, kind) {
    var rp = S.report || {}, ppl = people(S), out = [], H = S.history, last = H[H.length - 1] || {}, cap = last.cap || 0;
    function add(id, score, area, what, who, fix) { out.push({ id: id, score: score, area: area, what: what, who: who, fix: fix }); }
    var over = ppl.filter(function (p) { return E.loadOf(S, p) > 1.1; }).sort(function (a, b) { return E.loadOf(S, b) - E.loadOf(S, a); });
    if (kind === 'revenue') {
      add('sales', (rp.idle || 0) * 3, 'Sales', 'Delivery has spare capacity. Not enough new work is being signed.', weakest(S, function (t) { return t.kind === 'sell'; }) || vacantTitles(S, 'sales'), 'Sell more: fill sales seats, coach the weakest seller, keep key clients close.');
      add('delivery', cap ? Math.min(2, S.backlogTHB / (cap * 3)) - .6 : 0, 'Delivery', 'Signed work is waiting. Delivery cannot keep up.', vacantTitles(S, 'delivery') || (over[0] ? over[0].name : ''), 'Add delivery capacity: fill or open consultant seats, and cover open tasks.');
      add('clients', (62 - S.meters.sat) / 15, 'Client care', 'Client satisfaction is low, and it takes value off every deal.', weakest(S, function (t) { return t.target === 'client'; }), 'Fix the client-care tasks that fail, and go to client moments yourself.');
      add('market', (1 - E.demandNow(S)) * 8, 'The market', 'Demand is down across the market. It is not something you did.', '', 'Hold your costs and wait it out, or win work in the key moments.');
      add('costs', S.cost0 ? (running(S) / S.cost0 - 1) * 6 : 0, 'Costs', 'Revenue is holding. Your running costs have grown.', '', 'Look at benefits, rent, systems and headcount.');
    } else if (kind === 'tasks') {
      var under = {}, nUnder = 0, open = 0, hand = 0;
      S.order.forEach(function (id) {
        var q = S.pos[id]; if (id === 'ceo') return;
        q.tasks.forEach(function (t) {
          var d = E.doerOf(S, q, t); if (!d) { open++; return; }
          if (sk(d, t.skill) < t.req + (t.skill === 'dig' ? S.digitalBar : 0)) { under[d.name] = (under[d.name] || 0) + 1; nUnder++; }
          if (t.link !== 'pooled' && t.hist.length && t.hist[t.hist.length - 1] === 0) hand++;
        });
      });
      var names = Object.keys(under).sort(function (a, b) { return under[b] - under[a]; }).slice(0, 2).join(' and ');
      add('skill', nUnder / 5, 'Skills', 'People are doing tasks above their skill level.', names, 'Coach them, give the task to someone who has the skill, or train the practice.');
      add('vacancy', open / 4, 'Vacant seats', 'Tasks sit on seats with nobody in them.', vacantTitles(S), 'Fill the seat, or give its tasks to someone as cover.');
      add('load', over.length / Math.max(1, ppl.length) * 6, 'Workload', 'Too many people have more than a full week.', over[0] ? over[0].name : '', 'Take tasks off them, add a seat, or train Planning.');
      add('handoff', hand / 4, 'Between teams', 'Work fails where one team depends on another.', '', 'Hold your management meeting, set a handover standard, and mend the relationships between the teams.');
    } else {
      var gs = 0, lowPay = null; ppl.forEach(function (p) { var g = E.payGap(S, p); gs += g; if (!lowPay || g < lowPay.g) lowPay = { p: p, g: g }; });
      var avg = ppl.length ? gs / ppl.length : 0, badHead = null, sorest = null;
      E.unitOrder(S).forEach(function (d) { var hp = E.headPos(S, d), h = hp ? holder(S, hp.id) : null; if (!h || deptMembers(S, d).length < 3) return; var e = E.mgrEff(S, h); if (!badHead || e < badHead.e) badHead = { p: h, e: e }; });
      for (var k in S.ties) if (S.ties[k] < -35 && (!sorest || S.ties[k] < sorest.v)) sorest = { k: k, v: S.ties[k] };
      var nConf = S.backlog.filter(function (x) { return x.kind === 'conflict' || x.kind === 'grievance'; }).length + (sorest ? 1 : 0);
      add('pay', Math.max(0, -avg - .03) * 25, 'Pay', 'The package has fallen behind the market.', lowPay && lowPay.g < -.06 ? lowPay.p.name : '', 'Raise pay where the gap is widest, or improve benefits.');
      add('load', over.length / Math.max(1, ppl.length) * 6, 'Workload', 'Too many people have more than a full week.', over[0] ? over[0].name : '', 'Take tasks off them, add a seat, or set an overtime limit.');
      add('manager', badHead ? (.48 - badHead.e) * 6 : 0, 'A manager', 'One team is badly led, and it shows in how they feel.', badHead ? badHead.p.name : '', 'Coach them on leading people, or change who leads the team.');
      add('conflict', nConf / 3, 'Relationships', 'Friction between people is souring the mood around them.', sorest ? sorest.k.split('|').map(function (id) { return S.people[id] ? S.people[id].name : ''; }).filter(Boolean).join(' and ') : '', 'Mediate, and deal with whoever is at the centre of it.');
      add('uncertainty', (S.meters.uncertainty - 35) / 25, 'Uncertainty', 'People do not know where the company is going.', '', 'Hold a town hall and keep the weekly update going.');
    }
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  };
  function diagAcc(S, who) { return clamp(.38 + .09 * sk(who, 'ana') + .07 * sk(who, 'prb') + .02 * sk(who, 'str') + E.tierBonus(S, 'ana', .06, .1) + E.tierBonus(S, 'prb', .05, .08), .3, .95); }
  E.diagAcc = diagAcc;
  function diagAdd(S, d, amt, who) {
    if (d.done) return;
    d.prog = Math.min(1, d.prog + amt);
    var stage = d.prog >= .999 ? 3 : d.prog >= .66 ? 2 : d.prog >= .33 ? 1 : 0;
    while (d.shown < stage) {
      d.shown++;
      var cs = E.causes(S, d.kind);
      if (!d.belief) {
        var truth = cs[0] && cs[0].score > .08 ? cs[0] : null, chosen = truth;
        d.acc = diagAcc(S, who); d.by = who.id; d.truth = truth ? truth.id : 'none';
        /* a weak analyst lands on a plausible wrong answer, and nothing tells you so */
        if (!truth || rnd(S) > d.acc) { var others = cs.filter(function (c) { return !truth || c.id !== truth.id; }); chosen = others[Math.floor(rnd(S) * Math.min(2, others.length))] || truth; }
        d.belief = chosen ? chosen.id : 'none';
      }
      var c = cs.filter(function (x) { return x.id === d.belief; })[0];
      var clue = !c ? 'No single cause shows up. It may be noise.' : d.shown === 1 ? 'It sits in: ' + c.area + '.' : d.shown === 2 ? c.what : (c.who ? 'Look at ' + c.who + '. ' : '') + c.fix;
      d.clues.push(clue);
      log(S, 'insight', 'On ' + DKIND[d.kind] + ' (' + (E.isMe(S, who) ? 'your own digging' : who.name + '\'s digging') + '): ' + clue);
      if (d.shown === 3) { d.done = true; d.closedWeek = S.week; E.refreshLoads(S); }
    }
  }
  E.diagTick = function (S, amt, who) { (S.diag || []).forEach(function (d) { if (!d.done && E.isMe(S, d.owner)) diagAdd(S, d, amt, who || ceo(S)); }); };
  E.diagBlock = function (S, id) {
    var d = S.diag.filter(function (x) { return x.id === id; })[0], c = ceo(S);
    if (!d || d.done) { log(S, 'info', 'A block went unused: that problem is already closed.'); return; }
    var before = d.shown; diagAdd(S, d, .34 * (.8 + .05 * sk(c, 'prb') + .05 * sk(c, 'ana')), c);
    if (d.shown === before) log(S, 'info', 'You dig into ' + DKIND[d.kind] + ': no answer yet (' + Math.round(d.prog * 100) + '%).');
  };
  E.assignDiag = function (S, id, pid) {
    var d = S.diag.filter(function (x) { return x.id === id; })[0]; if (!d || d.done) return { err: 'That problem is closed' };
    var p = pid && !E.isMe(S, pid) ? S.people[pid] : null; if (pid && !E.isMe(S, pid) && !working(p)) return { err: 'Not available' };
    d.owner = p ? p.id : E.meId(S); E.refreshLoads(S);
    log(S, 'people', p ? p.name + ' takes on finding out ' + DKIND[d.kind] + ', on top of their own work.' : 'You take back finding out ' + DKIND[d.kind] + '.');
    return { ok: true };
  };
  function isBad(S, kind) {
    var H = S.history, n = H.length; if (n < 4) return false;
    if (kind === 'revenue') return H.slice(-3).every(function (h) { return h.op != null && h.op < 0; });
    if (kind === 'tasks') return H.slice(-2).every(function (h) { return h.ok / Math.max(1, h.ok + h.fail) < .9; });
    return H[n - 1].morale < 50 || H[n - 1].morale < H[n - 4].morale - 4;
  }
  E.diagWeek = function (S) {
    if (!S.cost0) S.cost0 = running(S);
    S.diag.forEach(function (d) {
      if (d.done) {
        if (!d.checked && S.week - d.closedWeek >= 5) {
          d.checked = true;
          if (isBad(S, d.kind)) log(S, 'bad', 'Five weeks after the diagnosis, you still do not see an end to ' + DKIND[d.kind].replace('why ', '').replace('the company is losing money', 'the losses').replace('so many tasks fail', 'the failing tasks').replace('morale is falling', 'the falling morale') + '. Either the fix was not carried out, or the diagnosis was wrong.');
          else log(S, 'good', 'The problem you diagnosed (' + DKIND[d.kind] + ') has cleared.');
        }
        return;
      }
      if (!E.isMe(S, d.owner)) {
        var p = S.people[d.owner];
        if (!working(p) || p.status === 'gone') { d.owner = E.meId(S); log(S, 'info', 'Nobody is working on ' + DKIND[d.kind] + ' any more. It is back with you.'); return; }
        diagAdd(S, d, (.1 + .04 * sk(p, 'ana') + .03 * sk(p, 'prb')) * (p.wk.load > 1.2 ? .6 : 1), p);
      }
    });
    ['revenue', 'tasks', 'people'].forEach(function (kind) {
      if (!isBad(S, kind) || S.diag.some(function (d) { return d.kind === kind && (!d.done || !d.checked); })) return;
      S.diag.push({ id: 'd' + (++S.seq), kind: kind, since: S.week, prog: 0, owner: E.meId(S), belief: null, shown: 0, clues: [], done: false });
      if (S.stops && S.stops.indexOf('problem') < 0) S.stops.push('problem');
      log(S, 'bad', 'Something is wrong and you do not know what: ' + ({ revenue: 'the company has lost money three weeks running', tasks: 'more than one task in ten has failed two weeks running', people: 'morale is falling' }[kind]) + '. Your strategy and management time will work on it slowly. Dig in, or give it to someone.');
    });
    if (S.diag.length > 12) S.diag = S.diag.filter(function (d, i) { return !d.done || i >= S.diag.length - 8; });
  };

  /* ---------- managers use the same actions on their own teams, and sometimes want your backing ---------- */
  E.managerWeek = function (S) {
    people(S).forEach(function (m) {
      var q = posOf(S, m); if (!q || !q.isMgr || !working(m) || m.status !== 'active') return;
      var team = E.reportsOf(S, q.id).map(function (id) { return holder(S, id); }).filter(working); if (!team.length) return;
      var eff = E.mgrEff(S, m), direct = E.isMe(S, mgrOf(S, m)), fav = has(m, 'politician') || has(m, 'ego'), msg = '';
      if (rnd(S) < .2 + eff * .55 && !(m.wk.load > 1.3)) {
        var t = team.slice().sort(function (a, b) { return fav ? tie(S, m.id, b.id) - tie(S, m.id, a.id) : a.morale - b.morale; })[0];
        var r = rnd(S), kind = has(m, 'mentor') ? (r < .6 ? 'coach' : 'one') : has(m, 'private') ? (r < .6 ? 'coach' : 'recog') : r < .5 ? 'one' : r < .8 ? 'coach' : 'recog';
        if (kind === 'one') {
          var ok = rnd(S) < .4 + eff * .5 + sk(m, 'int') * .03;
          t.trustMgr = clamp(t.trustMgr + (ok ? 5 : -1), 0, 100); if (ok) t.morale = clamp(t.morale + 1.5, 0, 100);
          msg = m.name + ' held a 1:1 with ' + t.name + (ok ? '.' : '. It did not go well.');
        } else if (kind === 'coach') {
          var tq = posOf(S, t), weak = null; if (tq) tq.tasks.forEach(function (x) { if (!weak || sk(t, x.skill) - x.req < sk(t, weak.skill) - weak.req) weak = x; });
          var ok2 = weak && rnd(S) < .3 + .1 * sk(m, 'coa') + eff * .3; if (ok2) E.addXpTo(S, t, weak.skill, 12 * t.potential);
          msg = weak ? m.name + ' coached ' + t.name + ' on ' + D.SKILL[weak.skill].en + (ok2 ? '.' : '. Little of it stuck.') : '';
        } else {
          var des = (t.lastRate == null ? 1 : t.lastRate) >= .8; t.morale = clamp(t.morale + 3, 0, 100);
          if (!des) team.forEach(function (o) { if (o.id !== t.id) o.morale = clamp(o.morale - (has(o, 'envious') ? 2 : .5), 0, 100); });
          msg = m.name + ' recognised ' + t.name + ' in front of the team.' + (des ? '' : ' The team did not think it was earned.');
        }
        if (msg && direct && rnd(S) < .7) log(S, 'team', msg);
      }
      if (S.week >= 3 && !S.backlog.some(function (x) { return x.kind === 'support' && x.pid === m.id; }) && S.week - (m.askWeek || -9) >= 6 && rnd(S) < .06 + (has(m, 'gogetter') || has(m, 'politician') ? .04 : 0)) {
        var judge = Math.min(1, .4 + .1 * sk(m, 'int') + .08 * sk(m, 'ana')), score = {};
        team.forEach(function (x) { score[x.id] = fav ? tie(S, m.id, x.id) : (x.lastRate == null ? .9 : x.lastRate) + x.potential * .2 + (rnd(S) - .5) * (1 - judge); });
        var nom = team.slice().sort(function (a, b) { return score[b.id] - score[a.id]; })[0], item = { kind: 'support', pid: m.id, pid2: nom.id, what: pick(S, ['recog', 'raise', 'promote']), due: S.week + 2 };
        m.askWeek = S.week; E.pushBacklog(S, item);
        log(S, 'people', E.backlogTitle(S, item) + '.');
      }
    });
  };
  /* you approve or decline: no calendar block needed */
  E.decide = function (S, id, yes) {
    var x = S.backlog.filter(function (y) { return y.id === id; })[0]; if (!x || x.kind !== 'support') return { err: 'That request is gone' };
    if (yes === 2) return E.verifyAsk(S, x);
    var m = S.people[x.pid], n = S.people[x.pid2]; S.backlog.splice(S.backlog.indexOf(x), 1);
    if (!working(m) || !working(n)) return { ok: true };
    var earned = (n.lastRate == null ? 1 : n.lastRate) >= .8, team = deptMembers(S, n.dept).filter(function (o) { return o.id !== n.id && o.id !== m.id && working(o); });
    var what = { recog: 'a ฿5,000 recognition bonus for ', raise: 'a 5% raise for ', promote: 'a step up (8% more pay) for ' }[x.what];
    if (!yes) {
      var hit = has(m, 'ego') ? 6 : 3; m.trustCeo = clamp(m.trustCeo - hit, 0, 100); m.morale = clamp(m.morale - 1.5, 0, 100);
      if (x.what !== 'recog') n.morale = clamp(n.morale - 2.5, 0, 100);
      log(S, 'people', 'You turn down ' + m.name + '\'s request: ' + what + n.name + '.' + (hit > 3 ? ' ' + m.name + ' takes it personally.' : ''));
      return { ok: true, yes: false };
    }
    m.trustCeo = clamp(m.trustCeo + 3, 0, 100);
    if (x.what === 'recog') { S.cash -= 5000; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + 5000; n.morale = clamp(n.morale + 5, 0, 100); n.glow += 2; }
    else if (x.what === 'raise') E.raise(S, n.id, .05, true);
    else {
      n.salary = Math.round(n.salary * 1.08 / 500) * 500; n.morale = clamp(n.morale + 6, 0, 100); n.glow += 4; n.promoHope = 0; n.stepUp = S.week;
      if (!E.inWindow(S, locOf(S, n))) team.forEach(function (o) { o.morale = clamp(o.morale - 1.2, 0, 100); });
    }
    if (!earned) { team.forEach(function (o) { var d = has(o, 'envious') ? 2.5 : 1; o.morale = clamp(o.morale - d, 0, 100); o.glow -= d * .5; }); if (S.depts[n.dept]) S.depts[n.dept].align = clamp(S.depts[n.dept].align - 1.5, 0, 100); }
    log(S, earned ? 'good' : 'people', 'You back ' + m.name + ': ' + what + n.name + '.' + (earned ? '' : ' The team does not think ' + n.name.split(' ')[0] + ' earned it.'));
    return { ok: true, yes: true, earned: earned };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
