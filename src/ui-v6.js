/* People Ops v0.6 - screens, part 7: the v0.6 changes. Loaded last. */
(function () {
  'use strict';
  var D = window.PO_DATA, E = window.PO, U = window.PO_UI, UI = U.UI, IC = U.IC, h = U.h;
  var esc = h.esc, baht = h.baht, full = h.full, pc = h.pc, ico = h.ico, meter = h.meter, dlg = h.dlg, toast = h.toast, save = h.save, rich = h.rich;
  function render() { U.render(); }
  function first(n) { return String(n).split(' ')[0]; }

  /* ---------- Note 2: Ctrl+C copies the block you picked; you paste by clicking free blocks; Esc stops ---------- */
  var NO_COPY6 = { interview: 1, fix: 1, paycheck: 1, prep: 1, pay: 1, retain: 1, probation: 1, grieve: 1, event: 1, mand: 1, cont: 1, heads: 1 };
  U.canCopyBlock = function (b) { return !!b && !NO_COPY6[b.t]; };
  var slot0 = U.ACT.slot;
  U.ACT.slot = function (d) { var S = U.state, i = +d.i; if (!UI.place) UI.calSel = S.cal[i] && i >= E.minIndex(S) ? E.headOf(S, i) : null; slot0(d); };
  function copySel() {
    var S = U.state, i = UI.dlg && UI.dlg.type === 'block' ? UI.dlg.i : UI.calSel, b = i != null ? S.cal[i] : null;
    if (!b || UI.place) return false;
    if (!U.canCopyBlock(b)) { toast('This kind of block cannot be copied'); return true; }
    var c = JSON.parse(JSON.stringify(b)); delete c.series; delete c.span; delete c.rep;
    UI.dlg = null; U.startPlace(c, null, 99); UI.place.copy = true; render();
    return true;
  }
  U.copySel = copySel;
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!UI.place && !UI.dlg && UI.calSel != null) { UI.calSel = null; render(); } return; }
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || String(e.key).toLowerCase() !== 'c') return;
    if (UI.tab !== 'calendar' || UI.running) return;
    var t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (window.getSelection && String(window.getSelection())) return;
    if (copySel()) e.preventDefault();
  });
  var afterRender0 = U.afterRender;
  U.afterRender = function () {
    if (afterRender0) afterRender0();
    var S = U.state; if (!S) return;
    if (UI.calSel != null && (!S.cal[UI.calSel] || UI.tab !== 'calendar')) UI.calSel = null;
    if (UI.calSel != null && !UI.place) document.querySelectorAll('.cal-grid [data-act=slot][data-i="' + UI.calSel + '"]').forEach(function (el) { el.classList.add('ksel'); });
  };

  /* ---------- Note 13: a session that comes with a heads-up cannot go where no block is free before it ---------- */
  var slot13 = U.ACT.slot;
  U.ACT.slot = function (d) {
    var S = U.state, P = UI.place, i = +d.i;
    if (P && P.from == null && P.then && P.then.heads && P.then.heads.length && i >= E.minIndex(S) && !S.cal[i] && !E.freeBefore(S, i)) { toast('The heads-up needs a free block before the session. Pick a later time.'); return; }
    slot13(d);
  };

  /* ---------- Note 5: set how a block repeats, from its own window ---------- */
  IC.repeat = IC.repeat || '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 014-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 01-4 4H4"/>';
  U.ACT.blockRepeat = function (d) {
    var S = U.state, i = +d.i;
    if (d.v === '0') { E.stopRepeatAt(S, i); toast('It no longer repeats. This week stays as it is.'); }
    else {
      var r = E.addRepeat(S, i, d.v === 'd' ? 'd' : +d.v); if (r.err) { toast(r.err); return; }
      toast(d.v === 'd' ? 'Every day' + (r.more ? ': on ' + r.more + ' more day' + (r.more > 1 ? 's' : '') + ' this week' : '') + '.' : 'Repeats ' + E.EVERY[d.v].toLowerCase() + ' from next week.');
    }
    save(); render();
  };
  U.ACT.repStop = function (d) { E.stopRepeat(U.state, d.id); toast('It no longer repeats. This week stays as it is.'); save(); render(); };
  /* editing a repeating block changes the repeat too */
  var book5 = U.book;
  U.book = function (b, opt) {
    var S = U.state, P = UI.pick, at = P && P.edit && P.i != null ? E.headOf(S, P.i) : null, old = at != null ? S.cal[at] : null, r = old ? E.repeatOf(S, old) : null;
    book5(b, opt);
    if (r && S.cal[at] && !S.cal[at].rep && E.canRepeat(S.cal[at])) { var c = JSON.parse(JSON.stringify(S.cal[at])); delete c.rep; delete c.span; delete c.series; r.b = c; S.cal[at].rep = r.id; }
  };
  var afterRender5 = U.afterRender;
  U.afterRender = function () {
    if (afterRender5) afterRender5();
    var S = U.state; if (!S || UI.tab !== 'calendar') return;
    document.querySelectorAll('.cal-grid [data-act=slot]').forEach(function (el) { var b = S.cal[+el.getAttribute('data-i')]; if (b && (b.rep || b.series)) el.classList.add('rpt'); });
  };

  /* ---------- Note 12: presets, at the top of "Book your time" ---------- */
  var PRE_SUB = { ones: 'Topic and repeat for everyone', walks: 'One block per team', own: 'Up to what each task needs' };
  U.presetsHtml = function (S) {
    return '<h4>Presets</h4><div class="pick-grid presets">' + Object.keys(E.PRESETS).map(function (k) {
      var pr = E.PRESETS[k], n = E.presetPlan(S, k).items.length;
      return '<button class="pick preset" style="border-left-color:var(--gold)" data-act="presetOpen" data-k="' + k + '"' + (n ? '' : ' disabled') + '>' + ico(IC[pr.ic] || IC.cal, 17) + '<span>' + esc(pr.short) + '<small>' + (n ? n + ' block' + (n > 1 ? 's' : '') + ' · ' + PRE_SUB[k] : 'Nothing left to book') + '</small></span></button>';
    }).join('') + '</div>';
  };
  U.ACT.presetOpen = function (d) { UI.pick = { i: null, step: 'preset', preset: d.k, every: 0, topic: null, k: null }; UI.dlg = { type: 'pick' }; render(); };
  U.ACT.presetEvery = function (d) { UI.pick.every = d.v === '0' ? 0 : +d.v; render(); };
  U.ACT.presetTopic = function (d) { UI.pick.topic = d.v ? { k: 'dash', v: d.v, label: d.label } : null; render(); };
  U.ACT.presetBook = function () {
    var S = U.state, P = UI.pick, r = E.applyPreset(S, P.preset, { every: P.every, topic: P.topic });
    toast('Booked ' + r.put.length + (r.miss.length ? '. No room for: ' + r.miss.join(', ') : '') + (P.every ? '. Repeats ' + E.EVERY[P.every].toLowerCase() + '.' : '.'));
    UI.pick = null; UI.dlg = null; save(); render();
  };
  var pick12 = U.dialogs.pick;
  U.dialogs.pick = function (S, d) {
    var P = UI.pick; if (!P || P.step !== 'preset') return pick12(S, d);
    var pr = E.PRESETS[P.preset], plan = E.presetPlan(S, P.preset, P), n = plan.items.length;
    var list = '<div class="rows preset-list">' + plan.items.map(function (x) { var p = x.b.pid ? S.people[x.b.pid] : null; return '<div class="row static">' + (p ? h.avatar(p) : '<span class="hic">' + ico(IC[D.BLOCK_IC[x.b.t]] || IC.cal, 16) + '</span>') + '<span class="row-m"><b>' + esc(x.label) + '</b>' + (p ? '<small>' + esc(E.posOf(S, p).title) + '</small>' : '') + '</span></div>'; }).join('') +
      plan.skip.map(function (x) { return '<div class="row static off"><span class="hic">' + ico(IC.x || IC.cal, 14) + '</span><span class="row-m"><b>' + esc(x.label) + '</b><small>' + esc(x.why) + '</small></span></div>'; }).join('') + '</div>';
    var topic = P.preset === 'ones' ? '<h4>Talk about</h4><div class="chips topic-chips"><button class="chip' + (!P.topic ? ' on' : '') + '" data-act="presetTopic" data-v="">Nothing special</button><button class="chip' + (P.topic && P.topic.k === 'grow' ? ' on' : '') + '" data-act="presetTopic" data-v="grow">Develop yourself</button>' +
      D.TOPICS.map(function (t) { return '<button class="chip' + (P.topic && P.topic.v === t.id ? ' on' : '') + '" data-act="presetTopic" data-v="' + t.id + '" data-label="' + esc(t.en) + '">' + esc(t.en) + '</button>'; }).join('') + '</div>' : '';
    var often = '<h4>How often</h4><div class="seg preset-every">' + [['0', 'Once'], ['1', 'Every week'], ['2', 'Every 2 weeks']].map(function (x) { return '<button data-act="presetEvery" data-v="' + x[0] + '" aria-pressed="' + (String(P.every || 0) === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
    var body = '<p class="small muted">Spread across the week: the emptiest day first' + (P.preset === 'ones' ? ', at a time they are free where possible' : '') + '. Whatever does not fit is named after booking.</p>' + list + topic + often;
    return dlg(esc(pr.title), n + ' block' + (n === 1 ? '' : 's'), body, '<button class="btn" data-act="pickBack">‹ Back</button><button class="btn" data-act="closeDlg">Cancel</button><button class="btn primary" data-act="presetBook"' + (n ? '' : ' disabled') + '>Book ' + n + '</button>', true);
  };
  var back12 = U.ACT.pickBack;
  U.ACT.pickBack = function (d) { if (UI.pick && UI.pick.step === 'preset') { UI.pick = { i: null, step: 'what', k: null, grp: 'direct' }; render(); return; } back12(d); };

  /* ---------- Note 4: a people case in the bell: three answers ---------- */
  U.caseCard = function (S, x) {
    var c = E.CASES[x.ev], p = S.people[x.pid]; if (!c || !p) return '';
    var due = x.due <= S.week;
    return '<div class="bl-card dec case' + (due ? ' due' : '') + '" data-case="' + x.ev + '"><h4>' + ico(IC[c.ic] || IC.people, 15) + ' ' + rich(E.caseTitle(S, x)) + '</h4><p>' + rich(E.caseText(S, x)) + '</p>' +
      '<div class="case-ch">' + c.ch.map(function (ch) { return '<button class="btn small" data-act="caseDo" data-id="' + x.id + '" data-c="' + ch.id + '" data-tip="' + esc(ch.tip) + '"><b>' + esc(ch.label) + '</b><small>' + esc(ch.tip) + '</small></button>'; }).join('') + '</div>' +
      '<div class="bl-act"><span class="pill ' + (due ? 'bad' : 'mixed') + '">' + (due ? 'Answer this week' : 'Answer by week ' + x.due) + '</span><button class="btn small" data-act="seePerson" data-id="' + p.id + '">See ' + esc(first(p.name)) + '</button></div></div>';
  };
  U.ACT.caseDo = function (d) { var r = E.decideCase(U.state, d.id, d.c); toast(r.err || r.msg || 'Done.'); save(); render(); };

  /* ---------- Note 14: a training request in the bell ---------- */
  U.trainCard = function (S, x) {
    var p = S.people[x.pid]; if (!p) return '';
    var c = E.COURSE[x.how], due = x.due <= S.week, mg = E.mgrOf(S, p);
    var why = x.team ? (x.pids || []).length + ' people, ' + E.money(x.cost) + ' in all, ' + (c.days === 2 ? 'two days' : 'a day') + ' away from work each.' : E.money(x.cost) + ', ' + (c.days === 2 ? 'two days' : 'a day') + ' away from work next week. ' + (p.grow ? 'They are working on it since your 1:1.' : '');
    var coachTip = x.team ? first(p.name) + ' coaches the team. Free, and slower.' : mg.id === 'ceo' ? 'You coach them yourself: one block of yours this week.' : first(mg.name) + ' coaches them. Free, and slower.';
    var ch = [['approve', 'Approve', 'Money and time away now; a real step up in the skill.'], ['coach', 'Coaching instead', coachTip], ['decline', 'Decline', 'No cost. Turning down the ambitious twice makes them look elsewhere.']];
    return '<div class="bl-card dec case train' + (due ? ' due' : '') + '"><h4>' + ico(IC.review, 15) + ' ' + rich(E.trainTitle(S, x)) + '</h4><p>' + rich(why) + '</p>' +
      '<div class="case-ch">' + ch.map(function (y) { return '<button class="btn small" data-act="trainDo" data-id="' + x.id + '" data-c="' + y[0] + '" data-tip="' + esc(y[2]) + '"><b>' + y[1] + '</b><small>' + esc(y[2]) + '</small></button>'; }).join('') + '</div>' +
      '<div class="bl-act"><span class="pill ' + (due ? 'bad' : 'mixed') + '">' + (due ? 'Answer this week' : 'Answer by week ' + x.due) + '</span><button class="btn small" data-act="seePerson" data-id="' + p.id + '">See ' + esc(first(p.name)) + '</button></div></div>';
  };
  U.ACT.trainDo = function (d) { var r = E.decideTrain(U.state, d.id, d.c); toast(r.err || r.msg || 'Done.'); save(); render(); };
  /* presets: the 1:1s with every direct report can carry "Develop yourself" too */
  var presetTopic14 = U.ACT.presetTopic;
  U.ACT.presetTopic = function (d) { if (d.v === 'grow') { UI.pick.topic = { k: 'grow', v: 'grow', label: 'Develop yourself' }; render(); return; } presetTopic14(d); };

  /* ---------- Note 11: put an event off ---------- */
  U.ACT.evPostpone = function (d) { var r = E.postponeEvent(U.state, d.item); toast(r.err || ('Put off. ' + r.msg)); save(); render(); };

  /* ---------- Note 8: the Clients page: directions, both pipelines, every client, capacity ---------- */
  (function () {
    var at = U.TABS.length; U.TABS.forEach(function (t, i) { if (t.id === 'recruit') at = i + 1; });
    if (!U.TABS.some(function (t) { return t.id === 'clients'; })) U.TABS.splice(at, 0, { id: 'clients', label: 'Clients', icon: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M3 13h18"/>' });
  })();
  function satWord(v) { return v >= 70 ? 'Happy' : v >= 55 ? 'Content' : v >= 45 ? 'Cooling' : v >= 32 ? 'Unhappy' : 'About to leave'; }
  function satCls(v) { return v >= 55 ? 'good' : v >= 45 ? 'warn' : 'bad'; }
  U.satWord = satWord;
  function loadWord(L) { return L > 1.15 ? ['Overloaded', 'bad'] : L > 1.02 ? ['Heavy', 'warn'] : ['Room', 'good']; }
  function lastDir(S, d) { for (var i = S.feed.length - 1; i >= 0; i--) { var f = S.feed[i]; if (f.dir === d) { var at = f.x.indexOf(' went for '); return 'Week ' + f.w + ': ' + (at >= 0 ? 'went for ' + f.x.slice(at + 10) : f.x); } } return ''; }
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
    if (!E.knowOf(S, 'pipeline')) return '<div class="card pipe-card"><h3>' + ico(IC.chart, 15) + ' Sales pipeline <span>not known</span></h3><p class="small muted">Your Head of Sales (Client Care) reports leads and proposals in the management meeting. Your own client time shows them too.</p></div>';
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
    if (!E.knowOf(S, 'wait')) return '<div class="card deliv-card"><h3>' + ico(IC.ops, 15) + ' Delivery pipeline <span>not known</span></h3><p class="small muted">Your Head of Delivery (Planning & Organising) reports the queue and capacity in the management meeting. A walk through Delivery shows it too.</p></div>';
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
        (function () { var ks = S.known && S.known.satPer && S.known.sat ? S.known.satPer[c.id] : null, kq = S.known && S.known.sat ? S.known.sat.q : null; return ks == null ? '<div class="cl-s"><span class="small muted">Not known</span></div>' : '<div class="cl-s">' + meter(ks, satCls(ks)) + '<small class="' + (ks < 45 ? 'bad-t' : '') + '">' + (kq === 'rough' ? '~' : '') + satWord(ks) + ', wk ' + S.known.sat.w + '</small></div>'; })() +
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
    return '<div class="card cap-card"><h3>' + ico(IC.gauge, 15) + ' Capacity <span>workload against a full week</span></h3>' +
      '<p class="small muted">' + (live ? 'Live from your HR system.' : 'Shows the workload you saw the last time you spent time with someone: a 1:1, a walk, a coffee chat.') + '</p><div class="cap-grid">' + teams + '</div></div>';
  }

  U.views.clients = function (S) {
    if (!S.clients) return '<div class="page" data-scroll="clients"><h1>Clients</h1><div class="card"><div class="empty">No client data in this game.</div></div></div>';
    var act = E.activeClients(S), avg = 0; act.forEach(function (c) { avg += c.sat; }); avg = act.length ? avg / act.length : 0;
    var nl = S.clients.filter(function (c) { return c.st === 'lead'; }).length, np = S.clients.filter(function (c) { return c.st === 'proposal'; }).length, H = S.history || [], ww = E.waitWeeks(S);
    var top = '<div class="cl-top">' + kpi('Clients', act.length, baht(E.clientsMonthly(S)) + ' a month') + (function () { var s = U.kv(S, 'sat'); return kpi('Satisfaction', s.val, s.k ? satWord(s.v) + ', ' + s.sub : 'Unknown: your Head of Sales reports it', s.k && s.v < 45 ? 'bad' : ''); })() +
      (E.knowOf(S, 'pipeline') ? kpi('Pipeline', nl + np, nl + (nl === 1 ? ' lead, ' : ' leads, ') + np + (np === 1 ? ' proposal' : ' proposals')) : kpi('Pipeline', '?', 'Unknown: your Head of Sales reports it')) + (function () { var w = U.kv(S, 'wait', function (v) { return v.toFixed(1) + ' wk'; }); return kpi('Work waiting', w.val, w.k ? baht(S.backlogTHB) + ', ' + w.sub : 'Unknown: your Head of Delivery reports it', w.k && w.v > 4 ? 'bad' : w.k && w.v > 3 ? 'warn' : ''); })() + '</div>';
    return '<div class="page cl-page" data-scroll="clients"><h1>Clients</h1><p class="sub-h">Who pays you, what is coming in, and where each team puts its week.</p>' + top +
      '<div class="grid g2 cl-grid">' + dirCard(S) + '<div class="cl-stack">' + pipeCard(S) + delivCard(S) + '</div></div>' +
      '<div class="cl-wide">' + clientsCard(S) + capCard(S) + '</div></div>';
  };
  U.ACT.dirSet = function (d) { var S = U.state; if (S.over) return; var r = E.setDir(S, d.d, d.v); toast(r.err || r.msg); save(); render(); };
  U.v6 = { dirCard: dirCard, pipeCard: pipeCard, delivCard: delivCard, clientsCard: clientsCard, capCard: capCard, kpi: kpi, satWord: satWord, satCls: satCls, loadWord: loadWord, lastDir: lastDir };   /* v0.9 lays these cards out on other pages */

  /* ---------- Note 9: your decisions, on the Results page, with a CSV download ---------- */
  E.clock = function () { return Date.now(); };
  var ar9 = U.afterRender;
  U.afterRender = function () { if (ar9) ar9(); var S = U.state; if (S && S.feed && !S.over) E.jStamp(S, Date.now()); };
  function jWaitTxt(g) { return g == null ? '' : g === 0 ? 'same day' : g < 5 ? g + (g === 1 ? ' day' : ' days') : Math.floor(g / 5) + ' wk' + (g % 5 ? ' ' + g % 5 + (g % 5 === 1 ? ' day' : ' days') : ''); }
  function jTookTxt(s) { return s == null ? '' : s < 60 ? s + ' s' : s < 3600 ? Math.round(s / 60) + ' min' : Math.floor(s / 3600) + ' h ' + Math.round(s % 3600 / 60) + ' min'; }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function jClock(at, full2) { if (!at) return ''; var t = new Date(at); return (full2 ? t.getFullYear() + '-' + two(t.getMonth() + 1) + '-' + two(t.getDate()) + ' ' : '') + two(t.getHours()) + ':' + two(t.getMinutes()) + (full2 ? ':' + two(t.getSeconds()) : ''); }
  function median(a) { if (!a.length) return null; a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor(a.length / 2)]; }
  U.journalCsv = function (S) {
    var q = function (v) { v = v == null ? '' : String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var rows = [['entry', 'game_week', 'game_day', 'kind', 'decision', 'came_up_week', 'came_up_day', 'game_days_waited', 'decided_at', 'seconds_to_decide']];
    (S.journal || []).forEach(function (j) { rows.push([j.n, j.w, D.DAYS[j.d], j.k, j.x, j.cw, j.cw == null ? '' : D.DAYS[j.cd], E.jWait(j), jClock(j.at, true), j.tk]); });
    return '﻿' + rows.map(function (r) { return r.map(q).join(','); }).join('\r\n') + '\r\n';
  };
  function journalCard(S) {
    var J = (S.journal || []).filter(function (j) { return !j.skip10; }), k = UI.jk && E.JKINDS.indexOf(UI.jk) >= 0 ? UI.jk : null, list = J.filter(function (j) { return !k || j.k === k; }).slice().reverse(), lim = UI.jn || 40;
    var chips = '<button class="chip' + (!k ? ' on' : '') + '" data-act="jrKind" data-v="">All ' + J.length + '</button>' + E.JKINDS.map(function (kk) {
      var js = J.filter(function (j) { return j.k === kk; }); if (!js.length) return '';
      var mt = median(js.filter(function (j) { return j.tk != null; }).map(function (j) { return j.tk; })), mg = median(js.map(E.jWait).filter(function (g) { return g != null; }));
      return '<button class="chip' + (k === kk ? ' on' : '') + '" data-act="jrKind" data-v="' + esc(kk) + '" data-tip="' + esc((mt != null ? 'Typical time to decide: ' + jTookTxt(mt) + '. ' : '') + (mg != null ? 'Typical wait in the game: ' + jWaitTxt(mg) + '.' : '')) + '">' + esc(kk) + ' ' + js.length + '</button>';
    }).join('');
    var rows = list.slice(0, lim).map(function (j) {
      var meta = [j.cw != null && kOf(j) ? 'waited ' + jWaitTxt(E.jWait(j)) : '', j.tk != null ? 'took ' + jTookTxt(j.tk) : '', jClock(j.at)].filter(Boolean).join(' · ');
      return '<div class="jr-row"><span class="jr-w">Wk ' + j.w + ' ' + D.DAYS[j.d] + '</span><span class="jr-k">' + esc(j.k) + '</span><span class="jr-x">' + esc(j.x) + '</span><span class="jr-t">' + meta + '</span></div>';
    }).join('');
    function kOf(j) { return j.k !== 'Your week' && j.k !== 'Focus'; }
    return '<div class="card jr-card" id="the-journal" style="margin-top:var(--gapx)"><h3>' + ico(IC.report8, 15) + ' Your decisions <span>' + J.length + ' so far</span></h3>' +
      '<p class="small muted">Every decision you made: when it came up, when you decided (game time and your clock), and how long it was on your screen first. No score.</p>' +
      '<div class="jr-bar"><div class="chips">' + chips + '</div><div class="jr-dl">' + (U.canDownload() ? '<button class="btn small" data-act="jrCsv"' + (J.length ? '' : ' disabled') + '>Download CSV</button>' : '') + '<button class="btn small" data-act="jrView"' + (J.length ? '' : ' disabled') + ' data-tip="If the download does not start, copy it from here">As text</button></div></div>' +
      (rows ? '<div class="jr-list">' + rows + '</div>' : '<div class="empty">No decisions yet.</div>') +
      (list.length > lim ? '<button class="btn small" data-act="jrMore">Show ' + Math.min(80, list.length - lim) + ' more of ' + (list.length - lim) + '</button>' : '') + '</div>';
  }
  U.journalCard = journalCard;
  var res9 = U.views.results;
  U.views.results = function (S) { var out = res9(S), at = out.indexOf('<div class="card log-card"'); var jc = journalCard(S); return at >= 0 ? out.slice(0, at) + jc + out.slice(at) : out.replace(/<\/div>$/, jc + '</div>'); };
  U.ACT.jrKind = function (d) { UI.jk = d.v || null; UI.jn = 40; render(); };
  U.ACT.jrMore = function () { UI.jn = (UI.jn || 40) + 80; render(); };
  /* in the artifact frame, files go through the platform (claude.use('downloads')); a local file downloads directly */
  var framed9 = true; try { framed9 = window.self !== window.top; } catch (e) { framed9 = true; }
  var dl9 = null;
  if (framed9) { try { if (window.claude && typeof window.claude.use === 'function') window.claude.use('downloads').then(function (d) { dl9 = d || null; if (UI.tab === 'results') render(); }, function () { dl9 = null; }); } catch (e) { dl9 = null; } }
  U.canDownload = function () { return !framed9 || !!dl9; };
  U.ACT.jrCsv = function () {
    var S = U.state, name = 'people-ops-decisions-week-' + S.week + '.csv';
    if (framed9) {
      if (!dl9) { UI.dlg = { type: 'jrText' }; render(); return; }
      dl9.save({ filename: name, data: U.journalCsv(S) }).then(function (r) { toast(r && r.status === 'delivered' ? 'Sent ' + name : 'Saved ' + name); }, function (e) {
        var c = e && e.code; if (c === 'declined') return; if (c === 'rate_limited') { toast('A save is already waiting for your answer'); return; }
        UI.dlg = { type: 'jrText' }; render();
      });
      return;
    }
    try {
      var url = URL.createObjectURL(new Blob([U.journalCsv(S)], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000); toast('Downloaded ' + name);
    } catch (e) { UI.dlg = { type: 'jrText' }; render(); }
  };
  U.ACT.jrView = function () { UI.dlg = { type: 'jrText' }; render(); };
  U.ACT.jrCopy = function () {
    var txt = U.journalCsv(U.state).replace(/^\ufeff/, '');
    try { navigator.clipboard.writeText(txt).then(function () { toast('Copied. Paste it into a spreadsheet.'); }, function () { U.ACT.jrSelect(); toast('Select all is done: press Ctrl+C or Cmd+C'); }); }
    catch (e) { U.ACT.jrSelect(); toast('Select all is done: press Ctrl+C or Cmd+C'); }
  };
  U.ACT.jrSelect = function () { var t = document.querySelector('.dlg textarea.jr-csv'); if (t) { t.focus(); t.select(); } };
  U.dialogs.jrText = function (S) { return dlg('Your decisions as CSV', 'Select all and copy it into a spreadsheet', '<textarea class="jr-csv" readonly>' + esc(U.journalCsv(S).replace(/^﻿/, '')) + '</textarea>', '<button class="btn" data-act="jrCopy">Copy</button><button class="btn" data-act="jrSelect">Select all</button><button class="btn primary" data-act="closeDlg">Done</button>'); };
  /* the event you planned ahead (go, bring, send, pass) is a decision too */
  var evMode9 = U.ACT.evMode;
  U.ACT.evMode = function (d) {
    var S = U.state, it = (S.inbox || []).filter(function (x) { return x.id === d.item; })[0], was = it ? (it.mode === 'attend' && it.bundle ? 'bundle' : it.mode) : null;
    evMode9(d);
    if (it && d.mode !== was && D.EVENT[it.ev]) E.jot(S, 'Events', 'Planned for ' + D.EVENT[it.ev].title + ': ' + ({ attend: 'go yourself', bundle: 'bring someone', delegate: 'send someone', skip: 'nobody goes' }[d.mode] || d.mode) + '.', 'i:' + it.id);
  };

  /*V6-UI*/
})();
