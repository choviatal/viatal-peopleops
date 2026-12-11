/* People Ops v0.8 - screens, part 9. Loaded last. */
(function () {
  'use strict';
  var D = window.PO_DATA, E = window.PO, U = window.PO_UI, UI = U.UI, IC = U.IC, h = U.h;
  var esc = h.esc, baht = h.baht, full = h.full, pc = h.pc, ico = h.ico, meter = h.meter, dlg = h.dlg, toast = h.toast, save = h.save, rich = h.rich;
  function render() { U.render(); }
  function first(n) { return String(n).split(' ')[0]; }

  /* ---------- Items 2 and 3: choose 12 weeks, a year, or a timed assessment; the clock ---------- */
  IC.quarter = '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500V12h8.500"/><path d="M12 3.500a8.500 8.500 0 018.500 8.500H12z" fill="currentColor" fill-opacity=".25"/>';
  IC.year = '<rect x="3.500" y="5" width="17" height="15" rx="2"/><path d="M3.500 10h17M8 3v4M16 3v4"/><path d="M7 13.500h2M11 13.500h2M15 13.500h2M7 16.500h2M11 16.500h2M15 16.500h2"/>';
  IC.timer = '<circle cx="12" cy="13.500" r="7"/><path d="M12 13.500V10M10 2.500h4M18.500 6l1.500-1.500"/>';
  function mmss(ms) { var s = Math.ceil(ms / 1000), m = Math.floor(s / 60); s = s % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  U.clockChip = function (S) {
    var A = S.assess; if (!A) return '';
    if (A.end) return '<span class="as-clock done" data-tip="The assessment has ended: what you do now does not count">' + ico(IC.timer, 14) + '<b>Ended</b></span>';
    var left = E.assessLeft(S);
    return '<span class="as-clock' + (left < 120000 ? ' low' : '') + '" data-tip="Assessment time left. It starts once you choose your objective.">' + ico(IC.timer, 14) + '<b>' + mmss(left) + '</b></span>';
  };
  U.dialogs.setup = function (S, d) {
    var pick = d.pick || 'q', min = d.min || 20;
    function card(k, icon, t, sub) { return '<button class="setup-card' + (pick === k ? ' on' : '') + '" data-act="setupPick" data-v="' + k + '" aria-pressed="' + (pick === k) + '">' + ico(IC[icon], 28) + '<b>' + t + '</b><small>' + sub + '</small></button>'; }
    var body = '<div class="setup-grid">' +
      card('q', 'quarter', '12 weeks', 'One quarter. The same company and rules, cut short.') +
      card('y', 'year', '1 year', '52 weeks. Room to grow, open a branch, build a bigger team.') +
      card('a', 'timer', 'Assessment', '12 weeks against a clock. The report covers what you played in the time.') + '</div>' +
      (pick === 'a' ? '<div class="setup-min"><span class="small">Time</span><div class="seg small" role="group" aria-label="Assessment time">' + E.ASSESS_MIN.map(function (m) { return '<button data-act="setupMin" data-v="' + m + '" aria-pressed="' + (min === m) + '">' + m + ' minutes</button>'; }).join('') + '</div><span class="small muted">The clock starts when you choose your objective. You can play on after it ends; that part does not count.</span></div>' : '');
    return dlg('How long do you want to play?', esc(D.COMPANY.en) + ' · 10 people, 4 clients, ' + baht(S.cash) + ' in cash', body, '<span class="top-gap"></span><button class="btn primary" data-act="setupGo">Start</button>', true);
  };
  U.ACT.setupPick = function (d) { UI.dlg.pick = d.v; render(); };
  U.ACT.setupMin = function (d) { UI.dlg.min = +d.v; render(); };
  U.ACT.setupGo = function () {
    var S = U.state, pick = UI.dlg.pick || 'q';
    if (pick === 'a') E.setAssess(S, UI.dlg.min || 20); else { E.setAssess(S, 0); E.setLength(S, pick === 'y' ? 52 : 12); }
    S.lenSet = true; UI.dlg = { type: 'tut', page: 0, first: true }; save(); render();
  };
  var closeDlg81 = U.ACT.closeDlg;
  U.ACT.closeDlg = function () { if (UI.dlg && UI.dlg.type === 'setup' && !U.state.lenSet) return; return closeDlg81.apply(this, arguments); };
  var OBJ_IC8 = { revenue: 'coins', cash: 'money', people: 'userplus', culture: 'cohesion', branch: 'pin', runs: 'trophy' };   /* v0.10: Grow revenue, Grow the team and Culture each have their own glyph */
  U.dialogs.objective = function (S) {
    var body = '<div class="obj-grid">' + E.objList(S).map(function (o) { return '<button class="obj" data-act="objPick" data-id="' + o.id + '">' + ico(IC[OBJ_IC8[o.id]] || IC.trophy, 24) + '<b>' + esc(o.en) + '</b><span class="th">' + esc(o.th) + '</span><small>' + esc(o.desc) + '</small></button>'; }).join('') + '</div>';
    return dlg('Choose your objective', 'One aim, judged at week ' + E.lenOf(S) + (S.assess ? ' or when the clock runs out' : ''), body, '', true);
  };
  var over81 = U.dialogs.over;
  U.dialogs.over = function (S, d) {
    if (!S.over || S.over.why !== 'quarter') return over81(S, d);
    var body = '<div class="note ok">' + ico(IC.trophy, 16) + ' You finished your twelve weeks.</div>' + U.objectiveHtml(S, true);
    return dlg('Twelve weeks complete', D.COMPANY.en, body, '<button class="btn" data-act="closeDlg">Look around</button><button class="btn primary" data-act="newDo">New game</button>', true);
  };
  U.dialogs.timeup = function (S) {
    var A = S.assess, e = A && A.end;
    var body = '<div class="note warn">' + ico(IC.timer, 16) + ' ' + (e ? 'You played to week ' + e.week + ', day ' + (e.day + 1) + '.' : '') + ' The report covers that much.</div><p>You can keep playing to see how things turn out. Nothing from here on counts.</p>';
    return dlg('Time is up', A ? A.min + '-minute assessment' : '', body, '<button class="btn" data-act="closeDlg">Play on</button><button class="btn primary" data-act="timeupReport">See the report</button>', true);
  };
  U.ACT.timeupReport = function () { UI.dlg = null; U.ACT.tab({ tab: 'results' }); };
  /* the clock: counts while the page is open, from the objective on; a page closed and opened again is noted */
  function tick() {
    var S = U.state; if (!S || UI.gate10) { UI.asLast = null; return; }   /* no clock on the login and admin screens */
    var now = Date.now(), dt = UI.asLast ? now - UI.asLast : 0; UI.asLast = now;
    /* real time per week, every mode: what the report says about time played */
    if (S.objective && !S.over && !(S.assess && S.assess.end)) { S.rt8 = S.rt8 || {}; S.rt8[S.week] = (S.rt8[S.week] || 0) + Math.min(dt, 120000); }
    if (!S.assess || S.assess.end || !S.objective || S.over) return;
    if (E.assessTick(S, dt)) { UI.running = false; UI.auto = false; clearTimeout(UI.timer); UI.dlg = { type: 'timeup' }; save(); render(); return; }
    var el = document.querySelector('.as-clock b'); if (el) { el.textContent = mmss(E.assessLeft(S)); if (E.assessLeft(S) < 120000) el.parentNode.classList.add('low'); }
    UI.asSaved = (UI.asSaved || 0) + dt; if (UI.asSaved > 10000) { UI.asSaved = 0; save(); }
  }
  setInterval(tick, 1000);
  var start81 = U.start;
  U.start = function () { start81.apply(this, arguments); var A = U.state && U.state.assess; if (A && U.state.objective && !A.end) { A.opens = (A.opens || 0) + 1; save(); } };

  /* ---------- Item 5: letting someone go: what the law says is owed, and your choice ---------- */
  function svc(days) { var y = Math.floor(days / 365), m = Math.floor((days % 365) / 30.4); return y ? y + (y === 1 ? ' year' : ' years') + (m ? ' ' + m + (m === 1 ? ' month' : ' months') : '') : m ? m + (m === 1 ? ' month' : ' months') : Math.round(days / 7) + ' weeks'; }
  U.dialogs.fire = function (S, d) {
    var p = S.people[d.pid]; if (!p) return '';
    var T = E.letGoTerms(S, p), q = E.posOf(S, p);
    var rows = [['Service', svc(T.days) + (p.contract ? ' (' + p.contract.term + '-month contract)' : '')],
      T.mis ? ['s.119(4)', 'Broke the rules again in week ' + T.mis.at + ' after a written warning in week ' + T.mis.warnAt + ': no severance, no notice'] : ['Severance, s.118', T.sevDays ? T.sevDays + ' days\' pay: ' + full(T.severance) : 'None: under 120 days of service'],
      T.mis ? null : ['Notice, s.17', 'One pay period, paid in place of notice: ' + full(T.notice)],
      ['Owed', '<b>' + full(T.total) + '</b>']].filter(Boolean);
    var body = '<table class="lg-terms">' + rows.map(function (r) { return '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join('') + '</table>' +
      '<p class="small">Their tasks fail until the seat is covered or filled, uncertainty rises, and their friends take it hard.' + (T.total ? ' If you do not pay, the team sees it, and they may complain to the labour office: it can order the payment plus interest.' : '') + '</p>' +
      '<p class="small muted">Game figures from the Labour Protection Act s.17, s.118, s.119. Not legal advice.</p>';
    var foot = '<button class="btn" data-act="closeDlg">Keep ' + esc(first(p.name)) + '</button><span class="top-gap"></span>' +
      (T.total ? '<button class="btn danger" data-act="fireDo" data-pid="' + p.id + '" data-how="nopay">Let go, do not pay</button>' : '') +
      (!T.mis && p.status !== 'notice' ? '<button class="btn danger" data-act="fireDo" data-pid="' + p.id + '" data-how="notice" data-tip="They keep working, and are paid, for 4 more weeks. The team sees a colleague who is leaving.">Let go, works 4 more weeks</button>' : '') +
      '<button class="btn danger primary" data-act="fireDo" data-pid="' + p.id + '" data-how="pay">' + (T.total ? 'Let go and pay ' + baht(T.total) : 'Let go') + '</button>';
    return dlg('Let ' + p.name + ' go?', esc(q ? q.title : ''), body, foot);
  };
  U.ACT.fireDo = function (d) { var r = E.fire(U.state, d.pid, d.how); if (r.err) { toast(r.err); return; } UI.dlg = null; UI.dirSel = null; UI.sel = null; save(); render(); };

  /* ---------- Item 6: company movement lines in the log ---------- */
  IC.mvJoin = '<path d="M14 4h5v16h-5"/><path d="M3 12h11M10 8l4 4-4 4"/>';
  IC.mvLeave = '<path d="M10 4H5v16h5"/><path d="M10 12h11M17 8l4 4-4 4"/>';
  IC.mvLetgo = '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.600-3.600 3.300-5.500 6.500-5.500s5.900 1.900 6.500 5.500"/><path d="M16 11h6"/>';
  IC.mvEnd = '<path d="M13 3H6v18h6"/><path d="M13 3l4 4v4"/><circle cx="17.500" cy="17" r="4"/><path d="M17.500 15v2.200l1.400 1"/>';
  IC.mvMove = '<circle cx="8" cy="7" r="3"/><path d="M2.500 19c.500-3 2.700-4.500 5.500-4.500"/><path d="M13 15h8M18 12l3 3-3 3"/>';
  IC.mvUp = '<path d="M4 20h5v-5h5v-5h5V5"/><path d="M15 5h4v4"/>';
  IC.mvStay = '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.600-3.600 3.300-5.500 6.500-5.500s5.900 1.900 6.500 5.500"/><path d="M15.500 11.500l2 2 4-4"/>';
  U.mvChips = function (S) {
    var n = S.feed.filter(function (f) { return f.t === 'move'; }).length;
    return '<div class="mv-chips" role="group" aria-label="Show"><button class="chip' + (UI.mvOnly ? '' : ' on') + '" data-act="mvOnly" data-v="0" aria-pressed="' + !UI.mvOnly + '">All</button><button class="chip' + (UI.mvOnly ? ' on' : '') + '" data-act="mvOnly" data-v="1" aria-pressed="' + !!UI.mvOnly + '">' + ico(IC.mvMove, 13) + ' Movements' + (n ? ' <i class="n">' + n + '</i>' : '') + '</button></div>';
  };
  U.ACT.mvOnly = function (d) { UI.mvOnly = d.v === '1'; render(); };
  var feedLi86 = U.feedLi;
  U.feedLi = function (f) {
    if (f.t !== 'move' || !f.mv) return feedLi86(f);
    var m = f.mv;
    return '<li class="f-move mv-' + m.k + (UI.logOpen === f.n ? ' open' : '') + '" data-act="logOpen" data-n="' + f.n + '"><span class="f-ic">' + ico(IC[E.MV_IC[m.k]] || IC.people, 15) + '</span><span class="when">W' + f.w + ' ' + D.DAYS[f.d] + '</span>' +
      '<span class="f-x"><span class="mv-tag">' + esc(E.MV_LABEL[m.k]) + '</span><b>' + esc(m.name) + '</b> <small class="mv-seat">' + esc(m.pos) + ' · ' + esc(m.team) + '</small><span class="mv-d">' + esc(m.d) + '</span></span></li>';
  };

  /* ---------- Item 7: tell your Secretary what you want: rule rows like an email filter, one tap books this week ---------- */
  IC.secretary = '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v3h8V3"/><path d="M8 11h8M8 15h5"/><path d="M15.500 17.500l1.500 1.500 3-3"/>';
  U.secBtn = function (S) { var s = E.secretary(S); return s ? '<button class="btn small" data-act="boardOpen" data-tip="Tell ' + esc(first(s.name)) + ' what you want this week">' + ico(IC.secretary, 15) + ' Secretary</button>' : ''; };
  var presets87 = U.presetsHtml;
  U.presetsHtml = function (S) { var h0 = presets87(S); return E.secretary(S) ? h0.replace(/<button class="btn tiny" data-act="boardOpen"[^>]*>Schedule board<\/button>/, '<button class="btn tiny" data-act="boardOpen">' + ico(IC.secretary, 13) + ' Your Secretary</button>') : h0; };
  function opt(v, label, cur) { return '<option value="' + esc(String(v)) + '"' + (String(cur) === String(v) ? ' selected' : '') + '>' + esc(label) + '</option>'; }
  function sel(id, f, opts, cur, aria) { return '<select data-chg="ruleSet" data-id="' + id + '" data-f="' + f + '" aria-label="' + esc(aria) + '">' + opts.map(function (o) { return opt(o[0], o[1], cur); }).join('') + '</select>'; }
  function teams(S, all) { return (all ? [['all', 'every team']] : []).concat(E.unitOrder(S).filter(function (d) { return S.depts[d]; }).map(function (d) { return [d, E.unit(S, d).en]; })); }
  function ruleRow(S, r) {
    var K = E.RULE_KINDS[r.k], parts = [], id = r.id;
    parts.push('<span class="rw">Book</span>' + sel(id, 'k', Object.keys(E.RULE_KINDS).map(function (k) { return [k, E.RULE_KINDS[k].en]; }), r.k, 'What'));
    K.fields.forEach(function (f) {
      if (f === 'who') parts.push('<span class="rw">with</span>' + sel(id, 'who', [['reports', 'my direct reports']].concat(E.MEET_TEAMS.filter(function (d) { return S.depts[d]; }).map(function (d) { return ['team:' + d, 'everyone in ' + E.unit(S, d).en]; })).concat(E.directReports(S).filter(E.working).map(function (p) { return ['p:' + p.id, first(p.name) + ', ' + E.titleOf(S, p)]; })), r.who, 'With whom'));
      if (f === 'topic') parts.push('<span class="rw">focus</span>' + sel(id, 'topic', [['usual', 'as usual']].concat(D.TOPICS.map(function (t) { return [t.id, t.en]; })).concat([['grow', 'Develop yourself']]), r.topic, 'Focus'));
      if (f === 'team') parts.push('<span class="rw">' + (r.k === 'walk' ? 'in' : 'with') + '</span>' + sel(id, 'team', teams(S, r.k === 'walk'), r.team, 'Team'));
      if (f === 'groups') parts.push('<span class="rw">in</span>' + sel(id, 'groups', [[1, '1 group'], [2, '2 groups'], [3, '3 groups']], r.groups, 'Groups'));
      if (f === 'mode') parts.push(sel(id, 'mode', Object.keys(E.RULE_MODE).map(function (k) { return [k, E.RULE_MODE[k]]; }), r.mode, 'The head'));
      if (f === 'n') parts.push(sel(id, 'n', [1, 2, 3, 4, 5].map(function (n) { return [n, n + (n === 1 ? ' block' : ' blocks')]; }), r.n, 'How many'));
      if (f === 'skill') parts.push('<span class="rw">in</span>' + sel(id, 'skill', D.SKILLS.filter(function (s) { return s.cat === 'core' || s.cat === 'lead'; }).map(function (s) { return [s.id, s.en]; }), r.skill, 'Skill'));
      if (f === 'day') parts.push('<span class="rw">on</span>' + sel(id, 'day', [['any', 'any day']].concat(D.DAYS.map(function (d, i) { return [String(i), d]; })), r.day == null ? 'any' : r.day, 'Day'));
      if (f === 'often') parts.push(sel(id, 'often', Object.keys(E.RULE_OFTEN).map(function (k) { return [k, E.RULE_OFTEN[k]]; }), r.often, 'How often'));
    });
    var items = E.ruleItems(S, r), heads = {}; items.forEach(function (x) { if (x.heads) heads[x.heads] = 1; });
    var hn = Object.keys(heads).map(function (id) { return first(S.people[id].name); });
    var prev = items.length ? items.length + (items.length === 1 ? ' block' : ' blocks') + (r.k === 'skip' ? ': ' + items.map(function (x) { return x.b.pids ? x.b.pids.length : 1; }).join(' + ') + ' people' : '') + (hn.length ? ', a heads-up to ' + hn.join(' and ') + ' first' : '') : 'Nobody to book';
    return '<div class="rule-row"><div class="rule-f">' + parts.join('') + '</div><div class="rule-meta"><small class="muted">' + esc(prev) + '</small><button class="icon-btn sm" data-act="ruleDel" data-id="' + id + '" data-tip="Remove this rule" aria-label="Remove this rule">' + ico(IC.trash, 14) + '</button></div></div>';
  }
  U.dialogs.board = function (S) {
    var sec = E.secretary(S); if (!sec) return dlg('Your Secretary', '', '<p>You need a Secretary for this.</p>', '<button class="btn" data-act="closeDlg">Close</button>');
    var R = E.rulesOf(S), L = Math.max(1, E.sk(sec, 'pln')), due = 0;
    R.forEach(function (r) { if (r.often !== 'w2' || (S.week - r.from) % 2 === 0) due += E.ruleItems(S, r).length; });
    var body = '<p class="small muted">' + esc(first(sec.name)) + ' books the weekly rules every Monday' + (L < 3 ? ' (Planning level ' + L + ': now and then one is missed)' : '') + '. Rules for this week only drop off at the end of the week.</p>' +
      '<div class="rules">' + R.map(function (r) { return ruleRow(S, r); }).join('') + '</div>' +
      '<button class="btn small" data-act="ruleAdd">+ Add a rule</button>';
    return dlg('Tell ' + first(sec.name) + ' what you want', 'Secretary · week ' + S.week, body, '<button class="btn" data-act="closeDlg">Close</button><span class="top-gap"></span><button class="btn primary" data-act="ruleBook"' + (S.over ? ' disabled' : '') + '>' + ico(IC.secretary, 15) + ' Book this week' + (due ? ' (' + due + ')' : '') + '</button>', true);
  };
  U.CHG.ruleSet = function (v, d) { var p = {}; p[d.f] = d.f === 'n' || d.f === 'groups' ? +v : v; var r = E.setRule(U.state, d.id, p); if (r.err) toast(r.err); save(); render(); };
  U.ACT.ruleAdd = function () { var r = E.addRule(U.state); if (r.err) toast(r.err); save(); render(); };
  U.ACT.ruleDel = function (d) { E.delRule(U.state, d.id); save(); render(); };
  U.ACT.ruleBook = function () {
    var r = E.secBook(U.state, 'now'); if (r.err) { toast(r.err); return; }
    UI.dlg = null; toast('Booked ' + r.put.length + ' block' + (r.put.length === 1 ? '' : 's') + (r.missed.length ? '. No room for: ' + r.missed.slice(0, 2).join(', ') + (r.missed.length > 2 ? ' and ' + (r.missed.length - 2) + ' more' : '') : '.'));
    if (UI.tab !== 'calendar') U.ACT.tab({ tab: 'calendar' }); else { save(); render(); }
  };

  /* ---------- Item 8: the decision report, read from the raw data (facts only) ---------- */
  U.WHO8 = { you: { en: 'You', c: '#2563B0' }, up: { en: 'Passed up to you', c: '#C47F0A' }, head: { en: 'Your heads', c: '#2E8B57' } };
  U.LVL8 = { none: ['Not enough to read', 'unk'], early: ['Early read', 'mixed'], full: ['Full read', 'good'] };
  function secs(s) { return s == null ? '-' : s < 60 ? Math.round(s) + ' s' : Math.floor(s / 60) + ' min ' + Math.round(s % 60) + ' s'; }
  function mins(ms) { var m = Math.round((ms || 0) / 60000); return m < 1 ? 'under a minute' : m + ' min'; }
  U.secs8 = secs; U.mins8 = mins;
  U.levelNote8 = function (R) {
    var w = R.weeks + ' week' + (R.weeks === 1 ? '' : 's') + ' played';
    if (R.level === 'none') return 'Not enough to read: ' + w + '. The report reads from week ' + E.REPORT_MIN.weeks + '; until then it shows the counts only.';
    if (R.level === 'early') return 'Early read: ' + w + '. Patterns can still change; a full read needs ' + E.REPORT_MIN.full + ' weeks.';
    return 'Full read: ' + w + '.';
  };
  U.coverLine8 = function (R) { return R.mode + ' · ' + R.weeks + ' week' + (R.weeks === 1 ? '' : 's') + ' played' + (R.cut && R.cut.why === 'clock' ? ', the clock ran out in week ' + R.cut.week + ' on ' + D.DAYS[R.cut.day] : R.lastW > R.weeks ? ', now in week ' + R.lastW : '') + ' · ' + mins(R.realMs) + ' of real time'; };
  function bigTiles(R) {
    return '<div class="rp-big">' + R.big.map(function (b) {
      var v = b.v == null ? '-' : b.unit === 's' ? secs(b.v) : b.unit === 'days' ? (Math.round(b.v * 10) / 10) + '<small> days</small>' : b.v;
      return '<div class="rp-tile' + (b.k === 'heads' ? ' heads' : b.k === 'you' ? ' you' : '') + '"><b>' + v + '</b><span>' + esc(b.label) + '</span>' + (b.sub ? '<small>' + esc(b.sub) + '</small>' : '') + '</div>';
    }).join('') + '</div>';
  }
  /* the map: weeks across, kinds down; one dot per decision, sized by its time on screen; filled = you, ringed = passed up, hollow = a head */
  function dotR(s) { return 2.6 + Math.sqrt(Math.min(s == null ? 0 : s, 300)) / 3.2; }
  /* charts are drawn at the size they show, so the text stays at its size: the width comes from the window */
  function vw8() { var w = (typeof window !== 'undefined' && window.innerWidth) || 1000; return w < 760 ? w - 52 : Math.min(1500, w - 150 - (w < 900 ? 0 : 0)); }
  U.vw8 = vw8;
  var KSHORT = { 'Teams & clients': 'Teams', 'Your week': 'Week' };
  U.mapSvg8 = function (R, width) {
    var M = R.map, kinds = M.kinds, W = Math.max(1, M.weeks), tw = width || vw8(), narrow = tw < 520, lx = narrow ? 58 : 112, cw = Math.max(4, Math.min(80, (tw - lx - 6) / W)), rh = 34, top = 18;
    var w = Math.round(lx + W * cw + 6), h = top + kinds.length * rh + 4, s = '<svg class="rp-map" width="' + w + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Decision map: weeks across, kinds of decision down">';
    for (var i = 0; i < W; i++) { var x = lx + i * cw; if (i % 2 === 0) s += '<rect x="' + x.toFixed(1) + '" y="' + top + '" width="' + cw.toFixed(1) + '" height="' + (kinds.length * rh) + '" fill="#F1F4F3"/>'; if (cw >= 26 || (i % Math.ceil(26 / cw)) === 0) s += '<text x="' + (x + cw / 2).toFixed(1) + '" y="12" text-anchor="middle" class="rp-ax">' + (cw >= 26 ? 'W' : '') + (i + 1) + '</text>'; }
    kinds.forEach(function (k, r) {
      var y = top + r * rh; s += '<text x="' + (lx - 8) + '" y="' + (y + rh / 2 + 4) + '" text-anchor="end" class="rp-ax">' + esc(narrow ? KSHORT[k] || k : k) + '</text><line x1="' + lx + '" x2="' + (w - 6) + '" y1="' + (y + rh) + '" y2="' + (y + rh) + '" stroke="#D4DCDB" stroke-width="1"/>';
      for (var wk = 1; wk <= W; wk++) {
        var cell = M.dots.filter(function (d) { return d.k === k && d.w === wk; }); if (!cell.length) continue;
        var per = Math.max(1, Math.floor((cw - 4) / 9)), rows = Math.max(1, Math.floor((rh - 4) / 9)), cap = per * rows, cx0 = lx + (wk - 1) * cw + cw / 2, cy0 = y + rh / 2;
        cell.slice(0, cap).forEach(function (d, j) {
          var col = j % per, row = Math.floor(j / per), nr = Math.min(rows, Math.ceil(Math.min(cell.length, cap) / per)), nc = Math.min(per, Math.min(cell.length, cap));
          var cx = cx0 + (col - (nc - 1) / 2) * 9, cy = cy0 + (row - (nr - 1) / 2) * 9, rr = Math.min(dotR(d.s), cell.length > 1 ? 4.6 : 9), c = U.WHO8[d.who].c;
          var tip = esc('Week ' + d.w + ', ' + U.WHO8[d.who].en + (d.s != null ? ', ' + secs(d.s) + ' on screen' : '') + ': ' + d.x);
          s += d.who === 'head' ? '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + rr.toFixed(1) + '" fill="#fff" stroke="' + c + '" stroke-width="2"><title>' + tip + '</title></circle>'
            : '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + rr.toFixed(1) + '" fill="' + c + '" stroke="' + (d.who === 'up' ? '#172629' : '#fff') + '" stroke-width="' + (d.who === 'up' ? 1.6 : 1) + '"><title>' + tip + '</title></circle>';
        });
        if (cell.length > cap) s += '<text x="' + (cx0 + cw / 2 - 2) + '" y="' + (y + rh - 3) + '" text-anchor="end" class="rp-more">+' + (cell.length - cap) + '</text>';
      }
    });
    return s + '</svg>';
  };
  function legend(items) { return '<div class="rp-leg">' + items.map(function (x) { return '<span><i style="' + x[2] + '"></i>' + esc(x[0]) + (x[1] != null ? ' <b>' + x[1] + '</b>' : '') + '</span>'; }).join('') + '</div>'; }
  function whoLegend(R) { var c = R.counts; return legend([['You', c.you - c.up, 'background:' + U.WHO8.you.c], ['Passed up to you', c.up, 'background:' + U.WHO8.up.c + ';box-shadow:0 0 0 1.5px #172629'], ['Your heads', c.heads, 'background:#fff;box-shadow:inset 0 0 0 2px ' + U.WHO8.head.c]]); }
  /* stacked columns per week: who decided, or where the blocks went */
  function stackSvg(rows, keys, colorOf, nameOf, max, width) {
    var tw = width || (vw8() < 520 ? vw8() : (vw8() - 40) / 2), n = Math.max(1, rows.length), lx = 26, slot = (tw - lx - 4) / n, gap = Math.max(1, Math.min(8, slot * .28)), bw = Math.max(2, slot - gap), hgt = 120, w = tw, top = 6, sMax = max || Math.max(1, Math.max.apply(null, rows.map(function (r) { return keys.reduce(function (a, k) { return a + (r.v[k] || 0); }, 0); })));
    var s = '<svg class="rp-stack" width="' + Math.round(w) + '" viewBox="0 0 ' + w + ' ' + (hgt + 22) + '" role="img">';
    [0, .5, 1].forEach(function (f) { var y = top + hgt - f * hgt; s += '<line x1="' + lx + '" x2="' + (w - 2) + '" y1="' + y + '" y2="' + y + '" stroke="#E5EBEA"/><text x="' + (lx - 4) + '" y="' + (y + 3) + '" text-anchor="end" class="rp-ax">' + Math.round(f * sMax) + '</text>'; });
    rows.forEach(function (r, i) {
      var x = lx + i * (bw + gap) + gap / 2, y = top + hgt, tip = [];
      keys.forEach(function (k) { var v = r.v[k] || 0; if (!v) return; var hh = v / sMax * hgt; y -= hh; s += '<rect x="' + x.toFixed(1) + '" y="' + (y + 1).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0, hh - 2).toFixed(1) + '" rx="' + Math.min(2, bw / 3).toFixed(1) + '" fill="' + colorOf(k) + '"/>'; tip.push(nameOf(k) + ' ' + v); });
      s += '<rect x="' + x.toFixed(1) + '" y="' + top + '" width="' + bw.toFixed(1) + '" height="' + hgt + '" fill="transparent"><title>' + esc('Week ' + r.w + ': ' + (tip.join(', ') || 'none')) + '</title></rect>';
      if (slot >= 22 || i % Math.ceil(22 / slot) === 0) s += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (top + hgt + 14) + '" text-anchor="middle" class="rp-ax">' + r.w + '</text>';
    });
    return s + '</svg>';
  }
  U.whoSvg8 = function (R) { return stackSvg(R.who.weeks.map(function (x) { return { w: x.w, v: { you: x.you, up: x.up, head: x.head } }; }), ['you', 'up', 'head'], function (k) { return U.WHO8[k].c; }, function (k) { return U.WHO8[k].en; }); };
  U.timeSvg8 = function (R) { var keys = R.time.types; return stackSvg(R.time.weeks.map(function (a) { return { w: a.w, v: a.by }; }), keys, function (k) { return (D.BLOCK_TYPES[k] || {}).color || '#879899'; }, function (k) { return (D.BLOCK_TYPES[k] || {}).en || k; }, 20); };
  function paceHtml(R) {
    var mx = Math.max.apply(null, R.pace.rows.map(function (x) { return x.med; }).concat([1]));
    return '<div class="rp-pace">' + R.pace.rows.slice().sort(function (a, b) { return b.med - a.med; }).map(function (x) { return '<div class="rp-pr"><span>' + esc(x.k) + '</span><i style="width:' + Math.max(2, x.med / mx * 100) + '%"></i><b>' + secs(x.med) + '</b><small>' + x.n + '</small></div>'; }).join('') + '</div>';
  }
  function need(what) { return '<div class="rp-need">' + ico(IC.info, 14) + ' ' + esc(what) + '</div>'; }
  U.reportCard8 = function (S) {
    var R = E.report8(S), L = U.LVL8[R.level], c = R.counts, M8 = E.REPORT_MIN;
    var head = '<h3>' + ico(IC.report8 || IC.chart, 15) + ' Your decisions, in numbers <span class="pill ' + L[1] + '">' + L[0] + '</span>' + '<button class="btn small" data-act="rpPdf" data-tip="A presentation-style PDF of this report">' + ico(IC.pdf8 || IC.doc, 14) + ' Export PDF</button></h3>';
    var body = '<p class="small muted rp-cover">' + esc(U.coverLine8(R)) + '</p><div class="rp-note ' + R.level + '">' + esc(U.levelNote8(R)) + '</div>' + bigTiles(R);
    if (R.level !== 'none') {
      body += '<h4>Decision map</h4><p class="small muted">One dot per decision. A bigger dot was on screen longer before you decided.</p>' + whoLegend(R) +
        (R.map.ok ? '<div class="rp-map-wrap">' + U.mapSvg8(R) + '</div>' : need('Too few decisions to map (needs ' + M8.map + ').'));
      body += '<div class="grid g2 rp-two"><div><h4>Who decided, week by week</h4>' + (R.who.ok ? U.whoSvg8(R) : need('Needs ' + M8.who + ' decisions over 3 weeks.')) + '</div>' +
        '<div><h4>Where your week went</h4>' + (R.time.ok ? U.timeSvg8(R) + legend(R.time.types.map(function (t) { return [(D.BLOCK_TYPES[t] || {}).en || t, Math.round(R.time.total[t] / Math.max(1, R.time.blocks) * 100) + '%', 'background:' + ((D.BLOCK_TYPES[t] || {}).color || '#879899')]; })) : need('Needs ' + M8.time + ' weeks planned.')) + '</div></div>';
      body += '<h4>Time to decide, by kind</h4>' + (R.pace.ok ? '<p class="small muted">Median seconds a decision was on screen before you made it. The small number is how many.</p>' + paceHtml(R) : need('Needs ' + M8.pace + ' timed decisions, ' + M8.paceKind + ' of one kind.'));
      body += '<h4>What happened</h4>' + (R.highlights.length ? '<ul class="rp-hl">' + R.highlights.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : need('Nothing to report yet.'));
      var pc = R.people.count, mvs = ['join', 'leave', 'letgo', 'contract', 'promote', 'move', 'stay'].filter(function (k) { return pc[k]; });
      body += '<h4>People</h4><div class="rp-people">' + (mvs.length ? mvs.map(function (k) { return '<span class="rp-chip">' + ico(IC[E.MV_IC[k]], 14) + E.MV_LABEL[k] + ' <b>' + pc[k] + '</b></span>'; }).join('') : '<span class="small muted">Nobody joined, left or moved.</span>') + '</div>';
    }
    return '<div class="card rp-card" id="the-report">' + head + body + '</div>';
  };
  var results88 = U.views.results;
  U.views.results = function (S) { var out = results88(S); return out.replace('<h1>Results</h1>', '<h1>Results</h1>' + U.reportCard8(S)); };

  /* ---------- Item 8: the report as a presentation-style PDF (jsPDF from cdnjs, drawn as vector shapes) ---------- */
  IC.pdf8 = '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/><path d="M9 13h1.500a1.300 1.300 0 010 2.600H9V13zm0 2.600V18M13.500 13v5M13.500 13h1.200a1.500 1.500 0 011.500 1.500v2A1.500 1.500 0 0114.700 18h-1.200"/>';
  IC.report8 = '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/><circle cx="19" cy="7" r="2"/>';
  U.JSPDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/4.2.1/jspdf.umd.min.js';
  function loadPdf() {
    return new Promise(function (ok, no) {
      if (window.jspdf && window.jspdf.jsPDF) { ok(window.jspdf.jsPDF); return; }
      var s = document.createElement('script'); s.src = U.JSPDF_URL; s.async = true;
      s.onload = function () { if (window.jspdf && window.jspdf.jsPDF) ok(window.jspdf.jsPDF); else no(new Error('PDF library did not load')); };
      s.onerror = function () { no(new Error('PDF library could not be reached')); };
      document.head.appendChild(s);
    });
  }
  function hexRgb(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function latin(s) { return String(s == null ? '' : s).replace(/฿/g, 'THB ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/·/g, '-').replace(/[^\x00-\xff]/g, ''); }
  U.latin8 = latin;
  U.reportPdf8 = function (S, jsPDF) {
    var R = E.report8(S), doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), PW = 297, PH = 210, mx = 16, page = 1;
    var INK = '#172629', INK2 = '#496366', INK3 = '#879899', RULE = '#D4DCDB', PAPER = '#F1F4F3', GOLD = '#D1BB71';
    function fill(c) { var a = hexRgb(c); doc.setFillColor(a[0], a[1], a[2]); }
    function stroke(c) { var a = hexRgb(c); doc.setDrawColor(a[0], a[1], a[2]); }
    function ink(c) { var a = hexRgb(c); doc.setTextColor(a[0], a[1], a[2]); }
    function txt(s, x, y, o) { o = o || {}; doc.setFont('helvetica', o.b ? 'bold' : 'normal'); doc.setFontSize(o.size || 10); ink(o.c || INK); doc.text(latin(s), x, y, { align: o.align || 'left', maxWidth: o.w || undefined, baseline: o.base || 'alphabetic' }); }
    function wrap(s, w, size) { doc.setFontSize(size || 10); return doc.splitTextToSize(latin(s), w); }
    function foot() {
      stroke(RULE); doc.setLineWidth(.2); doc.line(mx, PH - 12, PW - mx, PH - 12);
      txt('People Ops decision report - ' + D.COMPANY.en + ' - ' + R.mode, mx, PH - 7, { size: 7.5, c: INK3 });
      txt('Facts from the game records: counts, times and what happened. Not a rating of the player.', PW - mx - 12, PH - 7, { size: 7.5, c: INK3, align: 'right' });
      txt(String(page), PW - mx, PH - 7, { size: 7.5, c: INK2, align: 'right' });
    }
    function next(title, sub) { foot(); doc.addPage(); page++; head(title, sub); }
    function head(title, sub) { fill(GOLD); doc.rect(mx, 14, 3, 11, 'F'); txt(title, mx + 7, 21.5, { b: 1, size: 20 }); if (sub) txt(sub, mx + 7, 28, { size: 9.5, c: INK2 }); }
    function box(x, y, w, h, c, r) { fill(c); doc.roundedRect(x, y, w, h, r || 2.5, r || 2.5, 'F'); }
    /* 1. cover: who, what, how much counted, and the big numbers */
    fill(INK); doc.rect(0, 0, PW, 62, 'F');
    txt('PEOPLE OPS', mx, 18, { size: 9, c: GOLD, b: 1 });
    txt('Decision report', mx, 34, { size: 30, b: 1, c: '#FFFFFF' });
    txt(D.COMPANY.en + '  -  ' + R.mode + '  -  ' + R.weeks + ' week' + (R.weeks === 1 ? '' : 's') + ' played  -  ' + U.mins8(R.realMs) + ' of real time', mx, 45, { size: 11, c: '#DCE4E2' });
    var now = new Date(), dstr = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
    txt('Made ' + dstr + (R.cut && R.cut.why === 'clock' ? '  -  the clock ran out in week ' + R.cut.week + ' on ' + D.DAYS[R.cut.day] + '; the report stops there' : '') + (R.opens ? '  -  page reopened ' + R.opens + ' time' + (R.opens === 1 ? '' : 's') + ' during the assessment' : ''), mx, 53, { size: 9, c: '#AFC0BD' });
    var L = U.LVL8[R.level], lc = { none: '#879899', early: '#C47F0A', full: '#2E8B57' }[R.level];
    box(mx, 72, PW - 2 * mx, 15, PAPER); fill(lc); doc.roundedRect(mx + 4, 76.5, 34, 6, 3, 3, 'F'); txt(L[0].toUpperCase(), mx + 21, 80.6, { size: 7.5, b: 1, c: '#FFFFFF', align: 'center' });
    txt(U.levelNote8(R), mx + 43, 81, { size: 10, c: INK2, w: PW - 2 * mx - 48 });
    var tw = (PW - 2 * mx - 3 * 6) / 4;
    R.big.forEach(function (b, i) {
      var x = mx + i * (tw + 6), y = 96, v = b.v == null ? '-' : b.unit === 's' ? U.secs8(b.v) : b.unit === 'days' ? String(Math.round(b.v * 10) / 10) : String(b.v);
      box(x, y, tw, 48, '#FFFFFF'); stroke(RULE); doc.setLineWidth(.3); doc.roundedRect(x, y, tw, 48, 2.5, 2.5, 'S');
      fill(b.k === 'you' ? U.WHO8.you.c : b.k === 'heads' ? U.WHO8.head.c : b.k === 'median' ? INK2 : GOLD); doc.rect(x, y, tw, 1.6, 'F');
      txt(v + (b.unit === 'days' && b.v != null ? ' days' : ''), x + 6, y + 22, { size: 26, b: 1 });
      txt(b.label, x + 6, y + 32, { size: 10, c: INK2 }); if (b.sub) txt(b.sub, x + 6, y + 39, { size: 8.5, c: INK3 });
    });
    var hl = R.level === 'none' ? [] : R.highlights.slice(0, 3), hy = 156;
    if (hl.length) { txt('In short', mx, hy, { b: 1, size: 11 }); hl.forEach(function (x, i) { var ls = wrap('-  ' + x, PW - 2 * mx, 9.5); txt(ls[0], mx, hy + 7 + i * 7, { size: 9.5, c: INK2 }); }); }
    else txt(R.level === 'none' ? 'The map, charts and highlights start once ' + E.REPORT_MIN.weeks + ' weeks are played. The last page lists every decision so far.' : '', mx, hy + 4, { size: 10, c: INK2 });
    if (R.level !== 'none') {
      /* 2. the decision map */
      next('Decision map', 'Weeks across, kinds of decision down. One dot per decision; a bigger dot was on screen longer before the decision.');
      var M = R.map, kinds = M.kinds, W = Math.max(1, M.weeks), lx = mx + 34, top = 44, gw = PW - mx - lx, cw = gw / W, rh = Math.min(16, 120 / Math.max(1, kinds.length));
      [['You', U.WHO8.you.c, 'f', R.counts.you - R.counts.up], ['Passed up to you', U.WHO8.up.c, 'r', R.counts.up], ['Your heads', U.WHO8.head.c, 'h', R.counts.heads]].forEach(function (lg, i) {
        var x = mx + 7 + i * 52, y = 36; fill(lg[2] === 'h' ? '#FFFFFF' : lg[1]); stroke(lg[2] === 'r' ? INK : lg[1]); doc.setLineWidth(lg[2] === 'h' ? .7 : lg[2] === 'r' ? .5 : .1); doc.circle(x, y - 1.2, 1.8, lg[2] === 'h' ? 'S' : 'FD'); txt(lg[0] + '  ' + lg[3], x + 4, y, { size: 9, c: INK2 });
      });
      if (!M.ok) txt('Too few decisions to map (needs ' + E.REPORT_MIN.map + ').', mx, 60, { c: INK3 });
      else {
        for (var i = 0; i < W; i++) { if (i % 2 === 0) { fill(PAPER); doc.rect(lx + i * cw, top, cw, kinds.length * rh, 'F'); } if (cw >= 7 || i % Math.ceil(7 / cw) === 0) txt((cw >= 12 ? 'W' : '') + (i + 1), lx + i * cw + cw / 2, top - 2, { size: 7, c: INK2, align: 'center' }); }
        kinds.forEach(function (k, r) {
          var y = top + r * rh; txt(k, lx - 3, y + rh / 2 + 1.2, { size: 8.5, c: INK2, align: 'right' }); stroke(RULE); doc.setLineWidth(.2); doc.line(lx, y + rh, PW - mx, y + rh);
          for (var wk = 1; wk <= W; wk++) {
            var cell = M.dots.filter(function (d) { return d.k === k && d.w === wk; }); if (!cell.length) continue;
            var sp = 3.2, per = Math.max(1, Math.floor((cw - 1) / sp)), rows = Math.max(1, Math.floor((rh - 1) / sp)), cap = per * rows, shown = cell.slice(0, cap), nc = Math.min(per, shown.length), nr = Math.ceil(shown.length / per);
            shown.forEach(function (d, j) {
              var cx = lx + (wk - 1) * cw + cw / 2 + (j % per - (nc - 1) / 2) * sp, cy = y + rh / 2 + (Math.floor(j / per) - (nr - 1) / 2) * sp, rr = Math.min(shown.length > 1 ? 1.45 : 4, .9 + Math.sqrt(Math.min(d.s == null ? 0 : d.s, 300)) / 7);
              var c = U.WHO8[d.who].c; if (d.who === 'head') { fill('#FFFFFF'); stroke(c); doc.setLineWidth(.5); doc.circle(cx, cy, rr, 'FD'); } else { fill(c); stroke(d.who === 'up' ? INK : '#FFFFFF'); doc.setLineWidth(d.who === 'up' ? .45 : .15); doc.circle(cx, cy, rr, 'FD'); }
            });
            if (cell.length > cap) txt('+' + (cell.length - cap), lx + wk * cw - .5, y + rh - 1, { size: 6, c: INK2, align: 'right' });
          }
        });
        txt('Dot size: time the decision was on screen, 0 to 5 minutes and over. Hollow dots are decided by a head; their time is not measured.', mx, top + kinds.length * rh + 9, { size: 8.5, c: INK3 });
      }
      /* 3. two charts and the pace bars */
      next('Who decided, and where the week went', 'Week by week. Left: decisions by who made them. Right: your 20 blocks by kind of work.');
      function stack(x, y, w, h, rows, keys, colorOf, max) {
        var n = Math.max(1, rows.length), slot = w / n, gap = Math.min(2.5, slot * .28), bw = slot - gap, mxv = max || Math.max(1, Math.max.apply(null, rows.map(function (r) { return keys.reduce(function (a, k) { return a + (r.v[k] || 0); }, 0); })));
        [0, .5, 1].forEach(function (f) { stroke('#E5EBEA'); doc.setLineWidth(.2); doc.line(x, y + h - f * h, x + w, y + h - f * h); txt(String(Math.round(f * mxv)), x - 2, y + h - f * h + 1, { size: 7, c: INK3, align: 'right' }); });
        rows.forEach(function (r, i) {
          var bx = x + i * slot + gap / 2, by = y + h;
          keys.forEach(function (k) { var v = r.v[k] || 0; if (!v) return; var hh = v / mxv * h; by -= hh; fill(colorOf(k)); doc.rect(bx, by + .35, bw, Math.max(0, hh - .7), 'F'); });
          if (slot >= 6 || i % Math.ceil(6 / slot) === 0) txt(String(r.w), bx + bw / 2, y + h + 4.5, { size: 7, c: INK2, align: 'center' });
        });
      }
      function legendRow(x, y, items) { var cx = x; items.forEach(function (it) { fill(it[1]); doc.circle(cx + 1.5, y - 1.1, 1.5, 'F'); txt(it[0], cx + 4.5, y, { size: 8.5, c: INK2 }); cx += 7 + doc.getTextWidth(latin(it[0])) + 2; }); }
      var half = (PW - 2 * mx - 14) / 2;
      txt('Who decided', mx, 40, { b: 1, size: 11 });
      if (R.who.ok) { stack(mx + 8, 46, half - 8, 62, R.who.weeks.map(function (x) { return { w: x.w, v: { you: x.you, up: x.up, head: x.head } }; }), ['you', 'up', 'head'], function (k) { return U.WHO8[k].c; }); legendRow(mx + 8, 121, [['You ' + (R.counts.you - R.counts.up), U.WHO8.you.c], ['Passed up ' + R.counts.up, U.WHO8.up.c], ['Heads ' + R.counts.heads, U.WHO8.head.c]]); }
      else txt('Needs ' + E.REPORT_MIN.who + ' decisions over 3 weeks.', mx, 52, { c: INK3 });
      var x2 = mx + half + 14; txt('Where your week went', x2, 40, { b: 1, size: 11 });
      if (R.time.ok) { stack(x2 + 8, 46, half - 8, 62, R.time.weeks.map(function (a) { return { w: a.w, v: a.by }; }), R.time.types, function (k) { return (D.BLOCK_TYPES[k] || {}).color || '#879899'; }, 20); legendRow(x2 + 8, 121, R.time.types.slice(0, 5).map(function (t) { return [((D.BLOCK_TYPES[t] || {}).en || t) + ' ' + Math.round(R.time.total[t] / Math.max(1, R.time.blocks) * 100) + '%', (D.BLOCK_TYPES[t] || {}).color || '#879899']; })); if (R.time.types.length > 5) legendRow(x2 + 8, 127, R.time.types.slice(5).map(function (t) { return [((D.BLOCK_TYPES[t] || {}).en || t) + ' ' + Math.round(R.time.total[t] / Math.max(1, R.time.blocks) * 100) + '%', (D.BLOCK_TYPES[t] || {}).color || '#879899']; })); }
      else txt('Needs ' + E.REPORT_MIN.time + ' weeks planned.', x2, 52, { c: INK3 });
      txt('Time to decide, by kind', mx, 142, { b: 1, size: 11 }); txt('Median seconds on screen before the decision (count in brackets).', mx + 52, 142, { size: 8.5, c: INK3 });
      if (R.pace.ok) {
        var mxp = Math.max.apply(null, R.pace.rows.map(function (x) { return x.med; }).concat([1])), rowsP = R.pace.rows.slice().sort(function (a, b) { return b.med - a.med; }).slice(0, 7);
        rowsP.forEach(function (x, i) { var y = 150 + i * 6.4; txt(x.k, mx + 36, y + 2.6, { size: 8.5, c: INK2, align: 'right' }); fill(U.WHO8.you.c); doc.rect(mx + 39, y, Math.max(.8, x.med / mxp * 150), 3.6, 'F'); txt(U.secs8(x.med) + '  (' + x.n + ')', mx + 39 + Math.max(.8, x.med / mxp * 150) + 2, y + 2.8, { size: 8, c: INK }); });
      } else txt('Needs ' + E.REPORT_MIN.pace + ' timed decisions, ' + E.REPORT_MIN.paceKind + ' of one kind.', mx, 152, { c: INK3 });
      /* 4. what happened, and the people movements */
      next('What happened', 'Plain facts from the records. Where the game links two things, the line says how.');
      var y = 40;
      R.highlights.forEach(function (x) { var ls = wrap(x, PW - 2 * mx - 8, 10.5); fill(GOLD); doc.circle(mx + 1.5, y - 1.3, 1.1, 'F'); ls.forEach(function (l, j) { txt(l, mx + 6, y + j * 5.2, { size: 10.5 }); }); y += ls.length * 5.2 + 3; });
      y += 4; txt('People: joins, leaves, moves', mx, y, { b: 1, size: 11 }); y += 7;
      var mvs = R.people.moves;
      if (!mvs.length) { txt('Nobody joined, left or moved.', mx, y, { c: INK3 }); }
      mvs.forEach(function (m) {
        var ls = wrap(m.d, PW - 2 * mx - 112, 8.5), hgt2 = Math.max(1, ls.length) * 4.2 + 2;
        if (y + hgt2 > PH - 18) { next('What happened', 'People: joins, leaves, moves (continued)'); y = 40; }
        txt(E.MV_LABEL[m.k], mx, y, { size: 8.5, b: 1, c: /leave|letgo|contract/.test(m.k) ? '#B2432E' : '#2E8B57' });
        txt(m.name, mx + 26, y, { size: 8.5, b: 1 }); txt(m.pos + ', ' + m.team, mx + 26, y + 4.2, { size: 7.5, c: INK3, w: 80 });
        ls.forEach(function (l, j) { txt(l, mx + 112, y + j * 4.2, { size: 8.5, c: INK2 }); });
        y += Math.max(hgt2, 9.5);
      });
    }
    /* last: every decision, for anyone who wants to check the numbers */
    next('Every decision', 'From the game records. Seconds: time on screen before the decision. Wait: game days since it came up.');
    var J = (S.journal || []).slice(0, R.cut ? (S.assess.end.j) : undefined).filter(function (j) { return !j.auto; }), yy = 40;
    function th() { [['Week', 0], ['Kind', 14], ['Decision', 46], ['By', 222], ['Seconds', 240], ['Wait', 258]].forEach(function (c) { txt(c[0], mx + c[1], yy, { size: 8, b: 1, c: INK2 }); }); stroke(RULE); doc.line(mx, yy + 1.6, PW - mx, yy + 1.6); yy += 6; }
    th();
    if (!J.length) txt('No decisions yet.', mx, yy + 2, { c: INK3 });
    J.forEach(function (j) {
      var ls = wrap(j.x, 172, 8), hh = ls.length * 3.8 + 1.6;
      if (yy + hh > PH - 16) { next('Every decision', '(continued)'); yy = 40; th(); }
      txt('W' + j.w + ' ' + D.DAYS[j.d], mx, yy, { size: 8, c: INK2 }); txt(j.k, mx + 14, yy, { size: 8, c: INK2 });
      ls.forEach(function (l, k) { txt(l, mx + 46, yy + k * 3.8, { size: 8 }); });
      txt(j.up ? 'passed up' : 'you', mx + 222, yy, { size: 8, c: j.up ? U.WHO8.up.c : INK2 }); txt(j.tk == null ? '' : String(j.tk), mx + 240, yy, { size: 8, c: INK2 }); var g = E.jWait(j); txt(g == null ? '' : String(g), mx + 258, yy, { size: 8, c: INK2 });
      yy += hh;
    });
    foot();
    return doc;
  };
  var dl8 = null, framed8 = true; try { framed8 = window.self !== window.top; } catch (e) { framed8 = true; }
  if (framed8) { try { if (window.claude && typeof window.claude.use === 'function') window.claude.use('downloads').then(function (d) { dl8 = d || null; }, function () { dl8 = null; }); } catch (e) { dl8 = null; } }
  U.savePdf8 = function (S, name, opts) {
    if (framed8 && !dl8) { toast('Saving files is not available in this view.'); return; }
    if (UI.pdfBusy) return; UI.pdfBusy = true; toast('Making the PDF...');
    loadPdf().then(function (jsPDF) {
      var doc = U.reportPdf8(S, jsPDF, opts), blob = doc.output('blob');
      UI.pdfBusy = false; UI.lastPdf8 = { name: name, pages: doc.getNumberOfPages(), size: blob.size };
      if (framed8) {
        dl8.save({ filename: name, data: blob }).then(function () { toast('Saved ' + name); }, function (e) { var c = e && e.code; if (c === 'declined') return; toast(c === 'rate_limited' ? 'A save is already waiting for your answer' : c === 'host_unavailable' ? 'This app cannot save files: open the game in a browser' : 'The PDF could not be saved here'); });
      } else {
        var url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500); toast('Downloaded ' + name);
      }
    }, function (err) { UI.pdfBusy = false; toast((err && err.message ? err.message : 'The PDF library could not load') + '. Check the connection and try again.'); });
  };
  U.ACT.rpPdf = function () { var S = U.state; U.savePdf8(S, 'people-ops-decision-report-week-' + E.report8(S).lastW + '.pdf'); };
  U.saveBlob8 = function (name, blob) {
    if (framed8 && !dl8) { toast('Saving files is not available in this view.'); return; }
    if (framed8) { dl8.save({ filename: name, data: blob }).then(function () { toast('Saved ' + name); }, function (e) { if (e && e.code === 'declined') return; toast('The file could not be saved here'); }); return; }
    var url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500); toast('Downloaded ' + name);
  };

  /* ---------- Item 9: icons: one sign per element, the same in the tutorial as in the game ---------- */
  IC.meeting = '<circle cx="12" cy="6.500" r="2.300"/><circle cx="5" cy="10" r="2"/><circle cx="19" cy="10" r="2"/><path d="M3 20c0-2.200 1.600-3.800 3.600-3.800M21 20c0-2.200-1.600-3.800-3.600-3.800"/><rect x="7" y="12.500" width="10" height="6" rx="1.500"/>';
  IC.contract = '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 11h7M9 14h5"/><path d="M9 18.500c1-.900 1.700-.900 2.300 0s1.300.900 2.200 0"/>';
  IC.passup = '<circle cx="7" cy="16" r="2.500"/><path d="M3 21c.500-1.800 2-2.700 4-2.700"/><path d="M14 20V6M10 10l4-4 4 4"/>';
  IC.cohesion = '<circle cx="7" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><circle cx="12" cy="16.500" r="3"/><path d="M10 8h4M8.600 10.500l2 3.300M15.400 10.500l-2 3.300"/>';
  IC.sidejob = '<rect x="2.500" y="9" width="11" height="9" rx="1.500"/><path d="M6 9V7h4v2"/><rect x="13" y="5" width="8.500" height="7" rx="1.300"/><path d="M15.500 5V3.500h3.500V5"/>';
  IC.swap = '<circle cx="5.500" cy="12" r="2.500"/><circle cx="18.500" cy="12" r="2.500"/><path d="M8 9.500c2.200-2.300 5.800-2.300 8 0M16 14.500c-2.200 2.300-5.800 2.300-8 0"/><path d="M14 7.800l2 1.700-2.500.900M10 16.200l-2-1.700 2.500-.900"/>';
  (U.TABS || []).forEach(function (t) { if (t.id === 'clients') IC.clients = t.icon; });
  U.blockIc = function (b) { return b && b.t === 'own' && b.task === 'mgmt' ? 'meeting' : b ? D.BLOCK_IC[b.t] : null; };

  /* ---------- Item 9: the tutorial: seven cards, one idea each, a picture, 25 words at most ---------- */
  /* an isometric tile with the game's own icon laid on its top face */
  function isoTile(key, tone) {
    var T = { gold: ['#F5EFDA', '#E4D3A0', '#D1BB71'], blue: ['#E2EAF6', '#B9CBE8', '#8AA8D8'], red: ['#F7E3DE', '#E9B9AD', '#D68E7C'], green: ['#E3F0EA', '#BCD8C9', '#8DBBA4'], slate: ['#EEF2F1', '#CBD5D4', '#9AAAAB'], amber: ['#FBEBD0', '#F0CD8F', '#E0A955'], teal: ['#E1EEF4', '#B4D2DF', '#7FB0C6'] }[tone] || ['#EEF2F1', '#CBD5D4', '#9AAAAB'];
    var m = .86, a = 52 / 24 * m, b = 26 / 24 * m;
    return '<svg class="iso8" viewBox="0 0 160 118" aria-hidden="true"><ellipse cx="80" cy="104" rx="58" ry="9" fill="#D4DCDB" opacity=".7"/>' +
      '<polygon points="28,64 80,90 80,102 28,76" fill="' + T[1] + '"/><polygon points="80,90 132,64 132,76 80,102" fill="' + T[2] + '"/><polygon points="80,38 132,64 80,90 28,64" fill="' + T[0] + '" stroke="#fff" stroke-width="1.2"/>' +
      '<g transform="matrix(' + a.toFixed(3) + ' ' + b.toFixed(3) + ' ' + (-a).toFixed(3) + ' ' + b.toFixed(3) + ' 80 ' + (64 - 26 * m).toFixed(2) + ')" fill="none" stroke="#172629" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke">' + IC[key].replace(/<(path|circle|rect|polygon|line|ellipse|polyline)/g, '<$1 vector-effect="non-scaling-stroke"') + '</g></svg>';
  }
  U.isoTile8 = isoTile;
  var TUT8 = [
    { t: 'Your job', ic: 'org', tone: 'gold', x: 'You run the company; your people do the work. Their skills land tasks, their traits decide how they get on.' },
    { t: 'Your week', ic: 'cal', tone: 'blue', x: 'Twenty blocks a week. Every action costs one. Plan, press Run, and the week plays out day by day.' },
    { t: 'Events', ic: 'flag', tone: 'red', x: 'Events land on your week. Go yourself, send someone, or let it pass and live with what follows.' },
    { t: 'Your people', ic: 'one', tone: 'green', x: 'Mood, traits and workload stay hidden until you spend time with someone: a 1:1, a coffee chat, a walk.' },
    { t: 'What you know', ic: 'meeting', tone: 'slate', x: 'Morale, stress, delivery and credit are unknown until a head reports them at the management meeting, or you see for yourself.' },
    { t: 'Your heads', ic: 'passup', tone: 'amber', x: 'Heads with good judgement settle issues themselves. Weak judgement sends everything up to you. Coach their Decision Making.' },
    { t: 'Cohesion', ic: 'cohesion', tone: 'teal', x: 'How well a team gets on. It amplifies direction: a close team pulling your way gains most; one pulling against you loses most.',
      more: function () { return '<div class="coh8"><span class="small muted">How much it counts</span>' + [['Work that goes back and forth', 1], ['Hand-offs', .6], ['Solo work', .25]].map(function (r) { return '<div class="coh8-r"><span>' + r[0] + '</span><i style="width:' + (r[1] * 100) + '%"></i><b>' + (r[1] === 1 ? 'full' : r[1] === .6 ? '60%' : 'a quarter') + '</b></div>'; }).join('') + '</div>'; } }
  ];
  U.TUT8 = TUT8;
  U.dialogs.tut = function (S, d) {
    var i = Math.max(0, Math.min(TUT8.length - 1, d.page || 0)), p = TUT8[i], last = i === TUT8.length - 1;
    var dots = '<div class="tut-dots">' + TUT8.map(function (x, k) { return '<button data-act="tutGo" data-v="' + k + '" aria-label="' + esc(x.t) + '" aria-current="' + (k === i) + '"></button>'; }).join('') + '</div>';
    var card = '<div class="tut8"><div class="tut8-pic">' + isoTile(p.ic, p.tone) + '</div><div class="tut8-t"><span class="tut8-ic">' + ico(IC[p.ic], 18) + '</span><h3>' + esc(p.t) + '</h3></div><p class="tut8-x">' + esc(p.x) + '</p>' + (p.more ? p.more() : '') +
      (last ? '<p class="small muted tut8-n">Next you choose one objective. People, companies and events are fictional; costs and rules are game rules, not legal guidance.</p>' : '') + '</div>';
    return dlg('How it works', (i + 1) + ' of ' + TUT8.length, card, dots + '<span class="top-gap"></span>' + (i > 0 ? '<button class="btn" data-act="tutGo" data-v="' + (i - 1) + '">Back</button>' : '<button class="btn" data-act="tutSkip">Skip</button>') +
      '<button class="btn primary" data-act="' + (last ? 'tutSkip' : 'tutGo') + '" data-v="' + (i + 1) + '">' + (last ? (S.objective ? 'Done' : 'Choose my objective') : 'Next') + '</button>');
  };
  U.ACT.tutGo = function (d) { UI.dlg.page = Math.max(0, Math.min(TUT8.length - 1, +d.v)); render(); };

  /*V8-UI*/
})();
