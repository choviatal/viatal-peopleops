/* People Ops v0.10 - screens, part 11b: the device login and admin of the offline build (v0.10). Not in the online build. */
(function () {
  'use strict';
  var D = window.PO_DATA, E = window.PO, U = window.PO_UI, UI = U.UI, IC = U.IC, h = U.h;
  var esc = h.esc, baht = h.baht, ico = h.ico, dlg = h.dlg, toast = h.toast, save = h.save, rich = h.rich;
  function render() { U.render(); }
  function first(n) { return String(n).split(' ')[0]; }
    /* ---------- Task 6: the store, the playtest login, coming back, the result file ---------- */
  var LS_T = 'people-ops-v010-testers', LS_P = 'people-ops-v010-pin', LS_R = 'people-ops-v010-run-', DBN = 'people-ops-v010';
  var PRESET = ['1234', '2345', '3456', '4567', '5678', '6789', '7890', '8901', '9012'];
  var MODE_EN = { q: '12 weeks', y: '1 year', a: 'Assessment' };
  function modeEn(m, min) { return m === 'a' ? 'Assessment, ' + (min || 20) + ' minutes' : MODE_EN[m] || '12 weeks'; }
  function cleanName(s) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60); }
  function sameName(a, b) { return cleanName(a).toLowerCase() === cleanName(b).toLowerCase(); }
  function safeName(s) { var o; try { o = cleanName(s).replace(new RegExp('[^\\p{L}\\p{N}]+', 'gu'), '-'); } catch (e) { o = cleanName(s).replace(/[^A-Za-z0-9]+/g, '-'); } return o.replace(/^-+|-+$/g, '').slice(0, 40) || 'tester'; }
  function newTester(n, code) { return { id: 'tester' + n, code: code, modes: ['q'], min: 20, name: '', mode: '', state: 'new', end: '', week: 0, weeks: 12, playMs: 0, startedAt: 0, lastActive: 0, added: 0, imp: [], counts: '' }; }
  function okTester(t) { return t && typeof t === 'object' && /^tester\d{1,4}$/.test(t.id) && /^\d{4}$/.test(t.code); }
  function fixTester(t) {
    t.modes = (Array.isArray(t.modes) ? t.modes : []).filter(function (m) { return MODE_EN[m]; }); if (!t.modes.length) t.modes = ['q'];
    t.min = E.ASSESS_MIN.indexOf(+t.min) >= 0 ? +t.min : E.ASSESS_MIN[0]; t.name = cleanName(t.name); t.imp = Array.isArray(t.imp) ? t.imp : [];
    if (['new', 'playing', 'done', 'clock'].indexOf(t.state) < 0) t.state = 'new';
    return t;
  }
  /* One interface for tester records and runs. This is the on-device version: records and the PIN in localStorage, runs in
     IndexedDB (localStorage if that is closed). An online version later keeps the same seven calls. */
  var store = U.store10 = (function () {
    var mem = { t: [], pin: null, runs: {} }, fail = !!window.PO_STORE_FAIL, dbP = null, st = { ok: true, lost: false, kind: 'device' };
    function lsGet(k) { if (fail) throw new Error('storage is off'); return localStorage.getItem(k); }
    function lsSet(k, v) { if (fail) throw new Error('storage is off'); localStorage.setItem(k, v); }
    function lsDel(k) { if (fail) throw new Error('storage is off'); localStorage.removeItem(k); }
    function lost() { if (!st.lost) { st.lost = true; toast('This device is out of room: what you do from here may not be kept.'); } }
    function openDb() {
      return dbP || (dbP = new Promise(function (ok) {
        try {
          if (fail || !st.ok || !window.indexedDB) { ok(null); return; }
          setTimeout(function () { ok(null); }, 4000);   /* a database that never answers: carry on without it */
          var rq = indexedDB.open(DBN, 1);
          rq.onupgradeneeded = function () { try { rq.result.createObjectStore('runs'); } catch (e) { /* already there */ } };
          rq.onsuccess = function () { ok(rq.result); };
          rq.onerror = rq.onblocked = function () { ok(null); };
        } catch (e) { ok(null); }
      }));
    }
    function idb(mode, fn) {
      return openDb().then(function (d) {
        if (!d) throw new Error('no database');
        return new Promise(function (ok, no) {
          var tx, rq;
          try { tx = d.transaction('runs', mode); rq = fn(tx.objectStore('runs')); } catch (e) { no(e); return; }
          if (mode === 'readonly') { rq.onsuccess = function () { ok(rq.result); }; rq.onerror = function () { no(rq.error); }; }
          else { tx.oncomplete = function () { ok(true); }; tx.onerror = tx.onabort = function () { no(tx.error); }; }
        });
      });
    }
    function parse(t) { try { var o = t ? JSON.parse(t) : null; return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }
    function lsRun(key) { try { return parse(lsGet(LS_R + key)); } catch (e) { return null; } }
    st.init = function () {
      var list = null;
      try { list = parse(lsGet(LS_T)); mem.pin = lsGet(LS_P) || null; lsSet(LS_T + '-probe', '1'); lsDel(LS_T + '-probe'); } catch (e) { st.ok = false; }
      mem.t = (Array.isArray(list) ? list : []).filter(okTester).map(fixTester);
      if (!mem.t.length) mem.t = PRESET.map(function (c, i) { return newTester(i + 1, c); });
      openDb();   /* opened in the background: the login never waits for it */
      return Promise.resolve(st);
    };
    st.testers = function () { return mem.t; };
    st.saveTesters = function () { try { if (st.ok) lsSet(LS_T, JSON.stringify(mem.t)); } catch (e) { lost(); } return Promise.resolve(true); };
    st.getRun = function (key) {
      if (mem.runs[key]) return Promise.resolve(parse(mem.runs[key]));
      if (!st.ok) return Promise.resolve(null);
      return idb('readonly', function (os) { return os.get(key); }).then(function (v) { return parse(v) || lsRun(key); }, function () { return lsRun(key); });
    };
    st.putRun = function (key, o) {
      var text = JSON.stringify(o);
      if (!st.ok) { mem.runs[key] = text; return Promise.resolve(false); }
      return idb('readwrite', function (os) { return os.put(text, key); }).then(function () { delete mem.runs[key]; return true; }, function () {
        try { lsSet(LS_R + key, text); delete mem.runs[key]; return true; } catch (e) { mem.runs[key] = text; lost(); return false; }
      });
    };
    st.delRun = function (key) {
      delete mem.runs[key]; try { lsDel(LS_R + key); } catch (e) { /* nothing kept there */ }
      if (!st.ok) return Promise.resolve(true);
      return idb('readwrite', function (os) { return os.delete(key); }).then(function () { return true; }, function () { return true; });
    };
    st.pin = function () { return mem.pin; };
    st.setPin = function (p) { mem.pin = p; try { if (st.ok) lsSet(LS_P, p); } catch (e) { lost(); } return Promise.resolve(true); };
    return st;
  })();
  function byCode(code) { return store.testers().filter(function (t) { return t.code === code; })[0] || null; }
  function sumRun(t, S) {
    var ms = 0, k; for (k in (S.rt8 || {})) ms += S.rt8[k] || 0;
    t.week = S.assess && S.assess.end ? S.assess.end.week : S.week; t.weeks = E.lenOf(S); t.playMs = Math.round(ms); t.lastActive = Date.now();
    t.state = S.assess && S.assess.end ? 'clock' : S.over ? 'done' : 'playing'; t.end = S.over ? S.over.why : ''; t.seed = S.seed;
    return t;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function whenEn(ts) {
    if (!ts) return '';
    var d = new Date(ts), n = new Date(), day0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime(), hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    if (ts >= day0) return 'Today ' + hm;
    if (ts >= day0 - 864e5) return 'Yesterday ' + hm;
    if (ts >= day0 - 6 * 864e5) return Math.ceil((day0 - ts) / 864e5) + ' days ago';
    return d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ' ' + d.getFullYear();
  }
  function durEn(ms) { var m = Math.round((ms || 0) / 60000); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; }
  function statusEn(t) { return t.state === 'new' ? 'Not started' : t.state === 'clock' ? 'Clock ran out, week ' + t.week : t.state === 'done' ? (t.end === 'cash' ? 'Out of cash, week ' + t.week : 'Finished') : 'Playing, week ' + t.week; }
  U.gate10h = { whenEn: whenEn, durEn: durEn, statusEn: statusEn, modeEn: modeEn, cleanName: cleanName, safeName: safeName, byCode: byCode, sumRun: sumRun };

  /* saving: a logged-in tester's game goes to the store under the code; the login and admin screens never write a game */
  var saveT = null;
  U.save10 = function () {
    if (!UI.me10 && !UI.gate10) return false;
    if (UI.gate10 || !U.state) return true;
    clearTimeout(saveT); saveT = setTimeout(function () { U.flush10(); }, 250);
    return true;
  };
  U.flush10 = function () {
    clearTimeout(saveT); saveT = null;
    var S = U.state, me = UI.me10; if (!S || !me || UI.gate10) return Promise.resolve(false);
    var t = byCode(me.code); if (t) { sumRun(t, S); store.saveTesters(); }
    return store.putRun(me.code, { state: S, at: Date.now() });
  };
  window.addEventListener('pagehide', function () { if (saveT) U.flush10(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && saveT) U.flush10(); });

  function brand(sub) { return '<div class="g10-brand"><span class="logo">P</span><div><b>People Ops</b><span>' + sub + '</span></div></div>'; }
  function freshLg() { return { code: '', name: '', ok: false, mode: '', err: '' }; }
  function lgReady() { var L = UI.lg; return /^\d{4}$/.test(L.code) && !!cleanName(L.name) && !!L.ok; }
  function modeOf(t, pick) { return t.modes.indexOf(pick) >= 0 ? pick : t.modes[0]; }
  function lgModeHtml() {
    var L = UI.lg, t = byCode(L.code);
    if (!t) return '<span class="muted">Shows once your code is in</span>';
    if (t.state !== 'new') return '<b>' + esc(modeEn(t.mode, t.min)) + '</b>';
    if (t.modes.length < 2) return '<b>' + esc(modeEn(t.modes[0], t.min)) + '</b>';
    var m = modeOf(t, L.mode);
    return '<div class="seg" role="group" aria-label="You will play">' + t.modes.map(function (x) { return '<button data-act="lgMode" data-v="' + x + '" aria-pressed="' + (x === m) + '">' + esc(modeEn(x, t.min)) + '</button>'; }).join('') + '</div>';
  }
  function lgSync() { var b = document.getElementById('lg-go'), m = document.getElementById('lg-mode'); if (b) b.disabled = !lgReady(); if (m) m.innerHTML = lgModeHtml(); }
  var CONSENT10 = [['What', 'The name you type, every decision you make in the game, how you spend your time in it, and how long you play. Nothing else from your device.'],
    ['Who sees it', 'The person at VIATAL who invited you.'],
    ['What for', 'Testing the game. It is not a job assessment and is not used for any decision about you.'],
    ['Where', 'On this device. It leaves the device only if you send your result file to the person who invited you.'],
    ['How long', 'Until this test round ends. Ask the person who invited you to delete yours sooner.']];
  function loginHtml() {
    var L = UI.lg;
    return '<div class="g10-card lg10">' + brand('Playtest') +
      (store.ok ? '' : '<div class="note bad lg-warn">' + ico(IC.warn, 14) + ' Results will not be kept on this device. You can still play, but closing the page ends the run.</div>') +
      '<label class="g10-f"><span>Enter your code</span><input id="lg-code" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="4 digits" value="' + esc(L.code) + '"><small>4-digit code from your invite</small></label>' +
      '<label class="g10-f"><span>Your name</span><input id="lg-name" type="text" maxlength="60" autocomplete="name" value="' + esc(L.name) + '"></label>' +
      '<div class="g10-f"><span>You will play</span><div id="lg-mode">' + lgModeHtml() + '</div></div>' +
      '<details class="lg-consent"><summary>What we record and who sees it</summary><dl>' + CONSENT10.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl></details>' +
      '<label class="lg-tick"><input type="checkbox" id="lg-ok"' + (L.ok ? ' checked' : '') + '><span>I have read this and agree to take part.</span></label>' +
      '<div class="lg-err" role="alert">' + esc(L.err || '') + '</div>' +
      '<button class="btn primary g10-go" id="lg-go" data-act="lgGo"' + (lgReady() ? '' : ' disabled') + '>Start</button>' +
      '<p class="small muted">One person per code. If you stop, the same code brings you back to your week.</p>' +
      '<button class="g10-link" data-act="lgAdmin">Admin</button></div>';
  }
  function takenHtml() {
    var k = UI.tk || {}, t = byCode(k.code); if (!t) return '';
    var mine = sameName(t.name, k.name), st = t.state === 'playing' ? ['Playing', modeEn(t.mode, t.min) + ', now at week ' + t.week] : ['Status', modeEn(t.mode, t.min) + ': ' + statusEn(t).toLowerCase()];
    var rows = [['Code', t.code], ['Started by', t.name], st, ['Last played', whenEn(t.lastActive)]];
    return '<div class="g10-card taken10">' + brand('Playtest') + '<h2>This code is already in use</h2>' +
      '<dl class="g10-dl">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>' +
      (k.lost ? '<div class="note bad">The saved game for this code cannot be found on this device. Ask the person who invited you to reset the code.</div>' : '') +
      (mine ? '' : '<div class="note bad">The name you typed does not match. This code stays with the person who started it until it is reset.</div>') +
      (mine && !k.lost ? '<button class="btn primary g10-go" data-act="lgContinue">I am ' + esc(t.name) + (/[.!?]$/.test(t.name) ? ' ' : '. ') + 'Continue</button>' : '') +
      '<button class="btn g10-go" data-act="lgBack">Use another code</button>' +
      '<p class="small muted">Not you? A code holds one person. Ask the person who invited you for a new code, or to reset this one.</p></div>';
  }
  var GATE10 = { login: loginHtml, taken: takenHtml };
  U.GATE10 = GATE10;
  var shell10 = U.shell;
  U.shell = function () {
    if (UI.gate10) {
      var g = UI.gate10;
      return '<div class="gate10 g-' + g + '">' + (GATE10[g] ? GATE10[g]() : '') + '</div>' + (UI.dlg && U.dialogs[UI.dlg.type] ? U.dialogs[UI.dlg.type](U.state, UI.dlg) : '') + '<div class="toasts">' + U.toastsHtml() + '</div>';
    }
    var out = shell10.apply(this, arguments), me = UI.me10;
    if (!me) return out;
    /* a tester has one run per code: no New game; the same place holds who is logged in and the way out */
    out = out.replace(/(<div class="org-pick"><b>[^<]*<\/b>)/, '$1<span class="me10">' + esc(me.id) + ' · ' + esc(me.name) + '</span>');
    out = out.replace(/<button class="side-item" data-act="newAsk" data-tip="New game" aria-label="New game">[\s\S]*?<\/button>/, '<button class="side-item" data-act="me10" data-tip="' + esc(me.id) + ': log out" aria-label="Log out">' + ico(IC.people || IC.one, 20) + '</button>');
    out = out.replace(/<button class="side-item" style="color:var\(--ink\)" data-act="newAsk">[\s\S]*?<\/button>/, '<button class="side-item" style="color:var(--ink)" data-act="me10">' + ico(IC.people || IC.one) + '<span>' + esc(me.id) + ': log out</span></button>');
    out = out.replace(/<button class="btn primary" data-act="newDo">New game<\/button>/g, '<button class="btn primary" data-act="sendResult10">' + ico(IC.next, 14) + ' Send my result</button>');
    return out;
  };
  var newDo10 = U.ACT.newDo, newAsk10 = U.ACT.newAsk;
  U.ACT.newDo = function () { if (UI.me10) { toast('One run per code. Ask the person who invited you to reset it.'); return; } return newDo10.apply(this, arguments); };
  U.ACT.newAsk = function () { if (UI.me10) { U.ACT.me10(); return; } return newAsk10.apply(this, arguments); };
  U.dialogs.me10 = function () {
    var me = UI.me10 || {};
    return dlg(me.id || '', esc(me.name || ''), '<p>Your game is kept on this device after every change. The same code and name bring you back to your week.</p>' + (store.ok ? '' : '<div class="note bad">Results are not being kept on this device.</div>'),
      '<button class="btn" data-act="closeDlg">Keep playing</button><button class="btn primary" data-act="logout10">Log out</button>');
  };
  U.ACT.me10 = function () { UI.bell = false; UI.dlg = { type: 'me10' }; render(); };
  function toLogin() { UI.running = false; UI.auto = false; clearTimeout(UI.timer); UI.me10 = null; U.state = null; UI.dlg = null; UI.bell = false; UI.run = null; UI.place = null; UI.gate10 = 'login'; UI.lg = freshLg(); UI.tk = null; render(); }
  U.ACT.logout10 = function () { UI.running = false; clearTimeout(UI.timer); U.flush10().then(toLogin, toLogin); };

  document.addEventListener('input', function (e) {
    var el = e.target; if (!el || UI.gate10 !== 'login' || !UI.lg) return;
    if (el.id === 'lg-code') { var v = el.value.replace(/\D/g, '').slice(0, 4); if (v !== el.value) el.value = v; UI.lg.code = v; }
    else if (el.id === 'lg-name') UI.lg.name = el.value;
    else if (el.id === 'lg-ok') UI.lg.ok = el.checked;
    else return;
    lgSync();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !UI.gate10 || !e.target || !e.target.id) return;
    if (UI.gate10 === 'login' && (e.target.id === 'lg-code' || e.target.id === 'lg-name')) U.ACT.lgGo();
    else if (U.gateKey10) U.gateKey10(e);
  });
  U.ACT.lgMode = function (d) { UI.lg.mode = d.v; lgSync(); };
  U.ACT.lgBack = function () { UI.gate10 = 'login'; UI.lg = freshLg(); UI.tk = null; render(); };
  function enter(t, S) {   /* the game screen for a logged-in tester */
    UI.me10 = { id: t.id, code: t.code, name: t.name };
    UI.running = false; UI.auto = false; clearTimeout(UI.timer); UI.run = null; UI.bell = false;
    UI.sel = null; UI.dirSel = null; UI.place = null; UI.fitted = false; UI.hubLoc = 'hq'; UI.calSel = null;
    U.state = S; UI.gate10 = null; UI.tk = null; U.go('dashboard');
  }
  U.ACT.lgGo = function () {
    var L = UI.lg; if (!L || !lgReady()) return;
    var name = cleanName(L.name), t = byCode(L.code);
    if (!t) { L.err = 'No such code. Check the 4 digits on your invite.'; render(); return; }
    if (t.state !== 'new') { UI.gate10 = 'taken'; UI.tk = { code: t.code, name: name }; render(); return; }
    var mode = modeOf(t, L.mode), S = E.newGame();
    if (mode === 'a') E.setAssess(S, t.min || 20); else { E.setAssess(S, 0); E.setLength(S, mode === 'y' ? 52 : 12); }
    S.lenSet = true; S.who10 = { id: t.id, name: name };
    t.name = name; t.mode = mode; t.state = 'playing'; t.end = ''; t.week = 1; t.weeks = E.lenOf(S); t.playMs = 0; t.startedAt = t.lastActive = Date.now();
    enter(t, S); UI.dlg = { type: 'tut', page: 0, first: true };
    store.saveTesters(); U.flush10(); render();
  };
  U.ACT.lgContinue = function () {
    var k = UI.tk, t = k && byCode(k.code); if (!t || !sameName(t.name, k.name) || k.busy) return;
    k.busy = true;
    store.getRun(t.code).then(function (o) {
      k.busy = false;
      if (!o || !o.state || o.state.v !== 10) { k.lost = true; render(); return; }
      var S = o.state, A = S.assess;
      enter(t, S); UI.dlg = !S.objective ? { type: 'objective' } : null;
      if (A && S.objective && !A.end) A.opens = (A.opens || 0) + 1;   /* a page closed and opened again is noted, as in v0.8 */
      t.lastActive = Date.now(); store.saveTesters(); render();
    }, function () { k.busy = false; k.lost = true; render(); });
  };
  var start10 = U.start;
  U.start = function () {
    if (window.PO_NO_LOGIN) return start10.apply(this, arguments);
    UI.navMin = true; U.state = null; UI.me10 = null; UI.lg = freshLg(); UI.gate10 = 'login';
    var admin = (location.hash || '') === '#admin';
    store.init().then(function () { if (admin && U.ACT.lgAdmin) U.ACT.lgAdmin(); else render(); }, function () { render(); });
  };

  /* Results stays shut for a tester until the run is finished or the clock ends; then the result file can be sent */
  U.resultsLocked10 = function (S) { return !!UI.me10 && !(S.over || (S.assess && S.assess.end)); };
  var results10 = U.views.results;
  U.views.results = function (S) {
    if (U.resultsLocked10(S)) {
      return '<div class="page"><h1>Results</h1><div class="card lock10">' + ico(IC.shield, 22) + '<div><b>Your results open at the end</b><p class="small muted">' +
        (S.assess ? 'They open when you finish week ' + E.lenOf(S) + ' or when the clock runs out.' : 'They open when you finish week ' + E.lenOf(S) + ', or when the run ends.') + ' Until then, play it the way you would run it.</p></div></div></div>';
    }
    var out = results10(S);
    if (UI.me10) out = out.replace('<h1>Results</h1>', '<h1>Results</h1><div class="card send10">' + ico(IC.check, 20) + '<div><b>Your run is finished</b><p class="small muted">Send your result to the person who invited you. It downloads one file: email or message it to them.</p></div><button class="btn primary" data-act="sendResult10">' + ico(IC.next, 14) + ' Send my result</button></div>');
    return out;
  };
  U.resultFile10 = function (t, S) {
    return { v: 10, kind: 'people-ops-result', made: Date.now(),
      tester: { id: t.id, code: t.code, name: t.name, mode: t.mode, modes: t.modes, min: t.min, state: t.state, end: t.end, week: t.week, weeks: t.weeks, playMs: t.playMs, startedAt: t.startedAt, lastActive: t.lastActive },
      run: { state: S, at: Date.now() } };
  };
  U.ACT.sendResult10 = function () {
    var S = U.state, t = UI.me10 && byCode(UI.me10.code); if (!S || !t) return;
    sumRun(t, S); store.saveTesters();
    U.saveBlob8('people-ops-result-' + t.code + '-' + safeName(t.name) + '.json', new Blob([JSON.stringify(U.resultFile10(t, S))], { type: 'application/json' }));
  };

    /* ---------- Task 7: the admin page: PIN, testers, early read, import, reset ---------- */
  function pinHash(p) { var x = 2166136261, s = 'people-ops-v010:' + p, i; for (i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return 'h' + (x >>> 0).toString(36); }
  function freshAdm() { return { code: '', modes: ['q'], min: E.ASSESS_MIN[0], err: '' }; }
  function nextId() { var n = 0; store.testers().forEach(function (t) { n = Math.max(n, +t.id.replace('tester', '') || 0); }); return 'tester' + (n + 1); }
  function modesEn(t) { return t.modes.map(function (m) { return modeEn(m, t.min); }).join(', '); }
  function runsOf(t) { return (t.state !== 'new' ? [{ key: t.code, dev: true }] : []).concat(t.imp.map(function (x) { return { key: x.key, imp: x }; })); }
  function countsKey(t) { var r = runsOf(t); if (!r.length) return ''; return r.some(function (x) { return x.key === t.counts; }) ? t.counts : r[0].key; }
  function runMeta(key) {   /* what the admin table and the report view say about one run */
    var code = String(key).split('#')[0], t = byCode(code); if (!t) return null;
    if (key === t.code) return t.state === 'new' ? null : { t: t, key: key, id: t.id, name: t.name, mode: t.mode, min: t.min, state: t.state, end: t.end, week: t.week, weeks: t.weeks, playMs: t.playMs, lastActive: t.lastActive };
    var x = t.imp.filter(function (i) { return i.key === key; })[0]; if (!x) return null;
    return { t: t, key: key, id: t.id, name: x.name, mode: x.mode, min: x.min, state: x.state, end: x.end, week: x.week, weeks: x.weeks, playMs: x.playMs, lastActive: x.lastActive, imp: true };
  }
  var EARLY_FROM10 = 5;
  function canOpen(m) { return m.state !== 'playing' || m.week >= EARLY_FROM10; }
  GATE10.pin = function () {
    var first = !store.pin();
    return '<div class="g10-card pin10">' + brand('Admin') + '<h2>' + (first ? 'Set an admin PIN' : 'Admin PIN') + '</h2>' +
      (first ? '<p class="small muted">This PIN opens the admin page on this device. 4 to 8 digits. It is kept on this device only.</p>' : '') +
      (store.ok ? '' : '<div class="note bad">Nothing can be kept on this device, the PIN included.</div>') +
      '<label class="g10-f"><span>PIN</span><input id="pin-a" class="g10-code" type="password" inputmode="numeric" autocomplete="off"></label>' +
      (first ? '<label class="g10-f"><span>PIN again</span><input id="pin-b" class="g10-code" type="password" inputmode="numeric" autocomplete="off"></label>' : '') +
      '<div class="lg-err" role="alert">' + esc(UI.pinErr || '') + '</div>' +
      '<button class="btn primary g10-go" data-act="pinGo">' + (first ? 'Set PIN and open' : 'Open') + '</button><button class="btn g10-go" data-act="lgBack">Back to login</button>' +
      (first ? '' : '<p class="small muted">Forgot it? Clearing this site\'s data in the browser removes the PIN, and with it the runs kept on this device.</p>') + '</div>';
  };
  U.ACT.lgAdmin = function () { UI.gate10 = 'pin'; UI.pinErr = ''; render(); var el = document.getElementById('pin-a'); if (el) el.focus(); };
  U.ACT.pinGo = function () {
    var a = document.getElementById('pin-a'), b = document.getElementById('pin-b'), p = a ? a.value : '', first = !store.pin();
    if (first) {
      if (!/^\d{4,8}$/.test(p)) { UI.pinErr = 'A PIN is 4 to 8 digits.'; render(); return; }
      if (!b || b.value !== p) { UI.pinErr = 'The two PINs do not match.'; render(); return; }
      store.setPin(pinHash(p));
    } else if (pinHash(p) !== store.pin()) { UI.pinErr = 'Wrong PIN.'; render(); return; }
    UI.pinErr = ''; UI.adm = freshAdm(); UI.gate10 = 'admin'; render();
  };
  U.gateKey10 = function (e) { if (UI.gate10 === 'pin' && (e.target.id === 'pin-a' || e.target.id === 'pin-b')) U.ACT.pinGo(); else if (UI.gate10 === 'admin' && e.target.id === 'at-code') U.ACT.admAdd(); };
  document.addEventListener('input', function (e) {
    var el = e.target; if (!el || UI.gate10 !== 'admin' || el.id !== 'at-code' || !UI.adm) return;
    var v = el.value.replace(/\D/g, '').slice(0, 4); if (v !== el.value) el.value = v; UI.adm.code = v;
  });
  function cell(label, html, cls) { return '<span class="at-c' + (cls ? ' ' + cls : '') + '" data-label="' + label + '">' + html + '</span>'; }
  function runActs(m) {
    var open = canOpen(m), early = m.state === 'playing';
    return '<button class="btn small" data-act="admOpen" data-key="' + m.key + '"' + (open ? '' : ' disabled data-tip="An early read opens from week ' + EARLY_FROM10 + '"') + '>' + (early ? 'Early read' : 'Open report') + '</button>' +
      '<button class="btn small" data-act="admPdf" data-key="' + m.key + '"' + (open ? '' : ' disabled') + '>' + ico(IC.pdf8, 14) + ' PDF</button>';
  }
  GATE10.admin = function () {
    var T = store.testers(), A = UI.adm || (UI.adm = freshAdm());
    var n = { play: 0, fin: 0, none: 0 }; T.forEach(function (t) { var c = runMeta(countsKey(t)), s = c ? c.state : 'new'; if (s === 'playing') n.play++; else if (s === 'new') n.none++; else n.fin++; });   /* a tester is counted by the run that counts, imported or not */
    var tiles = [['Testers', T.length], ['Playing now', n.play], ['Finished', n.fin], ['Not started', n.none]].map(function (x) { return '<div class="at-tile"><span>' + x[0] + '</span><b>' + x[1] + '</b></div>'; }).join('');
    var add = '<div class="card at-add"><div class="at-next"><span>Next tester</span><b>' + nextId() + '</b></div>' +
      '<label class="g10-f"><span>Code, 4 digits, not in use</span><input id="at-code" class="g10-code" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="4 digits" value="' + esc(A.code) + '"></label>' +
      '<div class="g10-f"><span>Modes they can play</span><div class="seg" role="group" aria-label="Modes they can play">' + ['q', 'y', 'a'].map(function (m) { return '<button data-act="admAddMode" data-v="' + m + '" aria-pressed="' + (A.modes.indexOf(m) >= 0) + '">' + (m === 'a' ? 'Assessment' : MODE_EN[m]) + '</button>'; }).join('') + '</div></div>' +
      (A.modes.indexOf('a') >= 0 ? '<div class="g10-f"><span>Assessment time</span><div class="seg" role="group" aria-label="Assessment time">' + E.ASSESS_MIN.map(function (m) { return '<button data-act="admAddMin" data-v="' + m + '" aria-pressed="' + (A.min === m) + '">' + m + ' minutes</button>'; }).join('') + '</div></div>' : '') +
      '<button class="btn primary" data-act="admAdd">' + ico(IC.userplus, 14) + ' Add tester</button><div class="lg-err" role="alert">' + esc(A.err || '') + '</div></div>';
    var rows = T.map(function (t) {
      var runs = runsOf(t), ck = countsKey(t), m = runMeta(t.code), flag = runs.length > 1 ? '<span class="pill warn flag10">' + runs.length + ' runs on this code</span>' : '';
      function mark(key) { return runs.length < 2 ? '' : key === ck ? '<span class="pill ok counts10">' + ico(IC.check, 12) + ' Counts</span>' : '<button class="btn small" data-act="admCounts" data-key="' + key + '">Mark as the one that counts</button>'; }
      var main = '<div class="at-main' + (m ? '' : ' idle') + '">' + cell('Tester', '<b>' + esc(t.id) + '</b>' + flag, 'at-id') + cell('Code', '<code>' + t.code + '</code>') +
        cell('Name they entered', m ? esc(t.name) : '<span class="muted">' + (t.imp.length ? 'No run on this device' : 'Not used yet' + (t.added ? ', added ' + esc(whenEn(t.added).toLowerCase()) : '')) + '</span>') +
        cell('Mode', esc(m ? modeEn(t.mode, t.min) : modesEn(t))) + cell('Status', esc(statusEn(t))) + cell('Weeks', m ? t.week + ' of ' + t.weeks : '0') + cell('Time played', durEn(m ? t.playMs : 0)) + cell('Last active', m ? esc(whenEn(t.lastActive)) : '') +
        '<span class="at-acts">' + (m ? mark(t.code) + runActs(m) + '<button class="btn small" data-act="admReset" data-code="' + t.code + '">Reset</button>'
          : '<button class="btn small" data-act="admModes" data-code="' + t.code + '">Change modes</button><button class="btn small" data-act="admRemove" data-code="' + t.code + '">Remove</button>') + '</span></div>';
      var imps = t.imp.map(function (x) {
        var im = runMeta(x.key);
        return '<div class="at-imp">' + cell('Run', '<b>Imported file</b>', 'at-id') + cell('Imported', esc(whenEn(x.at))) + cell('Name they entered', esc(x.name)) + cell('Mode', esc(modeEn(x.mode, x.min))) + cell('Status', esc(statusEn(x))) +
          cell('Weeks', x.week + ' of ' + x.weeks) + cell('Time played', durEn(x.playMs)) + cell('Last active', esc(whenEn(x.lastActive))) +
          '<span class="at-acts">' + mark(x.key) + runActs(im) + '<button class="btn small" data-act="admImpDel" data-key="' + x.key + '">Remove</button></span></div>';
      }).join('');
      return '<div class="at-r" data-code="' + t.code + '">' + main + imps + '</div>';
    }).join('');
    return '<div class="adm10"><div class="at-top">' + brand('Admin') + '<span class="pill ' + (store.ok ? 'ok' : 'bad') + '">' + (store.ok ? 'Results kept on this device' : 'Results are not kept on this device') + '</span><span class="top-gap"></span>' +
      '<label class="btn at-file">' + ico(IC.report8, 14) + ' Import a result file<input type="file" id="adm-file" accept=".json,application/json" data-chg="admImport"></label><button class="btn" data-act="admLock">Lock</button></div>' +
      '<div class="at-tiles">' + tiles + '</div>' + add +
      '<div class="at-list"><div class="at-head"><span>Tester</span><span>Code</span><span>Name they entered</span><span>Mode</span><span>Status</span><span>Weeks</span><span>Time played</span><span>Last active</span><span></span></div>' + rows + '</div>' +
      '<p class="small muted">One person per code. On this device, a second name on a code in use is refused until you press Reset. An early read opens from week ' + EARLY_FROM10 + ' and exports as PDF like a full report.</p>' +
      '<p class="small muted">Each device keeps its own runs. A result reaches this page from another device as a result file: the tester presses Send my result at the end, and you import the file here.</p></div>';
  };
  U.ACT.admLock = function () { toLogin(); };
  U.ACT.admAddMode = function (d) { var A = UI.adm, i = A.modes.indexOf(d.v); if (i >= 0) { if (A.modes.length > 1) A.modes.splice(i, 1); } else A.modes.push(d.v); A.modes.sort(function (a, b) { return 'qya'.indexOf(a) - 'qya'.indexOf(b); }); render(); };
  U.ACT.admAddMin = function (d) { UI.adm.min = +d.v; render(); };
  U.ACT.admAdd = function () {
    var A = UI.adm, el = document.getElementById('at-code'), code = el ? el.value : A.code; A.code = code;
    if (!/^\d{4}$/.test(code)) { A.err = 'A code needs 4 digits.'; render(); return; }
    if (byCode(code)) { A.err = 'That code is in use. Pick another.'; render(); return; }
    var t = newTester(+nextId().replace('tester', ''), code); t.modes = A.modes.slice(); t.min = A.min; t.added = Date.now();
    store.testers().push(t); store.saveTesters(); UI.adm = freshAdm(); toast(t.id + ' added with code ' + code); render();
  };
  U.dialogs.admModes = function (S, d) {
    var t = byCode(d.code); if (!t) return '';
    return dlg('Modes for ' + t.id, 'Code ' + t.code, '<div class="g10-f"><span>Modes they can play</span><div class="seg" role="group">' + ['q', 'y', 'a'].map(function (m) { return '<button data-act="admModeTog" data-v="' + m + '" aria-pressed="' + (d.modes.indexOf(m) >= 0) + '">' + (m === 'a' ? 'Assessment' : MODE_EN[m]) + '</button>'; }).join('') + '</div></div>' +
      (d.modes.indexOf('a') >= 0 ? '<div class="g10-f top8"><span>Assessment time</span><div class="seg" role="group">' + E.ASSESS_MIN.map(function (m) { return '<button data-act="admModeMin" data-v="' + m + '" aria-pressed="' + (d.min === m) + '">' + m + ' minutes</button>'; }).join('') + '</div></div>' : ''),
      '<button class="btn" data-act="closeDlg">Cancel</button><button class="btn primary" data-act="admModesDo">Save</button>');
  };
  U.ACT.admModes = function (d) { var t = byCode(d.code); if (!t || t.state !== 'new') return; UI.dlg = { type: 'admModes', code: t.code, modes: t.modes.slice(), min: t.min }; render(); };
  U.ACT.admModeTog = function (d) { var M = UI.dlg.modes, i = M.indexOf(d.v); if (i >= 0) { if (M.length > 1) M.splice(i, 1); } else M.push(d.v); M.sort(function (a, b) { return 'qya'.indexOf(a) - 'qya'.indexOf(b); }); render(); };
  U.ACT.admModeMin = function (d) { UI.dlg.min = +d.v; render(); };
  U.ACT.admModesDo = function () { var d = UI.dlg, t = d && byCode(d.code); if (t && t.state === 'new') { t.modes = d.modes.slice(); t.min = d.min; store.saveTesters(); } UI.dlg = null; render(); };
  U.dialogs.admReset = function (S, d) {
    var t = byCode(d.code); if (!t) return '';
    return dlg('Reset ' + t.id + '?', 'Code ' + t.code, '<p>This wipes the run ' + esc(t.name) + ' started on this device (' + esc(statusEn(t).toLowerCase()) + '). It cannot be brought back. The code is then free for a new name.</p>' + (t.imp.length ? '<p class="small muted">Imported files for this code stay.</p>' : ''),
      '<button class="btn" data-act="closeDlg">Keep it</button><button class="btn primary" data-act="admResetDo">Reset</button>');
  };
  U.ACT.admReset = function (d) { UI.dlg = { type: 'admReset', code: d.code }; render(); };
  U.ACT.admResetDo = function () {
    var t = UI.dlg && byCode(UI.dlg.code); UI.dlg = null; if (!t) { render(); return; }
    try { localStorage.removeItem('people-ops-v010-save-' + t.code); } catch (e) { /* nothing kept there */ }
    store.delRun(t.code).then(function () {
      t.name = ''; t.mode = ''; t.state = 'new'; t.end = ''; t.week = 0; t.weeks = 12; t.playMs = 0; t.startedAt = 0; t.lastActive = 0; t.seed = 0; if (t.counts === t.code) t.counts = '';
      store.saveTesters(); toast(t.id + ' is reset'); render();
    });
  };
  U.dialogs.admRemove = function (S, d) {
    var t = byCode(d.code); if (!t) return '';
    return dlg('Remove ' + t.id + '?', 'Code ' + t.code, '<p>The code stops working.' + (t.imp.length ? ' The ' + t.imp.length + ' imported file' + (t.imp.length === 1 ? '' : 's') + ' for it go too.' : '') + '</p>', '<button class="btn" data-act="closeDlg">Keep</button><button class="btn primary" data-act="admRemoveDo">Remove</button>');
  };
  U.ACT.admRemove = function (d) { var t = byCode(d.code); if (!t || t.state !== 'new') return; UI.dlg = { type: 'admRemove', code: d.code }; render(); };
  U.ACT.admRemoveDo = function () {
    var t = UI.dlg && byCode(UI.dlg.code), T = store.testers(); UI.dlg = null; if (!t || t.state !== 'new') { render(); return; }
    Promise.all(t.imp.map(function (x) { return store.delRun(x.key); })).then(function () { var i = T.indexOf(t); if (i >= 0) T.splice(i, 1); store.saveTesters(); render(); });
  };
  U.ACT.admCounts = function (d) { var m = runMeta(d.key); if (!m) return; m.t.counts = d.key; store.saveTesters(); render(); };
  U.ACT.admImpDel = function (d) { var m = runMeta(d.key); if (!m || !m.imp) return; store.delRun(d.key).then(function () { m.t.imp = m.t.imp.filter(function (x) { return x.key !== d.key; }); if (m.t.counts === d.key) m.t.counts = ''; store.saveTesters(); render(); }); };

  /* a result file from another device: checked hard, never trusted, never put over a run that is here */
  var NOT_FILE10 = 'This is not a People Ops v0.10 result file.';
  U.readResult10 = function (text) {
    var o; try { o = JSON.parse(text); } catch (e) { return null; }
    if (!o || typeof o !== 'object' || Array.isArray(o) || o.v !== 10 || o.kind !== 'people-ops-result') return null;
    var t = o.tester, r = o.run, S = r && r.state;
    if (!t || typeof t !== 'object' || !/^\d{4}$/.test(String(t.code == null ? '' : t.code))) return null;
    if (!S || typeof S !== 'object' || S.v !== 10 || typeof S.week !== 'number' || typeof S.seed !== 'number' || !S.people || !S.pos || !Array.isArray(S.order)) return null;
    try { E.report10(JSON.parse(JSON.stringify(S))); } catch (e) { return null; }   /* a file that cannot make a report is not a result */
    return o;
  };
  function importResult(o) {
    var f = o.tester, S = o.run.state, code = String(f.code), at = +o.run.at || 0, t = byCode(code), A = UI.adm;
    if (t && t.state !== 'new' && t.seed === S.seed) { toast('That run is already on this device.'); return Promise.resolve(false); }
    if (t && t.imp.some(function (x) { return x.seed === S.seed && x.at0 === at; })) { toast('That file is already imported.'); return Promise.resolve(false); }
    if (!t) {
      var id = /^tester\d{1,4}$/.test(String(f.id)) && !store.testers().some(function (x) { return x.id === f.id; }) ? f.id : nextId();
      t = fixTester({ id: id, code: code, modes: f.modes, min: f.min, name: '', mode: '', state: 'new', end: '', week: 0, weeks: 12, playMs: 0, startedAt: 0, lastActive: 0, added: Date.now(), imp: [], counts: '' });
      store.testers().push(t);
    }
    var x = sumRun({}, S); t.impN = (t.impN || 0) + 1;
    var rec = { key: code + '#' + t.impN, at: Date.now(), at0: at, seed: S.seed, name: cleanName(f.name) || 'No name', mode: S.assess ? 'a' : E.lenOf(S) === 52 ? 'y' : 'q', min: S.assess ? Math.round(+S.assess.min) || t.min : t.min,
      state: x.state, end: x.end === 'cash' ? 'cash' : '', week: Math.round(+x.week) || 0, weeks: Math.round(+x.weeks) || 12, playMs: Math.round(+x.playMs) || 0, lastActive: +f.lastActive || at };   /* a result file is someone else's data: every figure shown is forced to a number */
    return store.putRun(rec.key, { state: S, at: at }).then(function (kept) {
      t.imp.push(rec); store.saveTesters(); A.err = '';
      toast('Imported ' + t.id + (kept ? '' : ', but this device could not keep it'));
      return true;
    });
  }
  U.CHG.admImport = function (v, d, el) {
    var f = el.files && el.files[0], A = UI.adm; if (!f || !A) return;
    function bad() { A.err = NOT_FILE10; render(); }
    if (f.size > 12 * 1024 * 1024) { bad(); return; }
    var rd = new FileReader();
    rd.onerror = bad;
    rd.onload = function () { var o = U.readResult10(String(rd.result || '')); if (!o) { bad(); return; } A.err = ''; importResult(o).then(function () { render(); }, bad); };
    rd.readAsText(f);
  };

  /* one run, opened by the admin: the same report card, marked when the run is not finished */
  GATE10.view = function () {
    var V = UI.view10, S = U.state; if (!V || !S) return '';
    return '<div class="view10"><div class="v10-bar"><button class="btn" data-act="admBack">' + ico(IC.back, 14) + ' Testers</button><div class="v10-who"><b>' + esc(V.id) + ' · ' + esc(V.name) + '</b><span>' + esc(modeEn(V.mode, V.min)) + ' · ' + esc(V.status) + ' · ' + durEn(V.playMs) + (V.imp ? ' · Imported file' : '') + '</span></div>' +
      (V.early ? '<span class="pill warn early10">Early read, week ' + V.week + '</span>' : '') + '<span class="top-gap"></span><button class="btn" data-act="admPdf">' + ico(IC.pdf8, 14) + ' PDF</button></div>' +
      (V.early ? '<div class="note">This run is still going. The report covers what has been played so far and will change.</div>' : '') + U.reportCard10(S) + '</div>';
  };
  function loadRun(key) {
    var m = runMeta(key); if (!m || !canOpen(m)) return Promise.resolve(null);
    return store.getRun(key).then(function (o) {
      if (!o || !o.state || o.state.v !== 10) { toast('That run cannot be found on this device.'); return null; }
      return { state: o.state, V: { key: key, id: m.id, name: m.name, mode: m.mode, min: m.min, status: statusEn(m), playMs: m.playMs, week: m.week, early: m.state === 'playing', imp: !!m.imp } };
    });
  }
  function pdfOf(S, V) { U.savePdf8(S, 'people-ops-report-' + V.id + '-' + safeName(V.name) + (V.early ? '-early-read-week-' + V.week : '') + '.pdf', { early: V.early ? V.week : 0, who: V.id + ' ' + V.name }); }
  U.ACT.admOpen = function (d) { loadRun(d.key).then(function (r) { if (!r) { render(); return; } U.state = r.state; UI.view10 = r.V; UI.dlg = null; UI.gate10 = 'view'; render(); window.scrollTo(0, 0); }); };
  U.ACT.admBack = function () { U.state = null; UI.view10 = null; UI.dlg = null; UI.gate10 = 'admin'; render(); };
  U.ACT.admPdf = function (d) {
    if (UI.gate10 === 'view' && UI.view10 && !(d && d.key)) { pdfOf(U.state, UI.view10); return; }
    loadRun(d.key).then(function (r) { if (r) pdfOf(r.state, r.V); });
  };
  var rpPdf10 = U.ACT.rpPdf;
  U.ACT.rpPdf = function () { if (UI.gate10 === 'view') return U.ACT.admPdf({}); return rpPdf10.apply(this, arguments); };

})();
