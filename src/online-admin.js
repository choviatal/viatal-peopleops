/* People Ops v0.11 online: the admin page. Sent only after the admin signs in. The admin reads results; the admin cannot play. */
(function () {
  'use strict';
  var E = window.PO, U = window.PO_UI, UI = U.UI, IC = U.IC, h = U.h;
  var esc = h.esc, ico = h.ico, dlg = h.dlg, toast = h.toast, O = U.online11;
  /* icons only the admin page has: drawn here, none equal to a shared glyph */
  IC.unlock11 = '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 7.6-1.7"/><path d="M12 14.5v2"/>';
  IC.again11 = '<path d="M5 12a7 7 0 1 0 2.1-5"/><path d="M5 4v4h4"/><path d="M10.5 9.5l4 2.5-4 2.5z"/>';
  IC.copy11 = '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>';
  IC.signout11 = '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 16l-4-4 4-4M6 12h10"/>';
  var EARLY = 5, ONLINE_MS = 120000;
  var AD = UI.ad11 = { view: 'list', list: null, skew: 0, sel: null, rep: null, err: '', loading: true };
  function render() { U.render(); }
  function api(path, body) {
    return fetch('/api/admin/' + path, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; if (r.status === 401) signedOut(); return j; }); }, function () { return { ok: false, status: 0, error: 'Network problem. Try again.' }; });
  }
  function signedOut() { AD.view = 'gone'; UI.dlg = null; render(); }
  function load() {
    return api('testers').then(function (j) {
      AD.loading = false;
      if (!j.ok) { AD.err = j.error || 'Could not load the testers.'; render(); return; }
      AD.err = ''; AD.list = j.testers; AD.skew = j.now - Date.now(); render();
    });
  }
  function now() { return Date.now() + AD.skew; }
  function last(t) { return t.runs.length ? t.runs[t.runs.length - 1] : null; }
  function status(t) {
    var r = last(t), playing = r && r.status === 'playing';
    if (!t.active) return ['off', 'Deactivated'];
    if (!t.name) return ['new', 'Not claimed'];
    if (playing && t.seen && now() - t.seen < ONLINE_MS) return ['on', 'Online now'];
    if (playing) return ['play', 'Playing, not submitted'];
    if (!r) return ['new', 'Claimed, not started'];
    return ['done', t.allowNew ? 'Submitted, new run allowed' : 'Submitted'];
  }
  function stHtml(t) { var s = status(t); return '<span class="st11 ' + s[0] + '"><i></i>' + s[1] + '</span>'; }
  function byId(id) { return (AD.list || []).filter(function (t) { return t.id === id; })[0] || null; }
  function runOf(id) { var o = null; (AD.list || []).forEach(function (t) { t.runs.forEach(function (r) { if (r.id === id) o = { t: t, r: r }; }); }); return o; }
  function canOpen(r) { return r && (r.status !== 'playing' || ((r.sum && r.sum.week) || 0) >= EARLY); }
  function ib(act, icon, tip, data, opts) {
    opts = opts || {};
    return '<button class="ib11' + (opts.danger ? ' danger' : '') + '" data-act="' + act + '"' + Object.keys(data || {}).map(function (k) { return ' data-' + k + '="' + esc(data[k]) + '"'; }).join('') + ' data-tip="' + esc(tip) + '" aria-label="' + esc(tip) + '"' + (opts.off ? ' disabled' : '') + '>' + ico(icon, 18) + '</button>';
  }
  function cell(label, html, cls) { return '<span class="at-c' + (cls ? ' ' + cls : '') + '" data-label="' + label + '">' + html + '</span>'; }
  function modesEn(t) { return t.modes.map(function (m) { return O.modeEn(m, t.min); }).join(', '); }
  function lastActive(t) { var a = t.seen || 0; t.runs.forEach(function (r) { var s = r.savedAt ? new Date(r.savedAt).getTime() : 0; if (s > a) a = s; }); return a; }
  function timePlayed(t) { var ms = 0; t.runs.forEach(function (r) { ms += (r.sum && r.sum.realMs) || 0; }); return ms; }
  function runActs(r) {
    if (!r) return '';
    var early = r.status === 'playing';
    return ib('ad11Open', early ? IC.eye : IC.report8, early ? (canOpen(r) ? 'Early read' : 'Early read opens at week ' + EARLY) : 'Open the report', { run: r.id }, { off: !canOpen(r) }) +
      ib('ad11Pdf', IC.pdf8, early ? 'Early read as PDF' : 'Report as PDF', { run: r.id }, { off: !canOpen(r) }) +
      ib('ad11Copy', IC.play, 'Play a copy: opens this run where it stands, in a new tab. Nothing is saved, the tester\'s run is not touched.', { run: r.id });
  }
  function testerActs(t) {
    var r = last(t), playing = r && r.status === 'playing', locked = t.seen && now() - t.seen < ONLINE_MS;
    return runActs(r) +
      ib('ad11Unlock', IC.unlock11, locked ? 'Unlock device' : 'Unlock device (no device holds it now)', { id: t.id }, { off: !t.device }) +
      ib('ad11Allow', IC.again11, playing ? 'Allow another run (when this run ends)' : t.allowNew ? 'Another run is already allowed' : 'Allow another run', { id: t.id }, { off: !r || playing || t.allowNew }) +
      (t.active ? ib('ad11Off', IC.ban, 'Deactivate', { id: t.id }) : ib('ad11On', IC.check, 'Reactivate', { id: t.id })) +
      ib('ad11Del', IC.trash, 'Delete', { id: t.id }, { danger: true });
  }

  function listHtml() {
    var T = AD.list || [], n = { on: 0, play: 0, done: 0, nw: 0 };
    T.forEach(function (t) { var s = status(t)[0]; if (s === 'on') n.on++; else if (s === 'play') n.play++; else if (s === 'done') n.done++; else if (s === 'new') n.nw++; });
    var tiles = [['Testers', T.length], ['Online now', n.on], ['Playing, not submitted', n.play], ['Submitted', n.done], ['Not claimed', n.nw]].map(function (x) { return '<div class="at-tile"><span>' + x[0] + '</span><b>' + x[1] + '</b></div>'; }).join('');
    var rows = T.map(function (t) {
      var r = last(t), wk = r && r.sum && r.sum.weeks ? Math.min(r.sum.week, r.sum.weeks) + ' of ' + r.sum.weeks : '0', la = lastActive(t);
      return '<div class="at-r" data-id="' + t.id + '"><div class="at-main">' +
        cell('Name', t.name ? '<button class="g10-link ad11-name" data-act="ad11Tester" data-id="' + t.id + '">' + esc(t.name) + '</button>' : '<button class="g10-link ad11-name muted" data-act="ad11Tester" data-id="' + t.id + '">Not claimed yet</button>', 'at-id') +
        cell('Code', '<span class="code11">' + esc(t.code) + '</span>') + cell('Note', esc(t.note || '')) + cell('Status', stHtml(t)) + cell('Modes', esc(modesEn(t))) +
        cell('Runs', String(t.runs.length)) + cell('Weeks', wk) + cell('Time played', O.durEn(timePlayed(t))) +
        cell('Last active', la ? esc(O.whenEn(la)) + (t.device ? '<br><span class="dev11">Device ' + esc(t.device) + '</span>' : '') : '') +
        '<span class="at-acts">' + testerActs(t) + '</span></div></div>';
    }).join('');
    return '<div class="at-tiles at5">' + tiles + '</div>' +
      '<div class="at-top"><button class="btn primary" data-act="ad11New">' + ico(IC.userplus, 15) + ' Create tester</button><span class="top-gap"></span><span class="small muted">Updates every 30 seconds</span></div>' +
      (AD.loading ? '<div class="card boot11">Loading...</div>' : T.length ? '<div class="at-list"><div class="at-head"><span>Name</span><span>Code</span><span>Note</span><span>Status</span><span>Modes</span><span>Runs</span><span>Weeks</span><span>Time played</span><span>Last active</span><span></span></div>' + rows + '</div>'
        : '<div class="card empty">No testers yet. Create one and send them the code.</div>') +
      '<p class="small muted">A code holds one person: the name typed at the first Start stays with it. A second device is refused while the first was active in the last 2 minutes. When a run ends, the code stops signing in until you allow another run.</p>';
  }
  function testerHtml() {
    var t = byId(AD.sel); if (!t) { AD.view = 'list'; return listHtml(); }
    var r = last(t), s = (r && r.sum) || {};
    var stats = [['Runs played', t.runs.length], ['Weeks played', r ? Math.min(s.week || 0, s.weeks || 0) + ' of ' + (s.weeks || '') : '0'], ['Real time played', O.durEn(timePlayed(t))], ['Weeks run on Auto', s.auto || 0],
      ['People actions', s.pplActs || 0], ['Objective progress', (s.obj || 0) + '%'], ['Cash, start to now', r && s.cash != null ? h.baht(s.cash0) + ' to ' + h.baht(s.cash) : '-'], ['Cohesion, start to now', r && s.coh != null ? s.coh0 + ' to ' + s.coh : '-']]
      .map(function (x) { return '<div class="at-tile"><span>' + x[0] + '</span><b>' + esc(String(x[1])) + '</b></div>'; }).join('');
    var runs = t.runs.slice().reverse().map(function (x) {
      var sm = x.sum || {};
      return '<div class="at-r"><div class="at-main">' + cell('Run', '<b>' + x.n + '</b>') + cell('Mode', esc(O.modeEn(x.mode, x.min))) +
        cell('Status', x.status === 'playing' ? 'Playing, not submitted' : sm.end === 'cash' ? 'Out of cash, week ' + sm.week : sm.end === 'clock' ? 'Clock ran out, week ' + sm.week : 'Submitted') +
        cell('Weeks', sm.weeks ? Math.min(sm.week || 0, sm.weeks) + ' of ' + sm.weeks : '0') + cell('Started', esc(O.whenEn(x.startedAt))) + cell('Submitted', x.finishedAt ? esc(O.whenEn(x.finishedAt)) : '') +
        '<span class="at-acts">' + runActs(x) + '</span></div></div>';
    }).join('');
    return '<div class="at-top"><button class="btn" data-act="ad11Back">' + ico(IC.back, 14) + ' Testers</button><div class="v10-who"><b>' + esc(t.name || 'Not claimed yet') + '</b><span>Code <span class="code11">' + esc(t.code) + '</span>' + (t.note ? ' · ' + esc(t.note) : '') + ' · ' + esc(modesEn(t)) + '</span></div><span class="top-gap"></span>' + stHtml(t) + '</div>' +
      '<div class="at-top"><span class="at-acts">' + testerActs(t) + ib('ad11Modes', IC.pen, 'Change modes for the next run', { id: t.id }) + ib('ad11Copy', IC.copy11, 'Copy the code', { code: t.code }) + '</span><span class="top-gap"></span>' +
      (t.device ? '<span class="dev11">Device ' + esc(t.device) + (t.seen ? ', last heard ' + esc(O.whenEn(t.seen)) : '') + '</span>' : '<span class="dev11">No device yet</span>') + '</div>' +
      '<div class="stats11">' + stats + '</div>' +
      '<div class="at-list runs11"><div class="at-head"><span>Run</span><span>Mode</span><span>Status</span><span>Weeks</span><span>Started</span><span>Submitted</span><span></span></div>' + (runs || '<div class="card empty">No runs yet.</div>') + '</div>';
  }
  function reportHtml() {
    var R = AD.rep, S = U.state; if (!R || !S) { AD.view = 'list'; return listHtml(); }
    return '<div class="view10"><div class="v10-bar"><button class="btn" data-act="ad11Back">' + ico(IC.back, 14) + ' Back</button><div class="v10-who"><b>' + esc(R.name || '') + '</b><span>Run ' + R.n + ' · ' + esc(O.modeEn(R.mode, R.min)) + ' · ' + esc(R.statusEn) + ' · ' + O.durEn((R.sum || {}).realMs) + '</span></div>' +
      (R.early ? '<span class="pill warn early10">Early read, week ' + R.week + '</span>' : '') + '<span class="top-gap"></span><button class="btn" data-act="ad11Pdf" data-run="' + R.id + '">' + ico(IC.pdf8, 14) + ' PDF</button></div>' +
      (R.early ? '<div class="note">This run is still going. The report covers what has been played so far and will change.</div>' : '') + U.reportCard10(S) + '</div>';
  }
  var shell11 = U.shell;
  U.shell = function () {
    if (!UI.ad11) return shell11.apply(this, arguments);
    var body = AD.view === 'gone' ? '<div class="gate10"><div class="g10-card"><h2>Signed out</h2><p class="small muted">Your admin session has ended.</p><button class="btn primary g10-go" data-act="ad11Reload">Sign in again</button></div></div>'
      : '<div class="g-admin"><div class="ad11"><div class="at-top"><div class="g10-brand"><span class="logo">P</span><div><b>People Ops</b><span>Admin</span></div></div><span class="top-gap"></span><button class="btn" data-act="ad11Pitch" data-tip="Opens a ready-made company at week 6 in a new tab. Nothing is saved.">' + ico(IC.play, 15) + ' Pitch mode</button><button class="btn" data-act="ad11Fresh" data-tip="A new game in a new tab, as a tester gets it. Nothing is saved and no code is used.">' + ico(IC.pen || IC.play, 15) + ' New unsaved game</button>' + ib('ad11Out', IC.signout11, 'Sign out') + '</div>' +
        (AD.err ? '<div class="lg-msg bad">' + esc(AD.err) + '</div>' : '') + (AD.view === 'tester' ? testerHtml() : AD.view === 'report' ? reportHtml() : listHtml()) + '</div></div>';
    return body + (UI.dlg && U.dialogs[UI.dlg.type] ? U.dialogs[UI.dlg.type](U.state, UI.dlg) : '') + '<div class="toasts">' + U.toastsHtml() + '</div>';
  };
  /* the admin reads; every way into play is shut on this page (and the server refuses play to an admin session) */
  ['newDo', 'newAsk', 'setupGo', 'commit9', 'runWeek'].forEach(function (k) { if (U.ACT[k]) U.ACT[k] = function () { toast('The admin cannot play.'); }; });
  U.save10 = function () { return true; };

  var A = U.ACT;
  A.ad11Reload = function () { location.reload(); };
  /* v0.13: the same game code as pitch mode, started from a tester's saved run or from nothing; neither writes anything */
  A.ad11Copy = function (d) { window.open('/admin/pitch#run=' + d.run, '_blank', 'noopener'); };
  A.ad11Fresh = function () { UI.dlg = { type: 'ad11Fresh' }; render(); };
  U.dialogs.ad11Fresh = function () {
    return h.dlg('New unsaved game', 'As a tester gets it, without a code', '<p>Opens in a new tab. Nothing is saved, no code is used, and it does not appear in the tester list or the numbers.</p>',
      '<button class="btn" data-act="closeDlg">Cancel</button><button class="btn" data-act="ad11FreshGo" data-v="a">Assessment</button><button class="btn" data-act="ad11FreshGo" data-v="y">1 year</button><button class="btn primary" data-act="ad11FreshGo" data-v="q">12 weeks</button>');
  };
  A.ad11FreshGo = function (d) { UI.dlg = null; render(); window.open('/admin/pitch#new=' + d.v, '_blank', 'noopener'); };
  A.ad11Pitch = function () { window.open('/admin/pitch', '_blank', 'noopener'); };   /* v0.12: pitch mode, in its own tab; it writes nothing, so the tester list and the stats never see it */
  A.ad11Out = function () { api('logout', {}).then(function () { location.reload(); }); };
  A.ad11Back = function () { UI.dlg = null; AD.view = AD.view === 'report' && AD.rep && AD.rep.from === 'tester' ? 'tester' : 'list'; AD.rep = null; U.state = null; render(); window.scrollTo(0, 0); load(); };
  A.ad11Tester = function (d) { AD.sel = d.id; AD.view = 'tester'; render(); window.scrollTo(0, 0); };
  A.ad11Copy = function (d) { try { navigator.clipboard.writeText(d.code).then(function () { toast('Code copied'); }, function () { toast('Code: ' + d.code); }); } catch (e) { toast('Code: ' + d.code); } };
  function getRun(id) {
    return api('run?id=' + encodeURIComponent(id)).then(function (j) {
      if (!j.ok || !j.run || !j.run.state) { toast(j.error || 'No game saved for this run yet.'); return null; }
      var S; try { S = JSON.parse(j.run.state); } catch (e) { toast('This run could not be read.'); return null; }
      var x = j.run, sm = x.sum || {};
      return { S: S, R: { id: x.id, n: x.n, mode: x.mode, min: x.min, name: x.name, sum: sm, early: x.status === 'playing', week: sm.week || S.week,
        statusEn: x.status === 'playing' ? 'Playing, week ' + (sm.week || S.week) : sm.end === 'cash' ? 'Out of cash, week ' + sm.week : sm.end === 'clock' ? 'Clock ran out, week ' + sm.week : 'Submitted' } };
    });
  }
  A.ad11Open = function (d) {
    var o = runOf(d.run); if (!o || !canOpen(o.r)) return;
    var from = AD.view;
    getRun(d.run).then(function (g) { if (!g) return; U.state = g.S; g.R.from = from; AD.rep = g.R; AD.sel = o.t.id; AD.view = 'report'; UI.dlg = null; render(); window.scrollTo(0, 0); });
  };
  function pdf(S, R) { U.savePdf8(S, 'people-ops-report-' + O.safeName(R.name) + '-run-' + R.n + (R.early ? '-early-read-week-' + R.week : '') + '.pdf', { early: R.early ? R.week : 0, who: R.name + ', run ' + R.n }); }
  A.ad11Pdf = function (d) {
    if (AD.view === 'report' && AD.rep && AD.rep.id === d.run) { pdf(U.state, AD.rep); return; }
    var o = runOf(d.run); if (!o || !canOpen(o.r)) return;
    getRun(d.run).then(function (g) { if (g) pdf(g.S, g.R); });
  };
  A.rpPdf = function () { if (AD.rep) pdf(U.state, AD.rep); };
  function act(id, what, extra, msg) {
    return api('act', Object.assign({ id: id, act: what }, extra || {})).then(function (j) { if (j.ok) { UI.dlg = null; if (msg) toast(msg); return load(); } toast(j.error || 'That did not work.'); });
  }
  A.ad11Unlock = function (d) { act(d.id, 'unlock', null, 'Device unlocked. The code can sign in on another device now.'); };
  A.ad11Allow = function (d) { act(d.id, 'allow', null, 'Another run is allowed. The same code and name start it.'); };
  A.ad11On = function (d) { act(d.id, 'reactivate', null, 'Reactivated'); };
  A.ad11Off = function (d) { var t = byId(d.id); UI.dlg = { type: 'ad11Off', id: d.id, name: t && (t.name || t.code) }; render(); };
  U.dialogs.ad11Off = function (S, d) { return dlg('Deactivate ' + esc(d.name || '') + '?', '', '<p>The code stops signing in at once and play stops on their device. Their runs and results stay. You can reactivate later.</p>', '<button class="btn" data-act="closeDlg">Cancel</button><button class="btn primary" data-act="ad11OffDo">Deactivate</button>'); };
  A.ad11OffDo = function () { act(UI.dlg.id, 'deactivate', null, 'Deactivated'); };
  A.ad11Del = function (d) { var t = byId(d.id); UI.dlg = { type: 'ad11Del', id: d.id, name: t && (t.name || 'code ' + t.code), runs: t ? t.runs.length : 0 }; render(); };
  U.dialogs.ad11Del = function (S, d) {
    return dlg('Delete ' + esc(d.name || '') + '?', '', '<p>This removes the tester and ' + (d.runs ? 'all ' + d.runs + ' run' + (d.runs === 1 ? '' : 's') + ' and results' : 'the code') + ' for good. It cannot be undone. The code is never issued again.</p><label class="g10-f del11"><span>Type DELETE to confirm</span><input id="del11" class="g10-in" autocomplete="off"></label>',
      '<button class="btn" data-act="closeDlg">Keep</button><button class="btn danger" data-act="ad11DelDo">Delete</button>');
  };
  A.ad11DelDo = function () { var el = document.getElementById('del11'), v = el ? el.value.trim() : ''; if (v !== 'DELETE') { toast('Type DELETE to confirm.'); return; } var id = UI.dlg.id; act(id, 'delete', { confirm: 'DELETE' }, 'Deleted').then(function () { if (AD.sel === id) { AD.view = 'list'; AD.sel = null; render(); } }); };
  function modesForm(d) {
    return '<div class="g10-f"><span>Modes they can play</span><div class="seg" role="group">' + ['q', 'y', 'a'].map(function (m) { return '<button data-act="ad11Mode" data-v="' + m + '" aria-pressed="' + (d.modes.indexOf(m) >= 0) + '">' + O.modeEn(m, 0).replace(', 0 minutes', '') + '</button>'; }).join('') + '</div></div>' +
      (d.modes.indexOf('a') >= 0 ? '<div class="g10-f top8"><span>Assessment time</span><div class="seg" role="group">' + E.ASSESS_MIN.map(function (m) { return '<button data-act="ad11Min" data-v="' + m + '" aria-pressed="' + (d.min === m) + '">' + m + ' minutes</button>'; }).join('') + '</div></div>' : '');
  }
  A.ad11Mode = function (d) { var M = UI.dlg.modes, i = M.indexOf(d.v); if (i >= 0) { if (M.length > 1) M.splice(i, 1); } else M.push(d.v); render(); };
  A.ad11Min = function (d) { UI.dlg.min = +d.v; render(); };
  A.ad11New = function () { UI.dlg = { type: 'ad11New', modes: ['q'], min: E.ASSESS_MIN[0], note: '' }; render(); };
  U.dialogs.ad11New = function (S, d) {
    return dlg('Create tester', 'The server picks a random 6-digit code', modesForm(d) + '<label class="g10-f top8"><span>Note (who it is for), optional</span><input id="note11" class="g10-in" maxlength="120" autocomplete="off" value="' + esc(d.note) + '"></label>',
      '<button class="btn" data-act="closeDlg">Cancel</button><button class="btn primary" data-act="ad11NewDo">' + ico(IC.userplus, 14) + ' Create</button>');
  };
  A.ad11NewDo = function () {
    var d = UI.dlg, el = document.getElementById('note11'); d.note = el ? el.value : '';
    if (d.busy) return; d.busy = true;
    api('create', { modes: d.modes, min: d.min, note: d.note }).then(function (j) {
      d.busy = false;
      if (!j.ok) { toast(j.error || 'Could not create the tester.'); return; }
      UI.dlg = { type: 'ad11Code', code: j.tester.code, note: j.tester.note }; load();
    });
  };
  U.dialogs.ad11Code = function (S, d) {
    return dlg('Tester created', esc(d.note || ''), '<div class="big11">' + esc(d.code) + '</div><p class="small muted">Send this code to the tester with the playtest address. They type it with their name. The name then stays with the code.</p>',
      '<button class="btn" data-act="ad11Copy" data-code="' + esc(d.code) + '">' + ico(IC.copy11, 14) + ' Copy code</button><button class="btn primary" data-act="closeDlg">Done</button>');
  };
  A.ad11Modes = function (d) { var t = byId(d.id); if (!t) return; UI.dlg = { type: 'ad11Modes', id: t.id, modes: t.modes.slice(), min: t.min }; render(); };
  U.dialogs.ad11Modes = function (S, d) { return dlg('Modes for the next run', '', modesForm(d) + '<p class="small muted">A run already going keeps its mode.</p>', '<button class="btn" data-act="closeDlg">Cancel</button><button class="btn primary" data-act="ad11ModesDo">Save</button>'); };
  A.ad11ModesDo = function () { var d = UI.dlg; act(d.id, 'modes', { modes: d.modes, min: d.min }, 'Modes saved'); };

  /* start: the list, refreshed every 30 seconds while it is on screen */
  UI.navMin = true; U.state = null; UI.gate10 = null; UI.me10 = null;
  render(); load();
  setInterval(function () { if (document.visibilityState === 'visible' && AD.view !== 'report' && AD.view !== 'gone' && !UI.dlg) load(); }, 30000);
})();
