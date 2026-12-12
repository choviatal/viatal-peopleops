/* People Ops v0.12 (Build 8): the Dashboard, restyled. Nothing is dropped: the objective is the gold tile top left, Needs you sits beside it,
   then Money, People and Operations with four big numbers each and the rest as small boxes, the Market as four small boxes,
   and Runs without you, Team directions, the work flow and the Teams table below as before. Big numbers count up when the page opens or a value changes. */
(function () {
  'use strict';
  var E = window.PO, D = window.PO_DATA, U = window.PO_UI, UI = U.UI, IC = U.IC, h = U.h;
  var esc = h.esc, ico = h.ico, baht = h.baht, pc = h.pc;
  var dash5 = U.views.dashboard;
  function cut(s, a, b) { var i = s.indexOf(a); if (i < 0) return ''; var j = b ? s.indexOf(b, i) : s.length; return j < 0 ? '' : s.slice(i, j); }
  function bars(series) {
    var v = (series || []).filter(function (x) { return typeof x === 'number' && isFinite(x); }).slice(-8); if (v.length < 2) return '<span class="bars12 none" aria-hidden="true"></span>';
    var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v), sp = hi - lo;
    return '<span class="bars12" aria-hidden="true">' + v.map(function (x) { return '<i style="height:' + Math.round(sp > 1e-9 ? 14 + 86 * (x - lo) / sp : 60) + '%"></i>'; }).join('') + '</span>';
  }
  function num(id, v, fmt, pre) { return typeof v === 'number' && isFinite(v) ? ' data-cu="' + v + '" data-fmt="' + fmt + '" data-id="' + id + '"' + (pre ? ' data-pre="' + pre + '"' : '') : ''; }
  var FMT = { baht: function (v) { return baht(v); }, int: function (v) { return String(Math.round(v)); }, pct: function (v) { return Math.round(v * 100) + '%'; } };
  U.views.dashboard = function (S) {
    var old = dash5(S);
    var needs = cut(old, '<div class="card needs">', '<div class="hero v5">'), fbar = cut(old, '<div class="focus-bar">', '</div><div class="grp-row">'), dirs = cut(old, '<div class="dir-row9">', '<div class="grp-row one">');
    var ti = old.indexOf('<div class="card" style="margin-top:var(--gapx)"><h3>'), tail = ti < 0 ? '' : old.slice(ti, old.lastIndexOf('</div>'));
    if (!needs || ti < 0) return old;                                   /* the old page changed shape: show it as it is rather than lose a part */
    var sum = E.summary(S), H = S.history, last = H[H.length - 1];
    function col(k) { return H.map(function (x) { return x[k]; }); }
    function foc(k) { return k && !S.over ? ' data-act="focus" data-k="' + k + '" data-tip="' + (S.focus.indexOf(k) >= 0 ? 'Your focus this week. Click to drop it.' : 'Click to make this a focus for the week (two at most)') + '"' : ''; }
    function on(k) { return k && S.focus.indexOf(k) >= 0; }
    function big(o) {
      return '<div class="bt12' + (o.k ? ' foc' + (on(o.k) ? ' on' : '') : '') + (o.state ? ' st-' + o.state : '') + '"' + foc(o.k) + '><span class="bl">' + o.label + (o.extra || '') + (on(o.k) ? ' <em>your focus</em>' : '') + '</span>' +
        (o.k ? '<i class="pin12">' + ico(IC.target, 14) + '</i>' : '') + '<b class="bv"' + (o.n || '') + '>' + o.val + '</b>' + (o.tag || '') + '<small>' + (o.sub || '&nbsp;') + '</small>' + bars(o.series) + '</div>';
    }
    function sm(o) { return '<div class="sx12' + (o.k ? ' foc' + (on(o.k) ? ' on' : '') : '') + (o.state ? ' st-' + o.state : '') + '"' + foc(o.k) + '><span>' + o.label + (o.extra || '') + '</span><b' + (o.n || '') + '>' + o.val + '</b>' + (o.sub ? '<small>' + o.sub + '</small>' : '') + '</div>'; }
    function card(cls, icon, title, bigs, smalls) { return '<section class="card12 ' + cls + '"><header><span class="ci">' + ico(icon, 16) + '</span><h3>' + title + '</h3></header><div class="b4">' + bigs.join('') + '</div><div class="g4t n' + smalls.length + '">' + smalls.join('') + '</div></section>'; }

    /* the objective: the one gold tile */
    var o = E.objective(S), obj;
    if (!o) obj = '<section class="obj12 none"><div class="o-l"><div class="o-k">' + ico(IC.trophy, 16) + ' YOUR OBJECTIVE</div><button class="btn small primary" data-act="objAsk">Choose an objective</button></div></section>';
    else {
      var sc = E.score(S), p100 = Math.max(0, Math.min(100, Math.round(o.pct * 100)));
      obj = '<section class="obj12' + (o.met ? ' met' : '') + (on('objective') ? ' on' : '') + '"' + foc('objective') + '><div class="o-l"><div class="o-k">' + ico(IC.trophy, 16) + ' YOUR OBJECTIVE' + (on('objective') ? ' <em>your focus</em>' : '') +
        (o.met ? ' <span class="o-pill">' + (S.over ? 'Achieved' : 'On target today') + '</span>' : S.over ? ' <span class="o-pill">Not achieved</span>' : '') + '</div>' +
        '<h2>' + esc(o.en) + ' <span class="th">' + esc(o.th) + '</span></h2><div class="o-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p100 + '"><i style="width:' + p100 + '%"></i></div>' +
        '<div class="o-lines">' + o.lines.map(function (l) { return '<span class="' + (l[2] ? 'ok' : '') + '">' + (l[2] ? ico(IC.check, 13) : '') + esc(l[0]) + ' <b>' + esc(l[1]) + '</b></span>'; }).join('') +
        '<span class="o-sc" data-tip="' + (S.over ? 'Final.' : 'Where you would finish if the run ended today.') + ' Business: cash, revenue growth, client satisfaction. People: who stayed, practices gained, morale, alignment, cohesion.">Business <b>' + sc.business + '</b> · People <b>' + sc.people + '</b></span></div></div>' +
        '<div class="o-r"><b' + num('obj', o.pct, 'pct') + '>' + p100 + '%</b><small>of the way</small></div></section>';
    }

    /* Money */
    var running = sum.payroll + sum.benefits + sum.rent + sum.upkeep + E.overhead(S), payAll = sum.payroll + sum.benefits, kc = E.knowOf ? E.knowOf(S, 'credit') : { v: E.credit(S) };
    var burn = sum.weeks ? -sum.profit4 / sum.weeks : 0, wl = burn > 0 ? Math.max(0, Math.round((S.cash + (kc ? kc.v : 0)) / burn)) : null;
    var cashState = S.cash < 0 || (sum.runway != null && sum.runway < 10) ? 'bad' : (sum.runway != null && sum.runway < 20) ? 'warn' : '';
    var money = card('money', IC.money, 'Money', [
      big({ label: 'Cash', val: baht(S.cash), n: num('cash', S.cash, 'baht'), sub: wl != null ? 'about ' + wl + ' weeks left' + (kc ? '' : ' on cash alone') : sum.weeks ? 'not burning cash' : 'in the bank', series: col('cash'), k: 'cash', state: cashState }),
      big({ label: sum.profit4 >= 0 ? 'Profit, 4 weeks' : 'Loss, 4 weeks', val: baht(Math.abs(sum.profit4)), n: num('profit', Math.abs(sum.profit4), 'baht'), sub: sum.weeks ? 'revenue ' + baht(sum.rev4) : 'no weeks run yet', series: H.map(function (x) { return x.rev - x.cost; }), k: 'revenue', state: !sum.weeks ? '' : sum.profit4 >= 0 ? 'good' : 'bad' }),
      big({ label: 'Revenue, last week', val: last ? baht(last.rev) : '-', n: last ? num('rev', last.rev, 'baht') : '', sub: last ? 'delivered and billed' : 'no weeks run yet', series: col('rev') }),
      big({ label: 'Costs a month', val: baht(running), n: num('costs', running, 'baht'), sub: 'pay is ' + pc(payAll / Math.max(1, running)) + ' of it', series: col('cost'), k: 'costs' })
    ], [
      sm({ label: 'Pay, benefits', val: baht(payAll) }), sm({ label: 'Rent, systems', val: baht(sum.rent + sum.upkeep + E.overhead(S)) }), sm({ label: 'Credit line', val: kc ? baht(kc.v) : '?', sub: kc ? '' : 'not reported yet' })
    ]);

    /* People */
    var openT = 0; S.order.forEach(function (id) { var q = S.pos[id]; if (id !== 'ceo' && !q.holder) q.tasks.forEach(function (t) { if (!E.doerOf(S, q, t)) openT++; }); });
    var mo = U.kv(S, 'morale'), stx = U.kv(S, 'stress');
    var seen = E.people(S).filter(function (p) { return p.id !== 'ceo' && E.working(p) && E.loadKnown(S, p); }), ov = seen.filter(function (p) { return E.loadView(S, p).L > 1.1; }).length;
    var sg = E.skillStats9 ? E.skillStats9(S) : null;
    var people = card('people', IC.people, 'People', [
      big({ label: 'People', val: String(sum.head), n: num('head', sum.head, 'int'), tag: sum.vacancies ? '<span class="vac12">' + sum.vacancies + ' vacant</span>' : '', sub: 'desks ' + E.headAt(S, 'hq') + ' of ' + E.officeCap(S, 'hq') + (sum.vacancies ? '' : ' · no vacancy'), series: col('head'), k: 'vacancies' }),
      big({ label: 'Morale', val: mo.val, n: mo.k ? num('morale', mo.v, 'int', mo.k.q === 'rough' ? '~' : '') : '', sub: mo.sub, series: mo.series, k: 'morale', state: mo.k ? h.moodCls(mo.v) : '' }),
      big({ label: (IC.cohesion ? ico(IC.cohesion, 13) + ' ' : '') + 'Cohesion', val: String(Math.round(sum.coh)), n: num('coh', sum.coh, 'int'), sub: 'across teams', series: H.map(function (x) { return x.coh * 100; }), k: 'cohesion', extra: h.infoBtn('cohesion') }),
      big({ label: (IC.workload9 ? ico(IC.workload9, 13) + ' ' : '') + 'Workload', val: seen.length ? ov + ' over' : '?', sub: seen.length ? ov + ' of ' + seen.length + ' people seen are over their hours' : 'not seen yet: 1:1s and walks show it', k: 'workload', state: ov ? 'warn' : '' })
    ], [
      sm({ label: 'Stress', val: stx.val, state: stx.k ? h.stressCls(stx.v) : '' }), sm({ label: (IC.align9 ? ico(IC.align9, 12) + ' ' : '') + 'Alignment', val: String(Math.round(sum.align)), k: 'alignment' }),
      sg ? sm({ label: (IC.skills9 ? ico(IC.skills9, 12) + ' ' : '') + 'Skills', val: sg.blocked.length + ' gap' + (sg.blocked.length === 1 ? '' : 's'), k: 'skills', state: sg.blocked.length > 3 ? 'warn' : '', extra: U.skillsBtn10 ? U.skillsBtn10(S) : '' }) : '',
      sm({ label: 'Uncovered', val: openT + ' task' + (openT === 1 ? '' : 's'), state: openT ? 'warn' : '' })
    ].filter(Boolean));

    /* Operations */
    var okRate = last ? last.ok / Math.max(1, last.ok + last.fail) : null, cap = U.kv(S, 'cap', baht), wt = E.knowOf(S, 'wait'), sat = U.kv(S, 'sat'), cr = U.kv(S, 'compliance');
    var act = E.activeClients ? E.activeClients(S) : [], kp = E.knowOf(S, 'pipeline'), pipe = (S.clients || []).filter(function (c) { return c.st === 'lead' || c.st === 'proposal'; }).length;
    var ops = card('ops', IC.ops, 'Operations', [
      big({ label: 'Tasks landed', val: okRate == null ? '-' : pc(okRate), n: okRate == null ? '' : num('ok', okRate, 'pct'), sub: last ? last.ok + ' of ' + (last.ok + last.fail) + ' last week' : 'no weeks run yet', series: H.map(function (x) { return x.ok / Math.max(1, x.ok + x.fail) * 100; }), k: 'productivity', state: okRate == null ? '' : okRate >= 0.93 ? 'good' : okRate >= 0.85 ? 'warn' : 'bad' }),
      big({ label: (IC.clients ? ico(IC.clients, 13) + ' ' : '') + 'Clients', val: String(act.length), n: num('clients', act.length, 'int'), sub: baht(E.clientsMonthly(S)) + ' a month', k: 'accounts' }),
      big({ label: 'Delivery capacity', val: cap.val, n: cap.k ? num('cap', cap.v, 'baht', cap.k.q === 'rough' ? '~' : '') : '', sub: cap.sub, series: cap.series, k: 'delivery', state: wt && wt.v > 4 ? 'warn' : '' }),
      big({ label: 'New deals', val: last ? baht(last.sales) : '-', n: last ? num('sales', last.sales, 'baht') : '', sub: last ? 'signed last week' : 'no weeks run yet', series: col('sales'), k: 'sales' })
    ], [
      sm({ label: 'Satisfaction', val: sat.val, k: 'clients' }), sm({ label: 'Compliance', val: cr.val, k: 'compliance', state: cr.k && cr.v > 60 ? 'bad' : '', extra: U.compTip10 ? U.compTip10() : '' }),
      sm({ label: 'Waiting', val: wt ? (wt.q === 'rough' ? '~' : '') + wt.v.toFixed(1) + ' wk' : '?', state: wt && wt.v > 4 ? 'warn' : '' }), sm({ label: 'Pipeline', val: kp ? pipe + ' open' : '?' })
    ]);

    /* the market: outside your control, still a focus or a topic */
    var dem = E.demandNow(S), dPrev = H.length > 4 ? H[H.length - 5].demand : 1, unc = S.meters.uncertainty, shock = S.shocks.slice().sort(function (a, b) { return b.weeks - a.weeks; })[0], gap = 0, all = E.people(S);
    all.forEach(function (p) { gap += E.payGap(S, p); }); gap = all.length ? gap / all.length : 0;
    var market = '<section class="card12 market"><header><span class="ci">' + ico(IC.globe, 16) + '</span><h3>Market</h3><small>Outside your control. You can still make it a focus, or a topic.</small></header><div class="g4t n4 wide">' +
      sm({ label: ico(IC.demand, 12) + ' Demand', val: pc(dem), sub: (dem - dPrev > 0.01 ? 'rising' : dem - dPrev < -0.01 ? 'falling' : 'steady') + (shock ? ' · ' + (shock.amt < 0 ? 'slowdown' : 'lift') + ', ' + shock.weeks + ' wk left' : ''), k: 'demand', state: dem < 0.92 ? 'warn' : '' }) +
      sm({ label: ico(IC.tag, 12) + ' Client prices', val: pc(S.idx.price), sub: 'against the start of the year', k: 'prices' }) +
      sm({ label: ico(IC.coins, 12) + ' Market pay', val: pc(S.idx.pay), sub: 'your people: ' + h.sgn(gap) + ' against it', k: 'marketpay', state: gap < -0.06 ? 'warn' : '' }) +
      sm({ label: ico(IC.cloud, 12) + ' Uncertainty', val: String(Math.round(unc)), sub: S.lastTownhall ? 'last town hall: week ' + S.lastTownhall : 'no town hall yet', k: 'uncertainty', state: unc > 50 ? 'bad' : unc > 35 ? 'warn' : '' }) + '</div></section>';

    return '<div class="page dash12" data-scroll="dash"><h1>Dashboard</h1><div class="top12">' + obj + needs + '</div>' + fbar +
      '<div class="cards12">' + money + people + ops + '</div>' + market + dirs + tail + '</div>';
  };

  /* big numbers count up, in under a second, when the page opens or a value changes; not with reduced motion */
  var shown = {}, wasOpen = false;
  function still() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  var after = U.afterRender;
  U.afterRender = function () {
    if (after) after.apply(this, arguments);
    var root = document.querySelector('.dash12'), open = !!root, fresh = open && !wasOpen; wasOpen = open; if (!open) return;
    if (fresh && !still() && !window.PO_NO_COUNTUP) root.classList.add('in12');                 /* the bars grow in with the numbers */
    var els = root.querySelectorAll('[data-cu]');
    for (var i = 0; i < els.length; i++) (function (el) {
      var id = el.getAttribute('data-id'), to = +el.getAttribute('data-cu'), f = FMT[el.getAttribute('data-fmt')] || FMT.int, pre = el.getAttribute('data-pre') || '', from = fresh ? 0 : shown[id];
      shown[id] = to; if (still() || window.PO_NO_COUNTUP || from == null || from === to) return;
      var t0 = performance.now(), ms = 700; UI.counted12 = (UI.counted12 || 0) + 1;
      (function tick(now) { if (!el.isConnected) return; var k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = pre + f(from + (to - from) * e); if (k < 1) requestAnimationFrame(tick); })(t0);
    })(els[i]);
  };
})();
