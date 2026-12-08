"""v0.5.1 screens: Dashboard groups of one size and a Market card, the week report window, the calendar keeps its place,
the interviewed sign, market topics in a 1:1, bold names in lists, and the styles for all of it."""
from patchlib import rep, after, before, region, done

V = 'ui-v5.js'

# ---- icons
rep(V, "    grid: '<rect x=\"3\" y=\"3\" width=\"7\" height=\"9\" rx=\"1.500\"/>", "    globe: '<circle cx=\"12\" cy=\"12\" r=\"8.500\"/><path d=\"M3.500 12h17M12 3.500c2.400 2.300 3.700 5.200 3.700 8.500s-1.300 6.200-3.700 8.500c-2.400-2.300-3.700-5.200-3.700-8.500s1.300-6.200 3.700-8.500z\"/>',\n    grid: '<rect x=\"3\" y=\"3\" width=\"7\" height=\"9\" rx=\"1.500\"/>", tag='globe icon')

# ---- N12: bold in the lists
rep(V, "'</span><span class=\"f-x\">' + esc(f.x) + '</span></li>'; }", "'</span><span class=\"f-x\">' + h.rich(f.x) + '</span></li>'; }", tag='rpLi rich')
rep(V, "ico(IC[a.ic] || IC.warn, 15) + '<span>' + esc(a.text) + '</span><button class=\"icon-btn sm\" data-act=\"tab\"", "ico(IC[a.ic] || IC.warn, 15) + '<span>' + h.rich(a.text) + '</span><button class=\"icon-btn sm\" data-act=\"tab\"", tag='alert rich')
rep(V, "ico(IC.clock, 15) + '<span>' + esc(E.backlogTitle(S, x)) + ' <span class=\"muted small\">by week '", "ico(IC.clock, 15) + '<span>' + h.rich(E.backlogTitle(S, x)) + ' <span class=\"muted small\">by week '", tag='todo rich')
rep(V, "ins.map(function (i) { return '<p><span class=\"when\">W' + i.w + '</span> ' + esc(i.x) + '</p>'; }).join('') : '<p class=\"muted\">Nothing yet. Book a conversation.</p>')",
    "ins.map(function (i) { return '<p><span class=\"when\">W' + i.w + '</span> ' + h.rich(i.x) + '</p>'; }).join('') : '<p class=\"muted\">Nothing yet. Book a conversation.</p>')", tag='insight rich')
rep(V, "'\"><h4>' + esc(E.backlogTitle(S, x)) + '</h4>' + extra + '<div class=\"bl-act\">", "'\"><h4>' + h.rich(E.backlogTitle(S, x)) + '</h4>' + extra + '<div class=\"bl-act\">", tag='bl-card rich')
# (the order row keeps its whole title bold: one <b> per row there is a block)

# ---- N11: the week report is a window. The summary on top, then each day, then what closed the week.
rep(V, "  function runSummary(S, wk) {\n    var r = S.report; if (!r || r.week !== wk) return '';", "  function runSummary(S, wk, top) {\n    var r = S.report; if (!r || r.week !== wk) return '';", tag='runSummary arg')
rep(V, "      (close.length ? '<ul class=\"rp-l close\">' + close.slice(-14).map(rpLi).join('') + '</ul>' : '') + '</div>';\n  }",
    "      (close.length && !top ? '<ul class=\"rp-l close\">' + close.slice(-14).map(rpLi).join('') + '</ul>' : '') + '</div>';\n  }", tag='runSummary close')
rep(V, "  U.dialogs.week = function () { return ''; };", r"""  var FULL_DAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  U.dialogs.week = function (S, d) {
    var wk = d.week, r = S.report;
    if (!r || r.week !== wk) return dlg('Week ' + wk, '', '<div class="empty">That report is no longer here. The log on Results has every line.</div>', '<button class="btn primary" data-act="closeDlg">Close</button>');
    var lines = S.feed.filter(function (f) { return f.w === wk; }), did = S.dayLog && S.dayLog.w === wk ? S.dayLog.d : [];
    var days = FULL_DAY.map(function (dn, i) {
      var ls = lines.filter(function (f) { return f.d === i && !f.end; }), seen = {}, bl = (did[i] || []).filter(function (x) { if (seen[x.l]) return false; seen[x.l] = 1; return true; });
      var blocks = bl.length ? '<div class="rp-blocks">' + bl.map(function (x) { return '<span class="' + (x.t === 'event' ? 'event' : '') + '">' + ico(IC[D.BLOCK_IC[x.t]] || IC.cal, 12) + esc(x.l) + '</span>'; }).join('') + '</div>' : '';
      return '<section class="wr-day' + (ls.length || bl.length ? '' : ' quiet') + '"><header><b>' + dn + '</b>' + (ls.length ? '<span class="count">' + ls.length + ' update' + (ls.length === 1 ? '' : 's') + '</span>' : '') + '</header>' + blocks +
        (ls.length ? '<ul class="rp-l">' + ls.map(rpLi).join('') + '</ul>' : '<div class="rp-none">' + (bl.length ? 'Nothing else to report.' : 'Nothing booked, nothing to report.') + '</div>') + '</section>';
    }).join('');
    var close = lines.filter(function (f) { return f.end; });
    var end = close.length ? '<section class="wr-day end"><header><b>End of the week</b><span class="count">' + close.length + ' update' + (close.length === 1 ? '' : 's') + '</span></header><ul class="rp-l">' + close.map(rpLi).join('') + '</ul></section>' : '';
    return dlg('Week ' + wk + ' report', 'Day by day', '<div class="wr">' + runSummary(S, wk, true) + '<div class="wr-days">' + days + end + '</div></div>',
      '<button class="btn" data-act="logAll" data-ic="list">Full log</button><span class="top-gap"></span><button class="btn primary" data-act="planNext" data-ic="cal">Plan week ' + S.week + '</button>', true);
  };
  U.ACT.weekReport = function () { var S = U.state; if (S.report) { UI.dlg = { type: 'week', week: S.report.week }; UI.bell = false; render(); } };""", tag='week dialog')
rep(V, "  U.ACT.logAll = function () { U.go('results'); UI.run = null; UI.bell = false; UI.lv = 'activity'; render();", "  U.ACT.logAll = function () { U.go('results'); UI.run = null; UI.dlg = null; UI.bell = false; UI.lv = 'activity'; render();", tag='logAll closes window')

# ---- N4 + N5: three groups of one size (one wide tile, then four), and the market on a line of its own
region(V, "    var money = group('money', IC.money, 'Money',", "    var depts = h.units().map(function (d) {", r"""    function has(k) { return H.length && H.every(function (x) { return x[k] != null; }); }
    function word(dv, eps) { return dv > eps ? 'rising' : dv < -eps ? 'falling' : 'steady'; }
    var payAll = sum.payroll + sum.benefits, wait = last && last.cap ? S.backlogTHB / last.cap : null;
    var money = group('money', IC.money, 'Money',
      stat('Cash', baht(S.cash), sum.runway != null ? 'about ' + Math.max(0, Math.round(sum.runway)) + ' weeks left' : 'credit line ' + baht(E.credit(S)), col('cash'), true, '', 'cash', cashState, true) +
      stat(sum.profit4 >= 0 ? 'Profit, 4 weeks' : 'Loss, 4 weeks', baht(Math.abs(sum.profit4)), sum.weeks ? 'revenue ' + baht(sum.rev4) : 'no weeks run yet', H.map(function (x) { return x.rev - x.cost; }), true, '', 'revenue', !sum.weeks ? '' : sum.profit4 >= 0 ? 'good' : 'bad') +
      stat('Revenue, last week', last ? baht(last.rev) : '-', last ? 'delivered and billed' : 'no weeks run yet', col('rev'), true) +
      stat('Costs a month', baht(running), 'rent and systems ' + baht(sum.rent + sum.upkeep + E.OVERHEAD), null, false, '', 'costs') +
      stat('Pay and benefits', baht(payAll), pc(payAll / Math.max(1, running)) + ' of your costs', null, false));
    var pplG = group('people', IC.people, 'People',
      stat('People', sum.head, 'desks ' + E.headAt(S, 'hq') + ' of ' + E.officeCap(S, 'hq') + (sum.vacancies ? ' · <b class="bad-t">' + sum.vacancies + ' vacant</b>' + (openT ? ', ' + openT + ' task' + (openT === 1 ? '' : 's') + ' uncovered' : '') : ' · no vacancy'), col('head'), true, '', 'vacancies', '', true) +
      stat('Morale', Math.round(sum.morale), '', col('morale'), true, '', 'morale', h.moodCls(sum.morale)) +
      stat('Stress', Math.round(sum.stress), '', col('stress'), false, '', null, h.stressCls(sum.stress)) +
      stat('Cohesion', Math.round(sum.coh), '', H.map(function (x) { return x.coh * 100; }), true, h.infoBtn('cohesion'), 'cohesion') +
      stat('Alignment', Math.round(sum.align), '', col('align'), true, '', 'alignment'));
    var ops = group('ops', IC.ops, 'Operations',
      stat('Tasks landed', okRate == null ? '-' : pc(okRate), last ? last.ok + ' of ' + (last.ok + last.fail) + ' last week' : 'no weeks run yet', H.map(function (x) { return x.ok / Math.max(1, x.ok + x.fail) * 100; }), true, '', 'productivity', okRate == null ? '' : okRate >= .93 ? 'good' : okRate >= .85 ? 'warn' : 'bad', true) +
      stat('New deals', last ? baht(last.sales) : '-', last ? 'signed last week' : 'no weeks run yet', col('sales'), true, '', 'sales') +
      stat('Delivery capacity', last ? baht(last.cap) : '-', last ? (wait >= .05 ? wait.toFixed(1) + ' weeks of signed work waiting' : 'no signed work waiting') : 'no weeks run yet', col('cap'), true, '', 'delivery', wait != null && wait > 4 ? 'warn' : '') +
      stat('Client satisfaction', Math.round(S.meters.sat), '', col('sat'), true, '', 'clients') +
      stat('Compliance risk', Math.round(S.meters.compliance), S.meters.compliance > 60 ? 'inspections will go badly' : '', null, false, '', 'compliance', S.meters.compliance > 60 ? 'bad' : ''));
    /* the market: nothing here is yours to change, so it has its own line. It can still be a focus and a 1:1 topic. */
    var dem = E.demandNow(S), dPrev = H.length > 4 ? H[H.length - 5].demand : 1, unc = S.meters.uncertainty, shock = S.shocks.slice().sort(function (a, b) { return b.weeks - a.weeks; })[0];
    var gapAll = 0, everyone = E.people(S); everyone.forEach(function (p) { gapAll += E.payGap(S, p); }); gapAll = everyone.length ? gapAll / everyone.length : 0;
    var market = '<section class="grp-card market"><header><span class="gi">' + ico(IC.globe, 16) + '</span><h3>Market</h3><small>Outside your control. You can still make it a focus, or a topic.</small></header><div class="grp-tiles mkt">' +
      stat(ico(IC.demand, 13) + ' Demand', pc(dem), word(dem - dPrev, .01) + (shock ? ' · ' + (shock.amt < 0 ? 'slowdown' : 'lift') + ', ' + shock.weeks + ' wk left' : ''), H.map(function (x) { return x.demand * 100; }), true, '', 'demand', dem < .92 ? 'warn' : '') +
      stat(ico(IC.tag, 13) + ' Client prices', pc(S.idx.price), 'against the start of the year', has('price') ? H.map(function (x) { return x.price * 100; }) : null, true, '', 'prices') +
      stat(ico(IC.coins, 13) + ' Market pay', pc(S.idx.pay), 'your people: ' + h.sgn(gapAll) + ' against it', has('mpay') ? H.map(function (x) { return x.mpay * 100; }) : null, false, '', 'marketpay', gapAll < -.06 ? 'warn' : '') +
      stat(ico(IC.cloud, 13) + ' Uncertainty', Math.round(unc), S.lastTownhall ? 'last town hall: week ' + S.lastTownhall : 'no town hall yet', col('unc'), false, '', 'uncertainty', unc > 50 ? 'bad' : unc > 35 ? 'warn' : '') + '</div></section>';
""", tag='dashboard groups')
rep(V, "      '<div class=\"grp-row\">' + money + pplG + ops + '</div>' +", "      '<div class=\"grp-row\">' + money + pplG + ops + '</div><div class=\"grp-row one\">' + market + '</div>' +", tag='market row')

# ---- N6: the calendar keeps the spot you were looking at, down and across
rep(V, "pds = P ? E.describeBlock(S, P.b) : null, moving = P && P.from != null, grid = U.cal.gridHtml(S, P), placeBar = '';",
    "pds = P ? E.describeBlock(S, P.b) : null, moving = P && P.from != null, grid = U.cal.gridHtml(S, P).replace('<div class=\"cal-grid', '<div data-scroll=\"calgrid\" class=\"cal-grid'), placeBar = '';", tag='grid scroll key')
rep(V, "    return '<div class=\"cal-wrap' + (UI.run ? ' running' : '') + '\"><div class=\"cal-main\" data-scroll=\"cal\"><h1>Calendar</h1>' +",
    "    return '<div class=\"cal-wrap' + (UI.run ? ' running' : '') + '\" data-scroll=\"calwrap\"><div class=\"cal-main\" data-scroll=\"cal\"><h1>Calendar</h1>' +", tag='wrap scroll key')
rep(V, "'<span class=\"top-gap\"></span><button class=\"btn small primary\" data-act=\"addAny\">+ Book your time</button>",
    "'<span class=\"top-gap\"></span>' + (S.report && S.report.week === S.week - 1 ? '<button class=\"icon-btn sm bd\" data-act=\"weekReport\" data-tip=\"Last week, day by day\" aria-label=\"Last week, day by day\">' + ico(IC.doc, 16) + '</button>' : '') + '<button class=\"btn small primary\" data-act=\"addAny\">+ Book your time</button>", tag='report button')

# ---- N7: an interviewed candidate carries a sign you cannot miss
M = 'ui-more.js'
rep(M, "    var need = {}; q.tasks.forEach(function (t) { need[t.skill] = Math.max(need[t.skill] || 0, t.req); });", "    var need = {}; (q.tasks.length ? q.tasks : q.reliefTasks || []).forEach(function (t) { need[t.skill] = Math.max(need[t.skill] || 0, t.req); });", tag='cand need')
rep(M, "    return '<div class=\"card cand' + (c.interviewed ? ' seen' : '') + '\"><div class=\"cand-h\">' + h.avatar(p) +",
    "    return '<div class=\"card cand' + (c.interviewed ? ' seen' : '') + '\"><div class=\"cand-flag ' + (c.interviewed ? 'yes' : 'no') + '\">' + ico(c.interviewed ? IC.check : IC.help, 14) + '<b>' + (c.interviewed ? 'Interviewed' : 'Not interviewed yet') + '</b>' + (at >= 0 ? '<span>' + ico(IC.mic, 12) + (c.interviewed ? 'again ' : '') + h.slotName(at) + '</span>' : '') + '</div><div class=\"cand-h\">' + h.avatar(p) +", tag='cand flag')
rep(M, "(c.interviewed ? traitPills(p) : '<span class=\"pill unk\">Not interviewed</span>')", "(c.interviewed ? traitPills(p) : '<span class=\"pill unk\">Traits unknown</span>')", tag='cand pill')

# ---- N5: the market is a topic in a 1:1
C = 'ui-cal.js'
rep(C, "    var dash = '<h4>A figure from the dashboard</h4><div class=\"chips topic-chips\">' + tp.dash.map(function (x) { return '<button class=\"chip' + (on('dash', x.v) ? ' on' : '') + '\" data-act=\"pickTopic\" data-k=\"dash\" data-v=\"' + x.v + '\" data-label=\"' + esc(x.label) + '\">' + esc(x.label) + '</button>'; }).join('') + '</div>';",
    "    var mkk = D.MARKET_KEYS || [];\n    function tchips(list) { return '<div class=\"chips topic-chips\">' + list.map(function (x) { return '<button class=\"chip' + (on('dash', x.v) ? ' on' : '') + '\" data-act=\"pickTopic\" data-k=\"dash\" data-v=\"' + x.v + '\" data-label=\"' + esc(x.label) + '\">' + esc(x.label) + '</button>'; }).join('') + '</div>'; }\n    var dash = '<h4>A figure from the dashboard</h4>' + tchips(tp.dash.filter(function (x) { return mkk.indexOf(x.v) < 0; })) + '<h4>The market, outside your control</h4>' + tchips(tp.dash.filter(function (x) { return mkk.indexOf(x.v) >= 0; }));", tag='market topics')

# ---- styles
after('style.css', ".result h5 { font-family: var(--display); font-size: 13.5px; }\n", "")
import io, os
css = r"""
/* ===== v0.5.1 ===== */
/* Dashboard: three groups of one size (a wide tile, then four), and the market on its own line */
.grp-row { align-items: stretch; }
.grp-row.one { grid-template-columns: minmax(0, 1fr); margin-top: var(--gapx); }
.grp-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: minmax(92px, 1fr); }
.grp-tiles .stat { min-height: 0; }
.grp-tiles .stat.wide { grid-column: 1 / -1; min-height: 0; }
.grp-card.market { border-top: 3px solid #6B7F86; } .grp-card.market .gi { background: #6B7F86; }
.grp-tiles.mkt { grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(88px, auto); }
.stat-k > span > svg { vertical-align: -2px; color: var(--ink-3); }
@media (max-width: 1180px) { .grp-tiles { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (max-width: 900px) { .grp-tiles, .grp-tiles.mkt { grid-template-columns: repeat(2, minmax(0, 1fr)); } .grp-card header small { display: none; } }

/* Org Explorer: one-line bar, notes on the chart, soft edges where the chart goes on */
.ox-bar.one { flex-wrap: nowrap; }
.ox-bar .seg { flex-wrap: nowrap; flex: none; }
.cv-top { position: absolute; left: 12px; top: 10px; z-index: 7; display: flex; align-items: center; gap: 8px; max-width: calc(100% - 24px); font-size: 11.5px; color: var(--ink-2); pointer-events: none; }
.cv-top > * { pointer-events: auto; }
.cv-top > span { background: rgba(251, 252, 251, .94); border: 1px solid var(--rule); border-radius: 10px; padding: 4px 9px; }
.seg.eyes { background: var(--sheet); } .seg.eyes button { padding: 5px 8px; display: grid; place-items: center; }
.canvas::after { content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 6;
  background: linear-gradient(to top, rgba(23, 38, 41, var(--mb, 0)), transparent 30px), linear-gradient(to bottom, rgba(23, 38, 41, var(--mt, 0)), transparent 30px),
    linear-gradient(to left, rgba(23, 38, 41, var(--mr, 0)), transparent 30px), linear-gradient(to right, rgba(23, 38, 41, var(--ml, 0)), transparent 30px); }
.canvas.more-b { --mb: .14; } .canvas.more-t { --mt: .14; } .canvas.more-r { --mr: .14; } .canvas.more-l { --ml: .14; }
@media (max-width: 900px) {
  .ox-bar { padding: 8px 10px; gap: 8px; }
  .ox-bar .seg.io button.has-ic { flex-direction: column; gap: 2px; padding: 5px 9px 4px; font-size: 10px; line-height: 1.15; }
  .ox-bar .seg.io button.has-ic .count { margin-left: 0; }
  .ox-bar.one .seg.layers { flex: 1; min-width: 0; } .ox-bar.one .seg.layers button { flex: 1; min-width: 0; justify-content: center; }
  .ox-bar.list { flex-wrap: wrap; } .ox-bar.list .filters { flex-basis: 100%; }
  /* the chart fills what is left of the screen; nothing below it is cut by a fixed height */
  .ox-main.dr-open, .ox-main.dr-closed, .ox-main.dr-none { display: flex; flex-direction: column; overflow: hidden; }
  .ox .canvas { flex: 1; height: auto; min-height: 0; }
  .ox-main.list .list-main { flex: 1; min-height: 0; }
  .cv-top { left: 8px; top: 8px; }
  /* the profile sheet: it follows the finger on its handle */
  .ox aside.drawer { height: 30px; overflow: hidden; transition: height .2s var(--ease); }
  .ox aside.drawer.open { height: 60dvh; }
  .ox aside.drawer.dragging { transition: none; }
  .ox aside.drawer:not(.open):not(.dragging) .drawer-b { display: none; }
  .drawer-tab { left: 0; top: 0; transform: none; width: 100%; height: 30px; border-radius: 0; background: transparent; color: transparent; cursor: grab; touch-action: none; display: grid; place-items: center; }
  .drawer-tab:hover { background: transparent; }
  .drawer-tab svg { display: none; }
  .drawer-tab::before { content: ""; width: 46px; height: 5px; border-radius: 3px; background: var(--ink-3); opacity: .7; }
  .drawer-b { padding-top: 34px; height: 100%; }
  .drawer .pane-x { z-index: 9; }
}

/* the week report window */
.dlg-b ul.rp-l { padding-left: 0; margin-bottom: 0; }
.wr .rp-sum { margin-bottom: 12px; } .wr .rp-sum h4 { display: none; }
.wr-days { display: flex; flex-direction: column; gap: 8px; }
.wr-day { border: 1px solid var(--rule); border-radius: 12px; background: #fff; padding: 9px 12px 10px; }
.wr-day header { display: flex; align-items: center; gap: 8px; margin-bottom: 2px; }
.wr-day header b { font-family: var(--display); font-size: 13.5px; }
.wr-day header .count { font-family: var(--mono); font-size: 10.5px; color: var(--ink-3); margin-left: auto; }
.wr-day.quiet { background: transparent; border-style: dashed; padding: 6px 12px; }
.wr-day.end { border-color: var(--gold); }
.wr-day .rp-l li { font-size: 12.5px; }
.f-x b, .rp-l b, .alert-row b { font-weight: 600; color: var(--ink); }

/* recruitment: the interviewed sign */
.cand { position: relative; overflow: hidden; }
.cand-flag { display: flex; align-items: center; gap: 6px; margin: -12px -14px 10px; padding: 6px 12px; font-size: 11.5px; border-bottom: 1px solid var(--rule); }
.cand-flag b { font-family: var(--display); font-weight: 600; letter-spacing: .02em; }
.cand-flag span { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; font-family: var(--mono); font-size: 10.5px; }
.cand-flag.yes { background: var(--ok); color: #fff; border-bottom-color: var(--ok); }
.cand-flag.no { background: var(--paper); color: var(--ink-3); }
.cand.seen { border-color: var(--ok); box-shadow: 0 0 0 1px var(--ok); }
"""
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'style.css')
done()
with io.open(p, encoding='utf8') as fh: t = fh.read()
if '/* ===== v0.5.1 ===== */' not in t:
    with io.open(p, 'w', encoding='utf8') as fh: fh.write(t.rstrip('\n') + '\n' + css)
    print('appended v0.5.1 styles')
