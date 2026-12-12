/* People Ops v0.5 - screens, part 6: the v0.5 shell (icon menu, top bar, bell), the week-run view,
   the Dashboard, the Calendar page and Results. Loaded last: it replaces the older versions of these. */
(function () {
  'use strict';
  var D = window.PO_DATA, E = window.PO, U = window.PO_UI, UI = U.UI, IC = U.IC, h = U.h;
  var esc = h.esc, baht = h.baht, full = h.full, pc = h.pc, ico = h.ico, meter = h.meter, dlg = h.dlg, toast = h.toast, save = h.save;
  function render() { U.render(); }
  function first(n) { return String(n).split(' ')[0]; }

  /* ---------- icons: one per thing, the same one everywhere ---------- */
  var NEW_IC = {
    brief: '<rect x="3.500" y="7.500" width="17" height="12" rx="2"/><path d="M9 7.500V5.500h6v2M3.500 13h17"/>',
    dumbbell: '<path d="M6.500 8v8M3.500 10v4M17.500 8v8M20.500 10v4M6.500 12h11"/>',
    hourglass: '<path d="M7 3.500h10M7 20.500h10M8 3.500v3l4 5.500 4-5.500v-3M8 20.500v-3l4-5.500 4 5.500v3"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0013 0M12 18v3M9 21h6"/>',
    scale: '<path d="M12 4v16M8 20h8M5.500 7h13"/><path d="M5.500 7L3 12.500a2.700 2.700 0 005 0zM18.500 7L16 12.500a2.700 2.700 0 005 0z"/>',
    union: '<circle cx="12" cy="7" r="2.700"/><circle cx="5.500" cy="9.500" r="2"/><circle cx="18.500" cy="9.500" r="2"/><path d="M7.500 19c.400-3 2.100-4.700 4.500-4.700s4.100 1.700 4.500 4.700M2.500 18c.300-2.200 1.400-3.500 3-3.500M21.500 18c-.300-2.200-1.400-3.500-3-3.500"/>',
    wrench: '<path d="M20 7.500a4.500 4.500 0 01-6.300 4.100L6.500 18.800a1.800 1.800 0 01-2.600-2.600l7.200-7.200A4.500 4.500 0 0116.500 3l-2.500 2.500.700 2.800 2.800.700z"/>',
    chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
    doc: '<path d="M7 3.500h8l4 4V20.500H7z"/><path d="M15 3.500v4h4M10 12h6M10 16h6"/>',
    tag: '<path d="M3.500 12.500V4.500h8l9 9-8 8z"/><circle cx="8" cy="9" r="1.300"/>',
    thumb: '<path d="M7 11v9H4v-9zM7 11l4-7c1.500 0 2.500 1 2.500 2.500V10h5a2 2 0 012 2.300l-1 6A2 2 0 0117.500 20H7"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8.500 20.500h7M10 17h4"/>',
    bell: '<path d="M6 16V11a6 6 0 1112 0v5l1.500 2h-15zM10 20a2 2 0 004 0"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    loop: '<path d="M17 3l3 3-3 3M4 11V9a3 3 0 013-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 01-3 3H4"/>',
    demand: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2"/>',
    coins: '<ellipse cx="9" cy="7" rx="5.500" ry="2.500"/><path d="M3.500 7v4c0 1.400 2.500 2.500 5.500 2.500M3.500 11v4c0 1.400 2.500 2.500 5.500 2.500"/><ellipse cx="15" cy="14" rx="5.500" ry="2.500"/><path d="M9.500 14v4c0 1.400 2.500 2.500 5.500 2.500s5.500-1.100 5.500-2.500v-4"/>',
    cloud: '<path d="M7 18a4 4 0 01-.500-8A5.500 5.500 0 0117 8.500a4.500 4.500 0 01.500 9.500z"/><path d="M12 12v2.500M12 16.500v.010"/>',
    up: '<path d="M12 19V6M6.500 11.500L12 6l5.500 5.500"/>', down: '<path d="M12 5v13M6.500 12.500L12 18l5.500-5.500"/>', flat: '<path d="M5 12h14"/>',
    seat: '<rect x="5" y="4" width="14" height="10" rx="2"/><path d="M5 18h14M8 14v4M16 14v4"/>',
    activity: '<path d="M3 12h4l2.500-7 4 14 2.500-7h5"/>',
    problem: '<path d="M8.500 3.500h7l5 5v7l-5 5h-7l-5-5v-7z"/><path d="M12 8v5M12 16v.010"/>',
    speed: '<path d="M4 6l7 6-7 6zM13 6l7 6-7 6z"/>',
    buff: '<path d="M12 3l2.400 6.200L21 10l-5 4.300L17.500 21 12 17.300 6.500 21 8 14.300 3 10l6.600-.800z"/>',
    inbox: '<path d="M4 13l2.500-8h11L20 13v6H4z"/><path d="M4 13h4.500l1 2.500h5l1-2.500H20"/>',
    globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.400 2.300 3.700 5.200 3.700 8.500s-1.300 6.200-3.700 8.500c-2.400-2.300-3.700-5.200-3.700-8.500s1.300-6.200 3.700-8.500z"/>',
    grid: '<rect x="3" y="3" width="7" height="9" rx="1.500"/><rect x="14" y="3" width="7" height="5" rx="1.500"/><rect x="14" y="12" width="7" height="9" rx="1.500"/><rect x="3" y="16" width="7" height="5" rx="1.500"/>'
  };
  Object.keys(NEW_IC).forEach(function (k) { IC[k] = NEW_IC[k]; });
  /* Directory is now the List view inside Org Explorer */
  for (var ti = U.TABS.length - 1; ti >= 0; ti--) if (U.TABS[ti].id === 'directory') U.TABS.splice(ti, 1);
  U.views.directory = function (S) { UI.tab = 'org'; UI.orgView = 'list'; return U.views.org(S); };

  /* ---------- the one list: Warning, Problem, People, Activity ---------- */
  var VIEWS = [['warning', 'Warning', 'warn'], ['problem', 'Problem', 'problem'], ['people', 'People', 'people'], ['activity', 'Activity', 'activity']];
  U.LOG_VIEWS = VIEWS;
  function needBlock(S, x) { return x.kind !== 'support' && x.kind !== 'payroll' && !(E.ASK13 && E.ASK13[x.kind]) && E.backlogPlanned(S, x) < (x.kind === 'union' ? x.blocks - x.done : 1); }
  function viewOf(f) { return f.t === 'bad' ? (f.nofix ? (f.pid ? 'people' : 'activity') : 'problem') : f.t === 'people' || f.t === 'team' || f.t === 'move' ? 'people' : 'activity'; }
  function warnHtml(S, W) {
    var rows = W.alerts.map(function (a) {
      return '<div class="alert-row ' + a.sev + '">' + ico(IC[a.ic] || IC.warn, 15) + '<span>' + h.rich(a.text) + '</span><button class="icon-btn sm" data-act="tab" data-tab="' + a.go + '"' + (a.pid && S.people[a.pid] ? ' data-sel="' + S.people[a.pid].pos + '"' : '') + ' data-tip="Go there" aria-label="Go there">' + ico(IC.next, 15) + '</button></div>';
    }).join('');
    var pay = U.payCard ? U.payCard(S) : '', dec = U.decisionsHtml(S);
    var todo = S.backlog.filter(function (x) { return needBlock(S, x) && x.due > S.week; }).map(function (x) {
      return '<div class="alert-row warn">' + ico(IC.clock, 15) + '<span>' + h.rich(E.backlogTitle(S, x)) + ' <span class="muted small">by week ' + x.due + '</span></span><button class="icon-btn sm" data-act="blSchedule" data-id="' + x.id + '" data-tip="Book a block" aria-label="Book a block">' + ico(IC.calplus, 15) + '</button></div>';
    }).join('');
    return (rows + todo + pay + dec) || '<div class="empty">Nothing needs you.</div>';
  }
  function problemHtml(S) {
    var diag = U.problemsHtml(S), list = S.feed.filter(function (f) { return f.t === 'bad' && !f.nofix && S.week - f.w <= 3; }).slice(-40).reverse();
    return (diag + (list.length ? '<ul class="feed">' + list.map(U.feedLi).join('') + '</ul>' : '')) || '<div class="empty">Nothing to work out.</div>';
  }
  function logHtml(S, view, max) {
    if (view === 'warning') return warnHtml(S, E.waiting(S));
    if (view === 'problem') return problemHtml(S);
    var mvOnly = view === 'people' && UI.mvOnly, list = S.feed.filter(function (f) { return viewOf(f) === view && (!mvOnly || f.t === 'move'); }).slice(-max).reverse();
    var chips = view === 'people' && U.mvChips ? U.mvChips(S) : '';
    return chips + (list.length ? '<ul class="feed">' + list.map(U.feedLi).join('') + '</ul>' : '<div class="empty">' + (mvOnly ? 'Nobody has joined, left or moved yet.' : 'Nothing yet.') + '</div>');
  }
  function viewTabs(S, cur, act, W) {
    var n = { warning: W.alerts.length + (W.warn9 ? W.warn9.length : 0) + S.backlog.filter(function (x) { return x.kind === 'support' || (E.ASK13 && E.ASK13[x.kind]); }).length + (S.payrun && !S.payrun.approved && !S.payrun.checked ? 1 : 0), problem: W.problems.n };
    return '<div class="lv-tabs" role="tablist">' + VIEWS.map(function (v) {
      return '<button role="tab" data-act="' + act + '" data-v="' + v[0] + '" aria-selected="' + (cur === v[0]) + '" data-tip="' + v[1] + '" aria-label="' + v[1] + '">' + ico(IC[v[2]], 17) + '<small>' + v[1] + '</small>' + (n[v[0]] ? '<i class="n">' + n[v[0]] + '</i>' : '') + '</button>';
    }).join('') + '</div>';
  }
  U.ACT.bell = function () { UI.bell = !UI.bell; if (UI.bell) { UI.dlg = null; var W = E.waiting(U.state); if (UI.logView === 'problem' && !W.problems.n) UI.logView = 'warning'; } render(); };
  U.ACT.bellBack = function (d, el, e) { if (e.target === el) { UI.bell = false; render(); } };
  U.ACT.logView = function (d) { UI.logView = d.v; render(); };
  U.ACT.lv = function (d) { UI.lv = d.v; render(); };
  function bellHtml(S, W) {
    return '<div class="bell-wrap" data-act="bellBack"><div class="bellp" role="dialog" aria-label="What needs you">' + viewTabs(S, UI.logView, 'logView', W) +
      '<div class="lv-body" data-scroll="bell">' + logHtml(S, UI.logView, 30) + '</div></div></div>';
  }

  /* ---------- shell: icon menu, top bar, bell ---------- */
  var SHORT = { dashboard: 'Home', calendar: 'Calendar', org: 'Org', recruit: 'Recruit', clients: 'Clients', 'company-hub': 'Hub', results: 'Results' };
  function tb(act, icon, shortL, tip, cls, pressed) {
    return '<button class="tb ' + (cls || '') + '" data-act="' + act + '" data-tip="' + esc(tip) + '" aria-label="' + esc(tip) + '"' + (pressed != null ? ' aria-pressed="' + pressed + '"' : '') + '>' + ico(IC[icon], 18) + '<small>' + shortL + '</small></button>';
  }
  U.shell = function () {
    var S = U.state, W = E.waiting(S), sum = E.summary(S);
    var nBad = S.inbox.filter(function (x) { return !x.done; }).length + S.backlog.filter(function (x) { return needBlock(S, x); }).length;
    var nOpen = S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder; }).length;
    function badge(id) { return id === 'calendar' && nBad ? '<span class="dotn">' + nBad + '</span>' : id === 'recruit' && nOpen ? '<span class="dotn">' + nOpen + '</span>' : ''; }
    var nav = U.TABS.map(function (t) { return '<button class="side-item' + (UI.tab === t.id ? ' on' : '') + '" data-act="tab" data-tab="' + t.id + '" data-tip="' + t.label + '" aria-label="' + t.label + '">' + ico(t.icon, 20) + badge(t.id) + '</button>'; }).join('');
    var runBtn = S.over ? tb('showOver', 'chart', 'Results', 'See results', 'gold') : UI.running ? tb('pause', 'pause', 'Pause', 'Pause', 'gold') : tb('run', 'play', S.phase === 'run' ? 'Resume' : 'Run', S.phase === 'run' ? 'Resume week' : 'Run week', 'gold');
    var kcr = E.knowOf ? E.knowOf(S, 'credit') : { v: E.credit(S) }, burnT = sum.weeks ? -sum.profit4 / sum.weeks : 0, rw = burnT > 0 ? Math.max(0, Math.round((S.cash + (kcr ? kcr.v : 0)) / burnT)) : null;
    var cash = '<div class="cashbox" data-tip="' + (rw != null ? 'Cash and credit last about ' + rw + ' weeks at this rate' : sum.weeks ? 'You are not burning cash' : 'Cash in the bank') + '"><span>Cash</span><b class="' + (S.cash < 0 ? 'bad-t' : '') + '">' + baht(S.cash) + '</b>' + (rw != null ? '<em class="' + (rw < 10 ? 'bad-t' : rw < 20 ? 'warn-t' : '') + '">' + rw + ' wk left</em>' : '') + '</div>';
    var body = (U.views[UI.tab] || U.views.dashboard)(S);
    var bottom = ['dashboard', 'calendar', 'org', 'recruit'].map(function (id) {
      var t = U.TABS.filter(function (x) { return x.id === id; })[0];
      return '<button class="bt-item' + (UI.tab === id ? ' on' : '') + '" data-act="tab" data-tab="' + id + '">' + ico(t.icon, 20) + '<span>' + SHORT[id] + '</span>' + badge(id) + '</button>';
    }).join('') + '<button class="bt-item' + (['clients', 'company-hub', 'results'].indexOf(UI.tab) >= 0 ? ' on' : '') + '" data-act="more">' + ico('<circle cx="5" cy="12" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="19" cy="12" r="1.500"/>', 20) + '<span>More</span></button>';
    return '<div class="app min v5"><nav class="side" aria-label="Modules"><div class="side-brand" data-tip="People Ops v0.8 prototype"><span class="logo">P</span></div>' +
      '<div class="side-list">' + nav + '</div><div class="side-foot">' +
      (U.saveBox ? '<button class="side-item" data-act="saveMenu" data-tip="Save point" aria-label="Save point">' + ico(IC.save, 20) + '</button>' : '') + '<button class="side-item" data-act="help" data-tip="Tutorial" aria-label="Tutorial">' + ico(IC.help, 20) + '</button>' +
      '<button class="side-item" data-act="newAsk" data-tip="New game" aria-label="New game">' + ico(IC.refresh, 20) + '</button></div></nav>' +
      '<div class="main"><header class="top"><div class="org-pick"><b>' + esc(D.COMPANY.en) + '</b></div>' +
      '<div class="clock"><span class="wk">Week ' + S.week + '<span class="muted small"> of ' + E.lenOf(S) + '</span></span></div>' + (U.clockChip ? U.clockChip(S) : '') + '<span class="top-gap"></span>' + cash +
      '<span class="spdsw" role="radiogroup" aria-label="Speed" data-v="' + UI.speed + '" data-tip="Speed">' + [1, 2, 4].map(function (v) { return '<button role="radio" data-act="speed" data-v="' + v + '" aria-checked="' + (UI.speed === v) + '" aria-label="Speed ' + v + ' times">' + v + '×</button>'; }).join('') + '<i aria-hidden="true"></i></span>' +
      '<button class="spd" data-act="speedNext" data-tip="Speed. Tap to change." aria-label="Speed ' + UI.speed + ' times">' + ico(IC.speed, 13) + UI.speed + '×</button>' +
      tb('auto', 'loop', 'Auto', 'Auto-run: week after week until something needs you', 'auto', UI.auto) + runBtn +
      '<button class="tb bellb" data-act="bell" data-tip="Warnings, problems, people, activity" aria-label="What needs you" aria-pressed="' + UI.bell + '">' + ico(IC.bell, 18) + '<small>Alerts</small>' + (W.n ? '<span class="badge">' + W.n + '</span>' : '') + '</button></header>' +
      '<div class="content">' + body + '</div></div><nav class="bottom">' + bottom + '</nav></div>' + (UI.bell && !UI.dlg ? bellHtml(S, W) : '') +
      (UI.dlg ? (U.dialogs[UI.dlg.type] ? U.dialogs[UI.dlg.type](S, UI.dlg) : '') : '') + '<div class="toasts">' + U.toastsHtml() + '</div>';
  };
  U.ACT.speedNext = function () { UI.speed = UI.speed === 1 ? 2 : UI.speed === 2 ? 4 : 1; render(); };
  U.dialogs.more = function () {
    var rows = U.TABS.filter(function (t) { return t.id === 'clients' || t.id === 'company-hub' || t.id === 'results'; }).map(function (t) { return '<button class="side-item" style="color:var(--ink)" data-act="tab" data-tab="' + t.id + '">' + ico(t.icon) + '<span>' + t.label + '</span></button>'; }).join('') +
      [['help', 'Tutorial', 'help'], ['newAsk', 'New game', 'refresh']].map(function (x) { return '<button class="side-item" style="color:var(--ink)" data-act="' + x[0] + '">' + ico(IC[x[2]]) + '<span>' + x[1] + '</span></button>'; }).join('');
    return dlg('More', '', '<div class="more-list">' + rows + '</div>', '');
  };

  /* ---------- the week-run view: a panel beside the calendar that fills day by day ---------- */
  function rpLi(f) { return '<li class="f-' + f.t + '"><span class="f-ic">' + ico(IC[f.ic] || IC.info, 14) + '</span><span class="f-x">' + h.rich(f.x) + '</span></li>'; }
  function arrow(d, goodUp) { return Math.abs(d) < .5 ? '' : '<i class="trend ' + ((d > 0) === goodUp ? 'up' : 'down') + '">' + (d > 0 ? '▲' : '▼') + ' ' + Math.abs(d).toFixed(Math.abs(d) < 10 ? 1 : 0) + '</i>'; }
  function runSummary(S, wk, top) {
    var r = S.report; if (!r || r.week !== wk) return '';
    var H = S.history, cur = H[H.length - 1], prev = H.length > 1 ? H[H.length - 2] : null, rate = r.ok / Math.max(1, r.ok + r.fail), c = S.people.ceo;
    var tiles = '<div class="rp-tiles">' +
      '<div class="' + (r.profit >= 0 ? 'good' : 'bad') + '" data-tip="' + (r.profit >= 0 ? 'Profit' : 'Loss') + ' this week: revenue ' + baht(r.rev) + ', costs ' + baht(r.cost) + '">' + ico(IC.money, 16) + '<b>' + (r.profit >= 0 ? '+' : '-') + baht(Math.abs(r.profit)) + '</b></div>' +
      '<div class="' + (rate >= .93 ? 'good' : rate >= .85 ? 'warn' : 'bad') + '" data-tip="Tasks landed: ' + r.ok + ' of ' + (r.ok + r.fail) + (r.open ? ', ' + r.open + ' with nobody on them' : '') + '">' + ico(IC.check, 16) + '<b>' + pc(rate) + '</b></div>' +
      '<div data-tip="Morale across the company">' + ico(IC.smile, 16) + '<b>' + Math.round(cur.morale) + '</b>' + (prev ? arrow(cur.morale - prev.morale, true) : '') + '</div>' +
      '<div class="' + h.stressCls(c.stress) + '" data-tip="Your own stress">' + ico(IC.frown, 16) + '<b>' + Math.round(c.stress) + '</b></div></div>';
    var chips = [];
    (r.own || []).forEach(function (o) {
      chips.push('<span class="rp-chip ' + (o.ok ? 'good' : 'bad') + '" data-tip="' + esc(o.name) + ': ' + o.blocks + ' of ' + o.need + ' blocks. ' + (o.ok ? 'Moved forward.' : o.blocks ? 'Slipped.' : 'No time given.') + (o.buff ? ' Extra time paid off' + (o.wins > 1 ? ' ' + o.wins + ' times' : '') + ': ' + esc(D.OWN_PLUS[o.id].buff) + '.' : o.extra ? ' Extra time: nothing came of it this week.' : '') + (o.risk ? ' Too much: ' + esc(D.OWN_PLUS[o.id].risk) + '.' : '') + '">' + ico(IC.brief, 13) + ({ strategy: 'Strategy', clients: 'Clients', bank: 'Bank', mgmt: 'Meeting' }[o.id] || esc(first(o.name))) + ' ' + (o.ok ? '✓' : '✗') + (o.buff ? ico(IC.buff, 12) : '') + (o.risk ? ico(IC.warn, 12) : '') + '</span>');
    });
    var mv = r.movers || [], down = mv.filter(function (x) { return x.d <= -1.5; }).slice(0, 2), up = mv.filter(function (x) { return x.d >= 1.5; }).slice(-2).reverse();
    down.concat(up).forEach(function (x) { chips.push('<button class="rp-chip ' + (x.d > 0 ? 'good' : 'bad') + '" data-act="seePerson" data-id="' + x.id + '" data-tip="' + esc(x.name + (E.titleOf && S.people[x.id] ? ', ' + E.titleOf(S, S.people[x.id]) : '')) + ': morale ' + (x.d > 0 ? 'up ' : 'down ') + Math.abs(x.d).toFixed(1) + '. Open their profile.">' + ico(x.d > 0 ? IC.smile : IC.frown, 13) + esc(first(x.name)) + ' ' + (x.d > 0 ? '▲' : '▼') + '</button>'); });
    (r.workIn || []).slice(0, 3).forEach(function (x) { chips.push('<span class="rp-chip bad" data-tip="Extra work started: ' + esc(x.name) + ' for ' + esc(x.who.length > 2 ? x.who.length + ' people' : x.who.join(', ')) + ', +' + x.hrs + 'h each. From: ' + esc(x.src) + '">' + ico(IC.plus, 13) + esc(E.short ? E.short(x.name) : x.name) + '</span>'); });
    (r.workOut || []).slice(0, 3).forEach(function (x) { chips.push('<span class="rp-chip good" data-tip="Extra work ended: ' + esc(x.name) + '">' + ico(IC.check, 13) + esc(E.short ? E.short(x.name) : x.name) + '</span>'); });
    if (S.usable < 20) chips.push('<span class="rp-chip bad" data-tip="You ended ' + esc(S.cutWhy || 'the week worn down') + '">' + ico(IC.cal, 13) + S.usable + ' of 20 blocks next week</span>');
    var close = S.feed.filter(function (f) { return f.w === wk && f.end && (f.t === 'bad' || f.t === 'good' || f.t === 'people' || f.t === 'team' || f.t === 'money'); });
    return '<div class="rp-sum"><h4>Week ' + wk + '</h4>' + tiles + (chips.length ? '<div class="rp-chips">' + chips.join('') + '</div>' : '') +
      (S.stops.length ? '<div class="rp-stop">' + ico(IC.pause, 13) + '<span>' + S.stops.map(function (s2) { return esc(U.STOP_WHY[s2] || s2); }).join('. ') + '.</span></div>' : '') +
      (S.lastResults && S.lastResults.length ? S.lastResults.map(U.resultHtml).join('') : '') +
      (close.length && !top ? '<ul class="rp-l close">' + close.slice(-14).map(rpLi).join('') + '</ul>' : '') + '</div>';
  }
  U.runPanel = function (S) {
    var R = UI.run; if (!R) return '';
    var wk = R.week, live = !R.done && S.week === wk, day = live ? (S.phase === 'run' ? S.day : 0) : 5, lines = S.feed.filter(function (f) { return f.w === wk && !f.end; });
    var days = D.DAYS.map(function (dn, i) {
      var ls = lines.filter(function (f) { return f.d === i; }), st = i < day ? 'done' : i === day && live && S.phase === 'run' ? 'now' : 'todo';
      var evs = live ? S.inbox.filter(function (it) { return it.day === i && !it.done; }).map(function (it) { var ev = it.def || D.EVENT[it.ev] || { title: 'Event' }; return '<span class="rp-ev" data-tip="' + esc(ev.title) + ', ' + D.SLOTS[it.slot] + '">' + ico(IC.flag, 12) + esc(ev.title) + '</span>'; }).join('') : '';
      var seen = {}, did = (S.dayLog && S.dayLog.w === wk ? S.dayLog.d[i] || [] : []).filter(function (x) { if (seen[x.l]) return false; seen[x.l] = 1; return true; });
      var blocks = did.length ? '<div class="rp-blocks">' + did.map(function (x) { return '<span class="' + (x.t === 'event' ? 'event' : '') + '">' + ico(IC[U.blockIc ? U.blockIc(x) : D.BLOCK_IC[x.t]] || IC.cal, 12) + esc(x.l) + (x.who ? '<small class="who-pos">' + esc(x.who) + '</small>' : '') + '</span>'; }).join('') + '</div>' : '';
      if (st === 'todo' && !evs && !ls.length) return '<div class="rp-day todo"><div class="rp-dh"><b>' + dn + '</b></div></div>';
      return '<div class="rp-day ' + st + '"><div class="rp-dh"><b>' + dn + '</b>' + evs + '</div>' + blocks + (ls.length ? '<ul class="rp-l">' + ls.map(rpLi).join('') + '</ul>' : st === 'done' && !did.length ? '<div class="rp-none">Nothing booked</div>' : '') + '</div>';
    }).join('');
    var head = '<div class="rp-h"><b>' + (R.done ? 'Week ' + wk + ' done' : UI.running ? 'Week ' + wk + ' running' : S.phase === 'run' ? 'Week ' + wk + ' paused' : 'Week ' + wk) + '</b><div class="runbar" role="progressbar" aria-valuemin="0" aria-valuemax="5" aria-valuenow="' + day + '"><i style="width:' + (day / 5 * 100) + '%"></i></div>' +
      (UI.running ? '' : '<button class="icon-btn sm" data-act="runClose" data-tip="Close" aria-label="Close">' + h.X + '</button>') + '</div>';
    var foot = R.done ? '<div class="rp-f"><button class="btn small" data-act="logAll" data-ic="list">Full log</button><span class="top-gap"></span><button class="btn small primary" data-act="runClose" data-ic="cal">Plan week ' + S.week + '</button></div>' : '';
    return '<aside class="runp' + (R.done ? ' done' : '') + '" aria-label="This week, day by day">' + head + '<div class="rp-b" data-scroll="runp" id="runp-b">' + (R.done ? runSummary(S, wk) : '') + days + '</div>' + foot + '</aside>';
  };
  U.ACT.runClose = function () { UI.run = null; render(); };
  U.afterRender = function () { if (UI.run && !UI.run.done && UI.running) { var el = document.getElementById('runp-b'); if (el) el.scrollTop = el.scrollHeight; } };
  var FULL_DAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  U.dialogs.week = function (S, d) {
    var wk = d.week, r = S.report;
    if (!r || r.week !== wk) return dlg('Week ' + wk, '', '<div class="empty">That report is no longer here. The log on Results has every line.</div>', '<button class="btn primary" data-act="closeDlg">Close</button>');
    var lines = S.feed.filter(function (f) { return f.w === wk; }), did = S.dayLog && S.dayLog.w === wk ? S.dayLog.d : [];
    var days = FULL_DAY.map(function (dn, i) {
      var ls = lines.filter(function (f) { return f.d === i && !f.end; }), seen = {}, bl = (did[i] || []).filter(function (x) { if (seen[x.l]) return false; seen[x.l] = 1; return true; });
      var blocks = bl.length ? '<div class="rp-blocks">' + bl.map(function (x) { return '<span class="' + (x.t === 'event' ? 'event' : '') + '">' + ico(IC[U.blockIc ? U.blockIc(x) : D.BLOCK_IC[x.t]] || IC.cal, 12) + esc(x.l) + (x.who ? '<small class="who-pos">' + esc(x.who) + '</small>' : '') + '</span>'; }).join('') + '</div>' : '';
      return '<section class="wr-day' + (ls.length || bl.length ? '' : ' quiet') + '"><header><b>' + dn + '</b>' + (ls.length ? '<span class="count">' + ls.length + ' update' + (ls.length === 1 ? '' : 's') + '</span>' : '') + '</header>' + blocks +
        (ls.length ? '<ul class="rp-l">' + ls.map(rpLi).join('') + '</ul>' : '<div class="rp-none">' + (bl.length ? 'Nothing else to report.' : 'Nothing booked, nothing to report.') + '</div>') + '</section>';
    }).join('');
    var close = lines.filter(function (f) { return f.end; });
    var end = close.length ? '<section class="wr-day end"><header><b>End of the week</b><span class="count">' + close.length + ' update' + (close.length === 1 ? '' : 's') + '</span></header><ul class="rp-l">' + close.map(rpLi).join('') + '</ul></section>' : '';
    return dlg('Week ' + wk + ' report', 'Day by day', '<div class="wr">' + runSummary(S, wk, true) + '<div class="wr-days">' + days + end + '</div></div>',
      '<button class="btn" data-act="logAll" data-ic="list">Full log</button><span class="top-gap"></span><button class="btn primary" data-act="planNext" data-ic="cal">Plan week ' + S.week + '</button>', true);
  };
  U.ACT.weekReport = function () { var S = U.state; if (S.report) { UI.dlg = { type: 'week', week: S.report.week }; UI.bell = false; render(); } };

  /* ---------- Dashboard: objective, focus, three groups, the flow, what needs you, teams ---------- */
  U.objectiveHtml = function (S, compact) {
    var o = E.objective(S); if (!o) return '<div class="card obj-card"><div class="obj-k">' + ico(IC.trophy, 16) + ' Your objective</div><button class="btn small primary" data-act="objAsk">Choose an objective</button></div>';
    var of = !compact && !S.over, on = S.focus.indexOf('objective') >= 0, sc = E.score(S);
    return '<div class="card obj-card' + (o.met ? ' met' : '') + (of ? ' foc' + (on ? ' on' : '') : '') + '"' + (of ? ' data-act="focus" data-k="objective" data-tip="' + (on ? 'Your focus this week. Click to drop it.' : 'Click to make your objective a focus for the week') + '"' : '') + '>' + (of ? '<i class="pin">' + ico(IC.target, 13) + '</i>' : '') +
      '<div class="obj-k">' + ico(IC.trophy, 16) + ' Your objective <span class="pill ' + (o.met ? 'good' : 'mixed') + '">' + (o.met ? (S.over ? 'Achieved' : 'On target today') : (S.over ? 'Not achieved' : Math.round(o.pct * 100) + '% of the way')) + '</span></div>' +
      '<h2>' + esc(o.en) + ' <span class="th">' + esc(o.th) + '</span></h2><div class="obj-bar"><i style="width:' + Math.round(o.pct * 100) + '%"></i></div>' +
      '<div class="obj-lines">' + o.lines.map(function (l) { return '<div><span class="' + (l[2] ? 'ok' : 'no') + '">' + (l[2] ? '✓' : '○') + '</span><span>' + esc(l[0]) + '</span><b class="mono">' + esc(l[1]) + '</b></div>'; }).join('') + '</div>' +
      '<div class="obj-scores" data-tip="' + (S.over ? 'Final scores.' : 'Where you would finish if the year ended today.') + ' Business: cash, revenue growth, client satisfaction. People: who stayed, practices gained, morale, alignment, cohesion.">' +
      '<span>' + ico(IC.money, 13) + ' Business <b>' + sc.business + '</b></span><span>' + ico(IC.people, 13) + ' People <b>' + sc.people + '</b></span></div></div>';
  };
  U.scoreHtml = function (S) { return U.objectiveHtml(S, true); };
  U.views.dashboard = function (S) {
    var sum = E.summary(S), H = S.history, last = H[H.length - 1], rp = S.report, W = E.waiting(S);
    function col(k) { return H.map(function (x) { return x[k]; }); }
    function trend(series, good) {
      if (!series || series.length < 5) return '';
      var d = series[series.length - 1] - series[series.length - 5]; if (Math.abs(d) < 1e-9) return '';
      return '<span class="trend ' + ((d > 0) === (good !== false) ? 'up' : 'down') + '">' + (d > 0 ? '▲' : '▼') + '</span>';
    }
    function foc(k) { return k ? ' data-act="focus" data-k="' + k + '" data-tip="' + (S.focus.indexOf(k) >= 0 ? 'Your focus this week. Click to drop it.' : 'Click to make this a focus for the week (two at most)') + '"' : ''; }
    function stat(label, val, sub, series, good, extra, k, state, wide) {
      return '<div class="stat' + (wide ? ' wide' : '') + (k ? ' foc' + (S.focus.indexOf(k) >= 0 ? ' on' : '') : '') + (state ? ' st-' + state : '') + '"' + foc(k) + '>' + (k ? '<i class="pin">' + ico(IC.target, 13) + '</i>' : '') + '<div class="stat-k"><span>' + label + (extra || '') + '</span>' + trend(series, good) + '</div><div class="stat-v">' + val + '</div>' + (sub ? '<small>' + sub + '</small>' : '') + (series ? h.spark(series.slice(-26)) : '') + '</div>';
    }
    function group(cls, icon, title, inner, tail) { return '<section class="grp-card ' + cls + '"><header><span class="gi">' + ico(icon, 16) + '</span><h3>' + title + '</h3></header><div class="grp-tiles">' + inner + '</div>' + (tail || '') + '</section>'; }
    var okRate = last ? last.ok / Math.max(1, last.ok + last.fail) : null, running = sum.payroll + sum.benefits + sum.rent + sum.upkeep + E.overhead(S), openT = 0;
    var cashState = S.cash < 0 || (sum.runway != null && sum.runway < 10) ? 'bad' : (sum.runway != null && sum.runway < 20) ? 'warn' : '';
    S.order.forEach(function (id) { var q = S.pos[id]; if (id !== 'ceo' && !q.holder) q.tasks.forEach(function (t) { if (!E.doerOf(S, q, t)) openT++; }); });
    var fbar = '<div class="focus-bar"><div class="focus-h">' + ico(IC.target, 16) + '<b>Focus</b><span class="small muted">Tap up to two tiles. Conversations report back on them.</span></div>' +
      (S.focus.length ? '<div class="focus-items">' + S.focus.map(function (k) {
        var ins = S.insights.filter(function (i) { return i.key === k; }).slice(-2).reverse();
        return '<div class="focus-item"><div class="focus-k"><b>' + D.FOCUS_NAME[k] + '</b><button class="icon-btn sm" data-act="focus" data-k="' + k + '" data-tip="Drop this focus" aria-label="Drop this focus">' + h.X + '</button></div>' + (ins.length ? ins.map(function (i) { return '<p><span class="when">W' + i.w + '</span> ' + h.rich(i.x) + '</p>'; }).join('') : '<p class="muted">Nothing yet. Book a conversation.</p>') + '</div>';
      }).join('') + '</div>' : '') + '</div>';
    function has(k) { return H.length && H.every(function (x) { return x[k] != null; }); }
    function word(dv, eps) { return dv > eps ? 'rising' : dv < -eps ? 'falling' : 'steady'; }
    var payAll = sum.payroll + sum.benefits, wait = last && last.cap ? S.backlogTHB / last.cap : null;
    var money = group('money', IC.money, 'Money',
      stat('Cash', baht(S.cash), (function () { var kc = E.knowOf ? E.knowOf(S, 'credit') : { v: E.credit(S) }, burn = sum.weeks ? -sum.profit4 / sum.weeks : 0; if (burn > 0) { var wl = (S.cash + (kc ? kc.v : 0)) / burn; return 'about ' + Math.max(0, Math.round(wl)) + ' weeks left' + (kc ? '' : ' on cash alone'); } return kc ? 'credit line ' + baht(kc.v) : 'credit line unknown'; })(), col('cash'), true, '', 'cash', cashState, true) +
      stat(sum.profit4 >= 0 ? 'Profit, 4 weeks' : 'Loss, 4 weeks', baht(Math.abs(sum.profit4)), sum.weeks ? 'revenue ' + baht(sum.rev4) : 'no weeks run yet', H.map(function (x) { return x.rev - x.cost; }), true, '', 'revenue', !sum.weeks ? '' : sum.profit4 >= 0 ? 'good' : 'bad') +
      stat('Revenue, last week', last ? baht(last.rev) : '-', last ? 'delivered and billed' : 'no weeks run yet', col('rev'), true) +
      stat('Costs a month', baht(running), 'rent and systems ' + baht(sum.rent + sum.upkeep + E.overhead(S)), null, false, '', 'costs') +
      stat('Pay and benefits', baht(payAll), pc(payAll / Math.max(1, running)) + ' of your costs', null, false));
    var pplG = group('people', IC.people, 'People',
      stat('People', sum.head, 'desks ' + E.headAt(S, 'hq') + ' of ' + E.officeCap(S, 'hq') + (sum.vacancies ? ' · <b class="bad-t">' + sum.vacancies + ' vacant</b>' + (openT ? ', ' + openT + ' task' + (openT === 1 ? '' : 's') + ' uncovered' : '') : ' · no vacancy'), col('head'), true, '', 'vacancies', '', true) +
      (function () { var a = U.kv(S, 'morale'), b = U.kv(S, 'stress'); return stat('Morale', a.val, a.sub, a.series, true, '', 'morale', a.k ? h.moodCls(a.v) : '') + stat('Stress', b.val, b.sub, b.series, false, '', null, b.k ? h.stressCls(b.v) : ''); })() +
      stat((IC.cohesion ? ico(IC.cohesion, 13) + ' ' : '') + 'Cohesion', Math.round(sum.coh), '', H.map(function (x) { return x.coh * 100; }), true, h.infoBtn('cohesion'), 'cohesion') +
      stat((IC.align9 ? ico(IC.align9, 13) + ' ' : '') + 'Alignment', Math.round(sum.align), '', col('align'), true, '', 'alignment') +
      (function () { var ms = E.people(S).filter(function (p) { return p.id !== 'ceo' && E.working(p) && E.loadKnown(S, p); }), ov = ms.filter(function (p) { return E.loadView(S, p).L > 1.1; }).length; return stat((IC.workload9 ? ico(IC.workload9, 13) + ' ' : '') + 'Workload', ms.length ? ov + ' over' : '?', ms.length ? ov + ' of ' + ms.length + ' people seen are over their hours' : 'not seen yet: 1:1s and walks show it', null, false, '', 'workload', ov ? 'warn' : ''); })() +
      (E.skillStats9 ? (function () { var sg = E.skillStats9(S); return stat((IC.skills9 ? ico(IC.skills9, 13) + ' ' : '') + 'Skills', sg.blocked.length + ' gap' + (sg.blocked.length === 1 ? '' : 's'), sg.blocked.length + ' task' + (sg.blocked.length === 1 ? '' : 's') + ' need more skill than their doer has · ' + sg.covered + ' of ' + sg.seats + ' seats fully covered', null, false, U.skillsBtn10 ? U.skillsBtn10(S) : '', 'skills', sg.blocked.length > 3 ? 'warn' : ''); })() : ''));   /* v0.10: the Skills tile sits inside the People group (it was outside it, pushing Operations to a second row) */
    var ops = group('ops', IC.ops, 'Operations',
      stat('Tasks landed', okRate == null ? '-' : pc(okRate), last ? last.ok + ' of ' + (last.ok + last.fail) + ' last week' : 'no weeks run yet', H.map(function (x) { return x.ok / Math.max(1, x.ok + x.fail) * 100; }), true, '', 'productivity', okRate == null ? '' : okRate >= .93 ? 'good' : okRate >= .85 ? 'warn' : 'bad', true) +
      stat('New deals', last ? baht(last.sales) : '-', last ? 'signed last week' : 'no weeks run yet', col('sales'), true, '', 'sales') +
      (function () { var c = U.kv(S, 'cap', baht), w = E.knowOf(S, 'wait'), s = U.kv(S, 'sat'), r = U.kv(S, 'compliance');
        return stat('Delivery capacity', c.val, c.k ? (w ? (w.q === 'rough' ? 'about ' : '') + w.v.toFixed(1) + ' weeks of work waiting · ' : '') + c.sub : c.sub, c.series, true, '', 'delivery', w && w.v > 4 ? 'warn' : '') +
          (function () { var act = E.activeClients ? E.activeClients(S) : [], kp = E.knowOf && E.knowOf(S, 'pipeline'), op = (S.clients || []).filter(function (c) { return c.st === 'lead' || c.st === 'proposal'; }).length; return stat((IC.clients ? ico(IC.clients, 13) + ' ' : '') + 'Clients', act.length, baht(E.clientsMonthly(S)) + ' a month' + (kp ? ' · ' + op + ' open in the pipeline' : ''), null, true, '', 'accounts'); })() +
          stat('Client satisfaction', s.val, s.sub, s.series, true, '', 'clients') +
          stat('Compliance risk', r.val, r.k && r.v > 60 ? 'inspections will go badly · ' + r.sub : r.sub, null, false, U.compTip10 ? U.compTip10() : '', 'compliance', r.k && r.v > 60 ? 'bad' : ''); })());
    /* the market: nothing here is yours to change, so it has its own line. It can still be a focus and a 1:1 topic. */
    var dem = E.demandNow(S), dPrev = H.length > 4 ? H[H.length - 5].demand : 1, unc = S.meters.uncertainty, shock = S.shocks.slice().sort(function (a, b) { return b.weeks - a.weeks; })[0];
    var gapAll = 0, everyone = E.people(S); everyone.forEach(function (p) { gapAll += E.payGap(S, p); }); gapAll = everyone.length ? gapAll / everyone.length : 0;
    var market = '<section class="grp-card market"><header><span class="gi">' + ico(IC.globe, 16) + '</span><h3>Market</h3><small>Outside your control. You can still make it a focus, or a topic.</small></header><div class="grp-tiles mkt">' +
      stat(ico(IC.demand, 13) + ' Demand', pc(dem), word(dem - dPrev, .01) + (shock ? ' · ' + (shock.amt < 0 ? 'slowdown' : 'lift') + ', ' + shock.weeks + ' wk left' : ''), H.map(function (x) { return x.demand * 100; }), true, '', 'demand', dem < .92 ? 'warn' : '') +
      stat(ico(IC.tag, 13) + ' Client prices', pc(S.idx.price), 'against the start of the year', has('price') ? H.map(function (x) { return x.price * 100; }) : null, true, '', 'prices') +
      stat(ico(IC.coins, 13) + ' Market pay', pc(S.idx.pay), 'your people: ' + h.sgn(gapAll) + ' against it', has('mpay') ? H.map(function (x) { return x.mpay * 100; }) : null, false, '', 'marketpay', gapAll < -.06 ? 'warn' : '') +
      stat(ico(IC.cloud, 13) + ' Uncertainty', Math.round(unc), S.lastTownhall ? 'last town hall: week ' + S.lastTownhall : 'no town hall yet', col('unc'), false, '', 'uncertainty', unc > 50 ? 'bad' : unc > 35 ? 'warn' : '') + '</div></section>';
    var depts = h.units().map(function (d) {
      var hp = E.headPos(S, d), hd = hp ? E.holder(S, hp.id) : null, mem = E.deptMembers(S, d), mo = 0; mem.forEach(function (p) { mo += p.morale; });
      var rr = rp ? rp.deptRate.filter(function (x) { return x.dept === d; })[0] : null, rate = rr ? rr.rate : null, coh = E.deptCoh(S, d) * 100, alg = S.depts[d].align, u = h.unit(d);
      var kn = mem.filter(function (p) { return E.loadKnown(S, p); }), ov = kn.filter(function (p) { return E.loadView(S, p).L > 1.1; }).length, mv = mem.length ? mo / mem.length : 0;
      return '<tr><td data-label="Team"><span class="grp-dot" style="display:inline-block;background:' + u.color + '"></span> ' + esc(u.en) + '</td><td data-label="Head">' + (hd ? esc(hd.name) : '<span class="vacant-tag">Vacant</span>') + '</td><td class="num" data-label="People">' + mem.length + '</td>' +
        '<td data-label="Morale">' + meter(mv, h.moodCls(mv)) + '</td><td data-label="Cohesion">' + meter(coh, coh >= 55 ? 'good' : coh >= 40 ? 'warn' : 'bad') + '</td><td data-label="Alignment">' + meter(alg, alg >= 55 ? 'good' : alg >= 40 ? 'warn' : 'bad') + '</td><td class="num" data-label="Teamwork">×' + E.teamMult(S, d, 'reciprocal').toFixed(2) + '</td>' +
        '<td class="num" data-label="Overloaded">' + (kn.length ? ov + ' of ' + kn.length + ' seen' : 'not seen') + '</td><td class="num" data-label="Tasks landed">' + (rate == null ? '-' : pc(rate)) + '</td></tr>';
    }).join('');
    var needs10 =       '<div class="card needs"><h3>' + ico(IC.warn, 15) + ' Needs you <span>' + (W.n - W.problems.n) + '</span></h3>' + (E.handledShare && E.handledShare(S, 4) ? (function () { var hs = E.handledShare(S, 4); return '<p class="small heads-share">' + ico(IC.people, 13) + ' Your heads handled <b>' + Math.round(hs.share * 100) + '%</b> of what came up in the last ' + hs.weeks + ' week' + (hs.weeks > 1 ? 's' : '') + ' (' + hs.heads + ' of ' + (hs.heads + hs.you) + ').</p>'; })() : '') + warnHtml(S, W) + (W.problems.n ? '<button class="btn small" style="margin-top:10px" data-act="openProblems" data-ic="problem">' + W.problems.n + ' problem' + (W.problems.n === 1 ? '' : 's') + ' to work out</button>' : '') + '</div>';   /* v0.10: what needs you comes first */
    return '<div class="page" data-scroll="dash"><h1>Dashboard</h1>' + needs10 + '<div class="hero v5">' + U.objectiveHtml(S) + fbar + '</div>' +
      '<div class="grp-row">' + money + pplG + ops + '</div>' + (U.dirCard9 ? '<div class="dir-row9">' + (U.gauge9 ? U.gauge9(S) : '') + U.dirCard9(S) + '</div>' : '') + '<div class="grp-row one">' + market + '</div>' +
      '<div class="card" style="margin-top:var(--gapx)"><h3>' + ico(IC.activity, 15) + ' How the work flowed last week</h3>' + U.flowHtml(S, rp) + '</div>' +
      '<div class="card" style="margin-top:var(--gapx)"><h3>' + ico(IC.org, 15) + ' Teams ' + h.infoBtn('cohesion') + '</h3><div class="tbl-scroll"><table class="tbl teams"><thead><tr><th>Team</th><th>Head</th><th class="num">People</th><th>Morale</th><th>Cohesion</th><th>Alignment</th><th class="num">Teamwork</th><th class="num">Overloaded</th><th class="num">Tasks landed</th></tr></thead><tbody>' + depts + '</tbody></table></div></div></div>';
  };
  U.ACT.openProblems = function () { UI.bell = true; UI.logView = 'problem'; render(); };

  /* ---------- Calendar page ---------- */
  U.views.calendar = function (S) {
    var c = S.people.ceo, used = E.usedBlocks(S), cap = S.usable == null ? 20 : S.usable, own = E.ownPlanned(S), P = UI.place && !UI.place.modal ? UI.place : null;
    var pds = P ? E.describeBlock(S, P.b) : null, moving = P && P.from != null, grid = U.cal.gridHtml(S, P).replace('<div class="cal-grid', '<div data-scroll="calgrid" class="cal-grid'), placeBar = '';
    if (P) placeBar = '<div class="place-bar' + (P.copy ? ' copy' : '') + '"><div><b>' + (moving ? 'Moving: ' : P.copy ? 'Copying: ' : 'Placing: ') + esc(pds.label) + (!P.copy && P.left > 1 ? ' (' + P.left + ' to place)' : '') + '</b><span>' + (P.copy ? 'Click every free block where it should go. Esc when you are done. ' : '') + U.cal.placeHint(S, P) + '</span></div><button class="btn small" data-act="placeCancel">' + (P.copy ? 'Done' : 'Cancel') + '</button></div>';
    var legend = '<div class="legend ic">' + Object.keys(D.BLOCK_TYPES).map(function (k) { return '<span data-tip="' + esc(D.BLOCK_TYPES[k].en) + '"><i style="background:' + D.BLOCK_TYPES[k].color + '"></i><em>' + esc(D.BLOCK_TYPES[k].en.split(' ')[0]) + '</em></span>'; }).join('') + '<span data-tip="Free"><i style="background:transparent;border:1px dashed var(--ink-3)"></i><em>Free</em></span></div>';
    var ownRows = D.CEO_TASKS.map(function (ct) {
      var v = S.meters[ct.meter], n = own[ct.id], o = E.ownPlus(S, ct.id, n), tx = D.OWN_PLUS[ct.id];
      return '<div class="own-row v5"><span class="on-n" data-tip="' + esc(ct.why) + '"><b>' + esc(ct.name) + '</b>' +
        '<span class="oplus"><i class="c10-up' + (o.buff ? ' on good' : '') + '" data-tip="' + esc('Each block over the need is a try at: ' + tx.buff + '. More blocks, a chance of a bigger reward. Your ' + D.SKILL[ct.skill].en + ' (level ' + o.level + ') moves the odds.' + (o.over ? ' Now, with ' + o.over + ' over: ' + E.oddsWord(o.winP).word.toLowerCase() + '.' : ' Each block: ' + E.oddsWord(o.p).word.toLowerCase() + '.')) + '">▲ <b>' + (ct.need + 1) + '+</b> <span class="c10-t">' + esc(D.OWN_CHIP10 && D.OWN_CHIP10[ct.id] ? D.OWN_CHIP10[ct.id].buff : tx.buff) + '</span>' + (o.over ? ' <em class="ow">' + esc(E.oddsWord(o.winP).word) + '</em>' : '') + '</i><i class="c10-dn' + (o.risk ? ' on bad' : '') + '" data-tip="' + esc('Two or more over the need: ' + tx.risk + '. The risk grows with every extra block; a higher ' + D.SKILL[ct.skill].en + ' lowers it.' + (o.risk ? ' Now: ' + E.riskWord(o.riskP).word.toLowerCase() + '.' : '')) + '">▼ <b>' + (ct.need + 2) + '+</b> <span class="c10-t">' + esc(D.OWN_CHIP10 && D.OWN_CHIP10[ct.id] ? D.OWN_CHIP10[ct.id].risk : tx.risk.split(':')[0]) + '</span>' + (o.risk ? ' <em class="ow">' + esc(E.riskWord(o.riskP).word) + '</em>' : '') + '</i></span></span>' +
        '<span class="mono ' + (n < ct.need ? 'bad-t' : 'good-t') + '" data-tip="Blocks planned of blocks needed, and the chance it moves forward this week">' + n + ' / ' + ct.need + '<br><span class="small muted">' + pc(E.ownOdds(S, ct, n)) + '</span></span>' + meter(v, v >= 55 ? 'good' : v >= 40 ? 'warn' : 'bad', true) +
        '<button class="icon-btn sm add" data-act="book" data-t="own" data-task="' + ct.id + '" data-tip="Add a block" aria-label="Add a block of ' + esc(ct.name) + '">' + ico(IC.plus, 16) + '</button></div>';
    }).join('') + (U.ownFreeRows10 ? U.ownFreeRows10(S, own) : '');
    var open = S.inbox.filter(function (x) { return !x.done; });
    var evs = open.map(function (it) {
      var ev = D.EVENT[it.ev], o = it.mode === 'skip' ? null : E.eventOddsPlan(S, it), cur = it.mode === 'attend' && it.bundle ? 'bundle' : it.mode, list = cur === 'bundle' ? U.companions(S, it) : E.delegates(S, it), who = cur === 'bundle' ? (it.extra || [])[0] : it.delegate;
      return '<div class="ev-card' + (it.post ? ' post' : '') + '"><h4>' + ico(IC.flag, 15) + ' ' + esc(ev.title) + '</h4><p class="small">' + h.rich(ev.desc) + '</p><p><b>' + D.DAYS[it.day] + ' ' + D.SLOTS[it.slot] + '</b> · ' + ev.blocks + ' block' + (ev.blocks > 1 ? 's' : '') + (ev.optional ? ' · optional' : '') + (it.post ? ' · <span class="warn-t">put off once</span>' : '') + (E.canPostpone(S, it) ? '<button class="btn tiny ev-post" data-act="evPostpone" data-item="' + it.id + '" data-tip="' + esc('Move it one or two weeks. ' + E.POSTPONE[it.ev]) + '">Postpone</button>' : '') + '</p>' +
        '<div class="seg small ev-modes io" style="margin-top:8px">' + [['attend', 'Go myself', 'user'], ['bundle', 'Bring someone', 'people'], ['delegate', 'Send someone', 'send'], ['skip', ev.optional ? 'Pass' : 'Nobody goes', 'ban']].map(function (m) { return '<button data-act="evMode" data-item="' + it.id + '" data-mode="' + m[0] + '" data-ic="' + m[2] + '" aria-pressed="' + (cur === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</div>' +
        (cur === 'delegate' || cur === 'bundle' ? '<div class="field" style="margin-top:8px">' + (cur === 'bundle' ? 'Who comes with you' : 'Who goes in your place') + '<select id="del-' + it.id + '" data-chg="evDel" data-item="' + it.id + '" data-mode="' + cur + '">' + list.map(function (p) { var bz = p.busy && [0, 1].some(function (k) { return k < ev.blocks && p.busy.indexOf(it.day * 4 + it.slot + k) >= 0; }); return '<option value="' + p.id + '"' + (who === p.id ? ' selected' : '') + '>' + esc(p.name) + ' · ' + esc(E.posOf(S, p).title) + (bz ? ' · busy then' : '') + '</option>'; }).join('') + '</select></div>' : '') +
        (o ? U.oddsHtml(o) + '<div class="bl-act"><button class="btn small" data-act="book" data-t="prep" data-item="' + it.id + '"' + (E.prepCount(S, it) >= 2 ? ' disabled' : '') + '>+ Prepare block</button><span class="small muted prep-n">' + Math.min(2, E.prepCount(S, it)) + ' of 2</span></div>'
          : '<div class="note bad">If nobody goes: ' + esc(E.fxText(ev.lose) || 'nothing happens') + '.</div>') + '</div>';
    }).join('');
    var bls = S.backlog.filter(function (x) { return x.kind !== 'support' && x.kind !== 'payroll'; }).sort(function (a, b2) { return a.due - b2.due; }), todo = bls.filter(function (x) { return needBlock(S, x); });
    var bl = todo.map(function (x) {
      var planned = E.backlogPlanned(S, x), need = x.kind === 'union' ? x.blocks - x.done : 1, due = x.due <= S.week;
      var extra = x.kind === 'union' ? U.oddsHtml(E.unionOdds(S, { done: x.done + planned, blocks: x.blocks }), 'Chance the talks settle it') : '';
      return '<div class="bl-card' + (due ? ' due' : '') + '" data-tip="' + esc(U.cal.backlogWhy(S, x)) + '"><h4>' + h.rich(E.backlogTitle(S, x)) + '</h4>' + extra + '<div class="bl-act"><span class="pill ' + (due ? 'bad' : 'mixed') + '">' + (due ? 'Due this week' : 'Due week ' + x.due) + '</span>' +
        '<button class="btn small primary" data-act="blSchedule" data-id="' + x.id + '">Book ' + (need - planned > 1 ? (need - planned) + ' blocks' : 'a block') + '</button></div></div>';
    }).join('');
    var orders = (S.orders || []).filter(function (o) { return o.week === S.week; }).map(function (o) { return '<div class="sr-row">' + ico(IC[D.BLOCK_IC[o.kind]] || IC.send, 16) + '<span><b>' + esc(E.orderTitle(S, o)) + '</b><small>The manager does it this week, no block of yours</small></span><button class="icon-btn" data-act="orderCancel" data-id="' + o.id + '" data-tip="Cancel this order" aria-label="Cancel this order">' + ico(IC.trash, 15) + '</button></div>'; }).join('');
    var w = E.nextWindow(S, 'hq'), inW = E.inWindow(S, 'hq');
    var winPill = '<span class="pill ' + (inW ? 'good' : '') + ' tap-tip" data-ic="review" data-tip="' + (inW ? 'Review period open until week ' + w[1] : w ? 'Next review period: weeks ' + w[0] + ' to ' + w[1] : 'No review period left this year') + '. Performance and promotion reviews belong in it.">' + (inW ? 'Open to W' + w[1] : w ? 'W' + w[0] + '-' + w[1] : 'None left') + '</span>';
    var usePill = '<span class="pill ' + (used >= cap ? 'bad' : used > 13 ? 'mixed' : 'good') + ' tap-tip" data-ic="cal" data-tip="' + used + ' of ' + cap + ' usable blocks booked.' + (cap < 20 ? ' You are worn down: ' + (20 - cap) + ' fewer this week after ' + esc(S.cutWhy || 'a hard week') + '.' : ' Leave some free: each booked block adds to your stress.') + '">' + used + '/' + cap + '</span>';
    var side = '<aside class="cal-side" data-scroll="calside">' + (open.length ? '<h3>' + ico(IC.flag, 14) + ' Events <span>' + open.length + '</span></h3>' + evs : '') +
      '<h3>' + ico(IC.calplus, 14) + ' Needs a block <span>' + todo.length + '</span></h3>' + (bl || '<div class="empty">' + (bls.length ? 'All ' + bls.length + ' are on your calendar.' : 'Nobody is waiting on you.') + '</div>') +
      (orders ? '<h3>' + ico(IC.send, 14) + ' With your managers</h3>' + orders : '') + U.cal.seriesHtml(S) + '</aside>';
    return '<div class="cal-wrap' + (UI.run ? ' running' : '') + '" data-scroll="calwrap"><div class="cal-main" data-scroll="cal"><h1>Calendar</h1>' +
      '<div class="cal-head"><span class="stress tap-tip" data-tip="Your stress. Yellow from 58, red from 75. Two days running in yellow costs 1 block next week, a day in red 2, two days running in red 3.">' + ico(IC.frown, 15) + meter(c.stress, h.stressCls(c.stress)) + '<b class="mono">' + Math.round(c.stress) + '</b></span>' + usePill + winPill +
      '<span class="top-gap"></span>' + (S.report && S.report.week === S.week - 1 ? '<button class="icon-btn sm bd" data-act="weekReport" data-tip="Last week, day by day" aria-label="Last week, day by day">' + ico(IC.doc, 16) + '</button>' : '') + (U.secBtn ? U.secBtn(S) : '') + '<button class="btn small primary" data-act="addAny">+ Book your time</button><button class="icon-btn sm bd" data-act="clearWeek" data-tip="Clear week" aria-label="Clear week">' + ico(IC.trash, 16) + '</button><button class="icon-btn sm bd" data-act="saveTpl" data-tip="Save your own-work blocks as the standing week: they repeat every week" aria-label="Save as standing week">' + ico(IC.save, 16) + '</button></div>' + placeBar + grid + legend +
      '<div class="card" style="margin-top:16px"><h3>' + ico(IC.brief, 15) + ' Your own work <span>planned / needed</span></h3>' + ownRows + '</div></div>' + side + U.runPanel(S) + '</div>';
  };
  U.ACT.orderCancel = function (d) { E.cancelOrder(U.state, d.id); save(); render(); };

  /* ---------- Results: two charts, the months, and the one log ---------- */
  U.views.results = function (S) {
    var H = S.history, W = E.waiting(S);
    function col(k) { return H.map(function (x) { return x[k]; }); }
    var charts = '<div class="grid g2"><div class="card"><h3>' + ico(IC.money, 15) + ' Money, per week</h3>' + U.chart([{ n: 'Revenue', c: '#4F7942', v: col('rev') }, { n: 'Costs', c: '#B2432E', v: col('cost') }], { fmt: baht, min: 0 }) + '</div>' +
      '<div class="card"><h3>' + ico(IC.people, 15) + ' People</h3>' + (U.knownChart ? U.knownChart(S) : '') + '</div></div>';
    var months = '<div class="card" style="margin-top:var(--gapx)"><h3>' + ico(IC.cal, 15) + ' Months <span>4 weeks each</span></h3>' + (S.months.length ? '<div class="tbl-scroll"><table class="tbl"><thead><tr><th>Month</th><th class="num">Revenue</th><th class="num">Costs</th><th class="num">Profit</th><th class="num">Cash at close</th><th class="num">People</th><th class="num">Morale</th><th class="num">Alignment</th></tr></thead><tbody>' +
      S.months.map(function (m) { return '<tr><td>Month ' + m.m + '</td><td class="num">' + full(m.rev) + '</td><td class="num">' + full(m.cost) + '</td><td class="num ' + (m.profit >= 0 ? 'good-t' : 'bad-t') + '">' + full(m.profit) + '</td><td class="num">' + full(m.cash) + '</td><td class="num">' + m.head + '</td><td class="num">' + (U.kAt ? U.kAt(S, 'morale', m.m * 4) : Math.round(m.morale)) + '</td><td class="num">' + Math.round(m.align) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">The first month closes after week 4.</div>') + '</div>';
    var log = '<div class="card log-card" style="margin-top:var(--gapx)" id="the-log"><h3>' + ico(IC.activity, 15) + ' Log</h3>' + viewTabs(S, UI.lv, 'lv', W) + '<div class="lv-body">' + logHtml(S, UI.lv, 300) + '</div></div>';
    return '<div class="page" data-scroll="results"><h1>Results</h1>' + charts + months + log + '</div>';
  };
  U.ACT.logAll = function () { U.go('results'); UI.run = null; UI.dlg = null; UI.bell = false; UI.lv = 'activity'; render(); var el = document.getElementById('the-log'); if (el && el.scrollIntoView) el.scrollIntoView(); };

  /* ---------- tutorial, objective, game over: fewer words, more signs ---------- */
  function tcard(icon, title, text) { return '<div class="tcard">' + ico(IC[icon], 22) + '<b>' + title + '</b><span>' + text + '</span></div>'; }
  var TUT = [
    { t: 'Your job', s: 'You run the company. You do not do the work.',
      b: '<div class="tut-chain"><span>People</span><i>→</i><span>Culture</span><i>→</i><span>Productivity</span><i>→</i><span>Output</span><i>→</i><span>Revenue</span></div><div class="tcards">' +
        tcard('coach', 'Skills', 'decide whether a task lands each week') + tcard('half', 'Traits', 'decide how people get on and how much they can take') + tcard('warn', 'Doing nothing', 'sinks the company: pay drifts, direction fades, people leave') + '</div>' },
    { t: 'Your week', s: 'Plan, run, get interrupted.',
      b: '<div class="tcards">' + tcard('cal', 'Plan', '20 blocks. Every action costs one. Leave some free.') + tcard('play', 'Run', 'The week plays out on your Calendar, day by day.') + tcard('flag', 'Events', 'land on you. Go, send someone, or pay for ignoring it.') +
        tcard('frown', 'Your stress', 'Days that end in yellow or red cost you blocks next week.') + tcard('brief', 'Own work', 'One block over the need gives a boost. Two over adds a risk.') + tcard('send', 'Managers', 'can do it for you, below your direct reports. You learn less.') + '</div>' },
    { t: 'Your people', s: 'You only know what you take time to find out.',
      b: '<div class="tcards">' + tcard('eye', 'Hidden', 'Traits, mood and workload stay hidden until you spend time with someone.') + tcard('target', 'Focus', 'Tap up to two Dashboard tiles. Conversations report back on them.') + tcard('one', '1:1s', 'can repeat every week and have their own topic.') +
        tcard('bell', 'The bell', 'holds everything that needs you: warnings, problems, people, activity.') + tcard('problem', 'Problems', 'can be handed to someone, or fixed with one of your blocks.') + tcard('org', 'Org Explorer', 'chart or list. Tap a person for their profile.') + '</div>' },
    { t: 'Your company', s: 'What the company decides once and lives with.',
      b: '<div class="tcards">' + tcard('userplus', 'Recruitment', 'One tab per open seat. Interview, then hire.') + tcard('building', 'Company Hub', 'Policies, benefits, practices, office, branch.') + tcard('stamp', 'Payroll', 'comes to you every four weeks. Check it or trust it.') + '</div>' +
        '<p>Next you choose one objective, judged at the end of the game.</p><p class="small muted">All people, companies and events are fictional. Costs and rules are game rules, not legal guidance.</p>' }
  ];
  U.dialogs.tut = function (S, d) {
    var p = TUT[d.page], last = d.page === TUT.length - 1;
    var dotsH = '<div class="tut-dots">' + TUT.map(function (x, i) { return '<button data-act="tutGo" data-v="' + i + '" aria-label="Page ' + (i + 1) + '" aria-current="' + (i === d.page) + '"></button>'; }).join('') + '</div>';
    return dlg(p.t, (d.page + 1) + ' of ' + TUT.length + ' · ' + esc(p.s), '<div class="tut">' + p.b + '</div>',
      dotsH + '<span class="top-gap"></span>' + (d.page > 0 ? '<button class="btn" data-act="tutGo" data-v="' + (d.page - 1) + '">Back</button>' : '<button class="btn" data-act="tutSkip">Skip</button>') +
      '<button class="btn primary" data-act="' + (last ? 'tutSkip' : 'tutGo') + '" data-v="' + (d.page + 1) + '">' + (last ? (S.objective ? 'Done' : 'Choose my objective') : 'Next') + '</button>', true);
  };
  U.ACT.tutGo = function (d) { UI.dlg.page = Math.max(0, Math.min(TUT.length - 1, +d.v)); render(); };
  var OBJ_IC = { revenue: 'coins', cash: 'money', people: 'userplus', culture: 'cohesion', branch: 'pin' };
  U.dialogs.objective = function () {
    var body = '<div class="obj-grid">' + D.OBJECTIVES.map(function (o) { return '<button class="obj" data-act="objPick" data-id="' + o.id + '">' + ico(IC[OBJ_IC[o.id]] || IC.trophy, 24) + '<b>' + esc(o.en) + '</b><span class="th">' + esc(o.th) + '</span><small>' + esc(o.desc) + '</small></button>'; }).join('') + '</div>';
    return dlg('Choose your objective', 'One aim for the year, judged at week 52', body, '', true);
  };
  U.dialogs['new'] = function () { return dlg('Start a new game?', '', '<p>' + ico(IC.refresh, 16) + ' This replaces the company you are running now.</p>', '<button class="btn" data-act="closeDlg">Keep playing</button><button class="btn danger" data-act="newDo">New game</button>'); };
  U.dialogs.over = function (S) {
    var bust = S.over && S.over.why === 'cash';
    var body = '<div class="note ' + (bust ? 'bad' : 'ok') + '">' + ico(bust ? IC.warn : IC.trophy, 16) + ' ' + (bust ? 'Out of cash and credit in week ' + S.over.week + '.' : 'You finished year one.') + '</div>' + U.objectiveHtml(S, true);
    return dlg(bust ? 'Out of cash' : 'Year one complete', D.COMPANY.en, body, '<button class="btn" data-act="closeDlg">Look around</button><button class="btn primary" data-act="newDo">New game</button>', true);
  };

  /* ---------- payroll: one decision. How sure is Finance, and do you check it yourself? ---------- */
  U.dialogs.payroll = function (S) {
    var pr = S.payrun;
    if (!pr) return dlg('Payroll', '', '<div class="empty">Nothing to review right now.</div>', '<button class="btn primary" data-act="closeDlg">Close</button>');
    var fl = pr.issues.filter(function (i) { return i.flagged; }), diff = pr.prev ? pr.total - pr.prev : null, booked = S.cal.some(function (b) { return b && b.t === 'paycheck'; });
    var sure = pr.checked ? ['good', 'check', 'You checked every line.'] : pr.sure >= .75 ? ['good', 'check', 'Finance is confident nothing else is missing.'] : pr.sure >= .5 ? ['warn', 'help', 'Finance thinks it is complete, but is not sure.'] : ['bad', 'warn', 'Finance has not checked it closely.'];
    var body = '<div class="pay-line"><span>' + ico(IC.people, 15) + '<b>' + pr.head + '</b> paid</span><span>' + ico(IC.money, 15) + '<b>' + baht(pr.total) + '</b></span>' + (diff == null ? '' : '<span class="muted">' + (diff >= 0 ? '+' : '-') + baht(Math.abs(diff)) + ' on last month</span>') + '</div>' +
      '<div class="blurb ' + sure[0] + '">' + ico(IC[sure[1]], 14) + '<span>' + sure[2] + '</span></div>' +
      (fl.length ? '<div class="rows" style="margin-top:8px">' + fl.map(function (i) { return '<div class="row static"><span class="f-ic f-bad">' + ico(IC.warn, 15) + '</span><span class="row-m"><b>' + esc(i.text) + '</b></span><span class="row-r"><span class="pill ' + (i.byYou ? 'info' : '') + '">' + (i.byYou ? 'found by you' : 'found by Finance') + '</span></span></div>'; }).join('') + '</div>' : '');
    var foot = pr.approved ? '<span class="pill good">' + (pr.auto ? 'Approved on your check' : 'Approved') + '</span><span class="top-gap"></span><button class="btn primary" data-act="closeDlg">Close</button>'
      : pr.checked ? '<span class="pill good pay-auto" data-ic="check">Approved at the end of this week</span><span class="top-gap"></span><button class="btn" data-act="payApprove" data-tip="No need to: your check counts as the approval when the week closes.">Approve now</button><button class="btn primary" data-act="closeDlg">Close</button>'
      : '<button class="btn" data-act="payCheck"' + (pr.checked || booked ? ' disabled' : '') + ' data-ic="search" data-tip="One block of your time. It finds whatever Finance missed, and it counts as your approval when the week closes.">Check it myself</button><button class="btn primary" data-act="payApprove" data-tip="A gap nobody catches goes out wrong: someone is paid late or short, or cash leaks.">Approve</button>';
    return dlg('Payroll for month ' + pr.month, pr.approved ? 'Approved' : 'Due this week', body, foot);
  };
  U.payCard = function (S) {
    var pr = S.payrun; if (!pr || pr.approved) return '';
    if (pr.checked) return '<div class="alert-row">' + ico(IC.stamp, 15) + '<span>Payroll for month ' + pr.month + ': you checked it. Approved when this week closes.</span><button class="btn tiny" data-act="payOpen">Open</button></div>';
    return '<div class="alert-row bad">' + ico(IC.stamp, 15) + '<span>Payroll for month ' + pr.month + ' is due this week.</span><button class="btn tiny primary" data-act="payOpen">Review</button></div>';
  };

  /* ---------- one window for handing a problem to someone: to find the cause, or to put it right ---------- */
  function odds3(a, hi, mid) { return a >= hi ? ['good', 'Likely'] : a >= mid ? ['mixed', 'Fair chance'] : ['bad', 'Long shot']; }
  function whoDlg(S, o) {
    var rows = o.list.map(function (p) { var w = o.word(p); return '<button class="row" data-act="' + o.act + '" ' + o.attrs + ' data-pid="' + p.id + '">' + h.avatar(p) + '<span class="row-m"><b>' + esc(p.name) + '</b><small>' + esc(E.posOf(S, p).title) + '</small></span><span class="row-r"><span class="pill ' + w[0] + '">' + w[1] + '</span>' + h.loadTagP(S, p) + '</span></button>'; }).join('');
    var me = o.word(S.people.ceo);
    return dlg('Who takes this on?', esc(o.what), '<div class="who-note">' + ico(IC[o.icon], 15) + '<span>' + o.note + ' You: <b>' + me[1] + '</b>.</span></div><div class="rows">' + rows + '</div>',
      '<button class="btn" data-act="closeDlg">Cancel</button>' + o.mine, true);
  }
  U.dialogs.fixAsk = function (S, d) {
    var e = E.entry(S, d.n); if (!e) return '';
    var list = E.people(S).filter(function (p) { return E.working(p) && p.status === 'active'; }).sort(function (a, b) { return E.fixOdds(S, b, e) - E.fixOdds(S, a, e); }).slice(0, 8);
    return whoDlg(S, { what: E.short(e.x), icon: 'wrench', note: 'Put it right: about four hours of their week, or one block of yours.', list: list, act: 'fixAssign', attrs: 'data-n="' + e.n + '"', word: function (p) { return odds3(E.fixOdds(S, p, e), .7, .5); },
      mine: '<button class="btn primary" data-act="fixMine" data-n="' + e.n + '" data-ic="calplus">I do it myself</button>' });
  };
  U.dialogs.diagAsk = function (S, d) {
    var dg = S.diag.filter(function (x) { return x.id === d.id; })[0]; if (!dg) return '';
    var list = E.people(S).filter(function (p) { return E.working(p) && p.status === 'active'; }).sort(function (a, b) { return E.diagAcc(S, b) - E.diagAcc(S, a); }).slice(0, 8);
    return whoDlg(S, { what: 'Find out ' + E.diagTitle(dg), icon: 'search', note: 'Find the cause: about six hours a week until it is done. A weak analyst can land on a plausible wrong answer.', list: list, act: 'diagAssign', attrs: 'data-id="' + dg.id + '"', word: function (p) { return odds3(E.diagAcc(S, p), .8, .62); },
      mine: '<button class="btn primary" data-act="book" data-t="diag" data-id="' + dg.id + '" data-ic="calplus">I do it myself</button>' });
  };
  U.ACT.saveTpl = function () { E.saveTemplate(U.state); toast('Saved. Your own-work blocks now repeat every week.'); save(); render(); };
})();
