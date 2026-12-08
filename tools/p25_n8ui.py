"""v0.6 note 8 (screens): a Clients page with the week's direction per team, the sales and delivery pipelines,
every client with its account owner, and capacity per person and team. Dashboard satisfaction tile shows the client count."""
from patchlib import rep, after, before, done

# nav: the bottom bar's More is lit on the Clients page too; the short label
rep('ui-v5.js', "var SHORT = { dashboard: 'Home', calendar: 'Calendar', org: 'Org', recruit: 'Recruit', 'company-hub': 'Hub', results: 'Results' };",
    "var SHORT = { dashboard: 'Home', calendar: 'Calendar', org: 'Org', recruit: 'Recruit', clients: 'Clients', 'company-hub': 'Hub', results: 'Results' };", tag='short')
rep('ui-v5.js', "(['company-hub', 'results'].indexOf(UI.tab) >= 0 ? ' on' : '')", "(['clients', 'company-hub', 'results'].indexOf(UI.tab) >= 0 ? ' on' : '')", tag='more on')
# dashboard: the satisfaction tile says how many clients and what they pay
rep('ui-v5.js', "stat('Client satisfaction', Math.round(S.meters.sat), '', col('sat'), true, '', 'clients')",
    "stat('Client satisfaction', Math.round(S.meters.sat), E.activeClients ? E.activeClients(S).length + ' clients, ' + baht(E.clientsMonthly(S)) + ' a month' : '', col('sat'), true, '', 'clients')", tag='dash tile')

before('ui-v6.js', "  /*V6-UI*/", r"""  /* ---------- Note 8: the Clients page: directions, both pipelines, every client, capacity ---------- */
  (function () {
    var at = U.TABS.length; U.TABS.forEach(function (t, i) { if (t.id === 'recruit') at = i + 1; });
    if (!U.TABS.some(function (t) { return t.id === 'clients'; })) U.TABS.splice(at, 0, { id: 'clients', label: 'Clients', icon: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M3 13h18"/>' });
  })();
  function satWord(v) { return v >= 70 ? 'Happy' : v >= 55 ? 'Content' : v >= 45 ? 'Cooling' : v >= 32 ? 'Unhappy' : 'About to leave'; }
  function satCls(v) { return v >= 55 ? 'good' : v >= 45 ? 'warn' : 'bad'; }
  U.satWord = satWord;
  function loadWord(L) { return L > 1.15 ? ['Overloaded', 'bad'] : L > 1.02 ? ['Heavy', 'warn'] : ['Room', 'good']; }
  function lastDir(S, d) { for (var i = S.feed.length - 1; i >= 0; i--) { var f = S.feed[i]; if (f.dir === d) return 'Week ' + f.w + ': ' + f.x.replace(/^[^ ]+( [^ ]+)? went for /, 'went for '); } return ''; }
  function kpi(k, v, sub, cls) { return '<div class="cl-kpi' + (cls ? ' ' + cls : '') + '"><span>' + k + '</span><b>' + v + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; }

  function dirCard(S) {
    var rows = E.DIR_TEAMS.map(function (d) {
      var x = (S.dirs && S.dirs[d]) || {}, p = E.dirHead(S, d), u = E.unit(S, d), v = x.v;
      var who = x.by === 'you' ? '<span class="dir-by you">Your call</span>' : p ? '<span class="dir-by">' + esc(first(p.name)) + '\'s call</span>' : '<span class="dir-by none">No head</span>';
      var seg = E.DIRS[d].map(function (o) { return '<button data-act="dirSet" data-d="' + d + '" data-v="' + o.id + '" aria-pressed="' + (v === o.id) + '" data-tip="' + esc(o.tip) + '"' + (S.over ? ' disabled' : '') + '>' + esc(o.en) + '</button>'; }).join('');
      var hint = '';
      if (x.by === 'you' && p) hint = (x.headV && x.headV !== v ? '<span class="small muted">' + esc(first(p.name)) + ' would go for ' + esc(E.dirName(d, x.headV).toLowerCase()) + '.</span> ' : '') + '<button class="btn small" data-act="dirSet" data-d="' + d + '" data-v="head"' + (S.over ? ' disabled' : '') + '>Let ' + esc(first(p.name)) + ' decide</button>';
      else if (!p && !v) hint = '<span class="small muted">Nobody leads this team. Pick a direction or leave it.</span>';
      var last = lastDir(S, d);
      return '<div class="dir-row" data-d="' + d + '"><div class="dir-h"><b>' + esc(u.en) + '</b>' + who + '</div>' +
        '<div class="seg small dir-seg" role="group" aria-label="' + esc(u.en) + ' direction">' + seg + '</div>' +
        (hint ? '<div class="dir-hint">' + hint + '</div>' : '') + (last ? '<div class="dir-res small muted">' + esc(last) + '</div>' : '') + '</div>';
    }).join('');
    var yours = E.DIR_TEAMS.filter(function (d) { return S.dirs && S.dirs[d] && S.dirs[d].by === 'you'; }).length;
    return '<div class="card dir-card"><h3>' + ico(IC.target, 15) + ' This week\'s direction <span>' + (yours ? yours + ' set by you' : 'all left to the heads') + '</span></h3>' +
      '<p class="small muted dir-note">Each head picks a direction for their team every week. Overrule one and it stays your call until you hand it back. Heads mind being overruled, more when they were right.</p>' + rows + '</div>';
  }

  function pipeCard(S) {
    var cs = S.clients || [], wk = S.week;
    function col(title, list, tip, cls) {
      var sum = 0; list.forEach(function (c) { sum += c.mo; });
      return '<div class="pipe-col ' + cls + '"><div class="pipe-k" data-tip="' + esc(tip) + '">' + title + ' <b>' + list.length + '</b></div><div class="pipe-v">' + (list.length ? baht(sum) + ' a month' : 'none') + '</div>' +
        '<ul>' + list.slice(0, 4).map(function (c) { return '<li><span>' + esc(c.name) + '</span><em>' + baht(c.mo) + '</em></li>'; }).join('') + (list.length > 4 ? '<li class="muted">+' + (list.length - 4) + ' more</li>' : '') + '</ul></div>';
    }
    var leads = cs.filter(function (c) { return c.st === 'lead'; }), props = cs.filter(function (c) { return c.st === 'proposal'; });
    var won = cs.filter(function (c) { return c.st === 'active' && c.since >= Math.max(1, wk - 8); }), lost = cs.filter(function (c) { return c.st === 'lost' && c.lostWk >= wk - 8; });
    return '<div class="card pipe-card"><h3>' + ico(IC.chart, 15) + ' Sales pipeline <span>' + (leads.length + props.length) + ' open</span></h3><div class="pipe">' +
      col('Leads', leads, 'Interested companies. A lead left for 10 weeks goes cold.', 'lead') +
      col('Proposals', props, 'You have sent a proposal. Good selling moves them to signed.', 'prop') +
      col('Signed', won, 'New clients in the last 8 weeks.', 'won') +
      col('Lost', lost, 'Clients who left in the last 8 weeks.', 'lost') + '</div>' +
      '<p class="small muted">Leads come with demand and how well your sellers sell. The Sales direction moves both.</p></div>';
  }

  function delivCard(S) {
    var H = S.history || [], last = H[H.length - 1], ww = E.waitWeeks(S), cls = ww > 4 ? 'bad' : ww > 3 ? 'warn' : 'good';
    var rows = '<div class="cl-kv"><span>Work waiting</span><b>' + baht(S.backlogTHB) + '</b><small>' + (last ? 'about ' + ww.toFixed(1) + ' weeks' : 'signed, not yet delivered') + '</small></div>' +
      (last ? '<div class="cl-kv"><span>Signed last week</span><b>' + baht(last.sales) + '</b></div><div class="cl-kv"><span>Delivered last week</span><b>' + baht(last.rev) + '</b></div><div class="cl-kv"><span>Delivery capacity</span><b>' + baht(last.cap) + '</b><small>a week</small></div>' : '');
    return '<div class="card deliv-card"><h3>' + ico(IC.ops, 15) + ' Delivery pipeline <span>' + (last ? ww.toFixed(1) + ' weeks waiting' : 'no weeks run yet') + '</span></h3>' +
      (last ? '<div class="deliv-m">' + meter(Math.min(100, ww / 6 * 100), cls, true) + '</div>' : '') + rows +
      '<p class="small muted">' + (!last ? 'Run a week to see what comes in and what goes out.' : ww > 3 ? 'Clients start to mind after about 3 weeks of waiting. More delivery people, or the Delivery direction, clear it.' : 'Work moves at a pace clients accept.') + '</p></div>';
  }

  function clientsCard(S) {
    var act = E.activeClients(S).slice().sort(function (a, b) { return b.mo - a.mo; }), lost = (S.clients || []).filter(function (c) { return c.st === 'lost'; }).sort(function (a, b) { return b.lostWk - a.lostWk; });
    var rows = act.map(function (c) {
      var o = c.owner ? S.people[c.owner] : null, ok = o && o.status !== 'gone';
      return '<div class="cl-row"><div class="cl-n"><b>' + esc(c.name) + '</b><small>' + (c.since > 0 ? 'Signed week ' + c.since : 'A client before you took over') + '</small></div>' +
        '<div class="cl-v">' + baht(c.mo) + '<small>a month</small></div>' +
        '<div class="cl-s">' + meter(c.sat, satCls(c.sat)) + '<small class="' + (c.sat < 45 ? 'bad-t' : '') + '">' + satWord(c.sat) + '</small></div>' +
        '<div class="cl-o">' + (ok ? '<button class="cl-who" data-act="seePerson" data-id="' + o.id + '" data-tip="Account owner. Open their card.">' + esc(o.name) + '</button>' : '<span class="bad-t small">No account owner</span>') + '</div></div>';
    }).join('');
    var lostH = lost.length ? '<details class="cl-lost"><summary>Lost clients (' + lost.length + ')</summary>' + lost.map(function (c) { return '<div class="cl-lrow"><span>' + esc(c.name) + '</span><em>' + baht(c.mo) + ' a month, week ' + c.lostWk + '</em></div>'; }).join('') + '</details>' : '';
    return '<div class="card cl-card"><h3>' + ico(IC.brief || IC.people, 15) + ' Clients <span>' + act.length + ', ' + baht(E.clientsMonthly(S)) + ' a month</span></h3>' +
      '<div class="cl-head"><span>Client</span><span>Monthly</span><span>Satisfaction</span><span>Account owner</span></div>' + (rows || '<div class="empty">No clients.</div>') + lostH +
      '<p class="small muted">An owner who is good with clients keeps them happier. Without one, satisfaction slides. Unhappy clients leave.</p></div>';
  }

  function capCard(S) {
    var live = !!S.upgrades.hris, teams = E.unitOrder(S).map(function (d) {
      var ms = E.deptMembers(S, d).filter(function (p) { return p.id !== 'ceo' && p.status !== 'gone'; });
      if (!ms.length) return '';
      var seen = 0, sum = 0, over = 0;
      var rows = ms.map(function (p) {
        var lv = E.working(p) ? E.loadView(S, p) : null, q = E.posOf(S, p), w = lv ? loadWord(lv.L) : null;
        if (lv) { seen++; sum += lv.L; if (lv.L > 1.15) over++; }
        var age = lv && !lv.live ? (lv.age ? 'seen ' + lv.age + ' wk ago' : 'seen this week') : '';
        return '<div class="cap-row"><button class="cl-who" data-act="seePerson" data-id="' + p.id + '">' + esc(p.name) + '</button><small class="cap-pos">' + esc(q ? q.title : '') + '</small>' +
          (lv ? '<span class="cap-m">' + meter(Math.min(100, lv.L / 1.4 * 100), w[1]) + '<em class="' + (w[1] === 'bad' ? 'bad-t' : '') + '">' + w[0] + ', ' + pc(lv.L) + '</em>' + (age ? '<small>' + age + '</small>' : '') + '</span>'
            : '<span class="cap-m muted small">' + (E.working(p) ? 'Not seen yet' : 'Away') + '</span>') + '</div>';
      }).join('');
      var u = E.unit(S, d);
      return '<div class="cap-team"><div class="cap-h"><b>' + esc(u.en) + '</b><span>' + ms.length + (ms.length === 1 ? ' person' : ' people') + (seen ? ', ' + (seen < ms.length ? seen + ' seen, ' : '') + 'about ' + pc(sum / seen) + ' loaded' + (over ? ', ' + over + ' overloaded' : '') : ', none seen yet') + '</span></div>' + rows + '</div>';
    }).join('');
    return '<div class="card cap-card"><h3>' + ico(IC.people, 15) + ' Capacity <span>workload against a full week</span></h3>' +
      '<p class="small muted">' + (live ? 'Live from your HR system.' : 'Shows the workload you saw the last time you spent time with someone: a 1:1, a walk, a coffee chat.') + '</p>' + teams + '</div>';
  }

  U.views.clients = function (S) {
    if (!S.clients) return '<div class="page" data-scroll="clients"><h1>Clients</h1><div class="card"><div class="empty">No client data in this game.</div></div></div>';
    var act = E.activeClients(S), avg = 0; act.forEach(function (c) { avg += c.sat; }); avg = act.length ? avg / act.length : 0;
    var nl = S.clients.filter(function (c) { return c.st === 'lead'; }).length, np = S.clients.filter(function (c) { return c.st === 'proposal'; }).length, H = S.history || [], ww = E.waitWeeks(S);
    var top = '<div class="cl-top">' + kpi('Clients', act.length, baht(E.clientsMonthly(S)) + ' a month') + kpi('Satisfaction', act.length ? Math.round(avg) : '-', act.length ? satWord(avg) : '', act.length && avg < 45 ? 'bad' : '') +
      kpi('Pipeline', nl + np, nl + ' leads, ' + np + ' proposals') + kpi('Work waiting', H.length ? ww.toFixed(1) + ' wk' : '-', baht(S.backlogTHB), ww > 4 ? 'bad' : ww > 3 ? 'warn' : '') + '</div>';
    return '<div class="page cl-page" data-scroll="clients"><h1>Clients</h1><p class="sub-h">Who pays you, what is coming in, and where each team puts its week.</p>' + top +
      '<div class="grid g2 cl-grid">' + dirCard(S) + '<div class="cl-stack">' + pipeCard(S) + delivCard(S) + '</div></div>' +
      '<div class="grid g2 cl-grid" style="margin-top:var(--gapx)">' + clientsCard(S) + capCard(S) + '</div></div>';
  };
  U.ACT.dirSet = function (d) { var S = U.state; if (S.over) return; var r = E.setDir(S, d.d, d.v); toast(r.err || r.msg); save(); render(); };

""")

done()
