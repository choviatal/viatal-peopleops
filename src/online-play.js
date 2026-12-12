/* People Ops v0.11 online: the tester's game. Saves to the server, keeps a copy on the device until the server has it,
   keeps one device at a time, and hides Results until the run ends. Loaded only after sign-in, from /api/play/game. */
(function () {
  'use strict';
  var E = window.PO, U = window.PO_UI, UI = U.UI, IC = U.IC, h = U.h;
  var esc = h.esc, ico = h.ico, dlg = h.dlg, toast = h.toast, O = U.online11;
  var P = window.PO_SESSION; if (!P || !P.run) return;
  var LIC = '__PO_LIC__';
  var RUN = P.run, LK = 'po11-run-' + RUN.id;
  function device() { return window.PO11_DEVICE ? window.PO11_DEVICE() : 'nodevice-0000000000'; }
  function api(path, body) {
    return fetch('/api/play/' + path, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-PO-Device': device() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; }); }, function () { return { ok: false, status: 0 }; });
  }

  /* ---------- saving: a copy on the device after every change; the server at the end of every week, at the end of the run and when the page is hidden ---------- */
  var SV = { rev: RUN.rev || 0, sent: RUN.rev || 0, week: -1, busy: false, again: false, failing: false, stopped: false, timer: null };
  U.sync11 = SV;
  function keepLocal(S) { try { localStorage.setItem(LK, JSON.stringify({ rev: SV.rev, run: RUN.id, state: S })); } catch (e) { /* no room on the device: the server copy still lands */ } }
  function dropLocal() { try { localStorage.removeItem(LK); } catch (e) { /* nothing kept */ } }
  function ended(S) { return !!(S.over || (S.assess && S.assess.end)); }
  function push() {
    var S = U.state; if (!S || SV.stopped) return Promise.resolve(false);
    if (SV.busy) { SV.again = true; return Promise.resolve(false); }
    if (SV.sent >= SV.rev) return Promise.resolve(true);
    SV.busy = true;
    var rev = SV.rev, wk = S.week, body;
    try { body = { run: RUN.id, rev: rev, state: JSON.stringify(S), lic: LIC, sum: O.summary(S) }; } catch (e) { SV.busy = false; return Promise.resolve(false); }
    return api('save', body).then(function (j) {
      SV.busy = false;
      if (j.ok) {
        SV.sent = Math.max(SV.sent, j.stale ? rev : j.rev); SV.week = wk; var was = SV.failing; SV.failing = false;
        if (SV.sent >= SV.rev) { dropLocal(); clearTimeout(SV.timer); }
        if (was) render();
        if (SV.again) { SV.again = false; return push(); }
        return true;
      }
      if (j.status === 423) return stop('other');
      if (j.status === 410) { SV.sent = SV.rev; dropLocal(); return true; }
      if (j.status === 401 || j.status === 403) return stop('signed', j.error);
      SV.failing = true; render(); retry(); return false;
    });
  }
  function retry() { clearTimeout(SV.timer); SV.timer = setTimeout(push, 15000); }
  U.flush11 = push;
  U.save10 = function () {
    var S = U.state; if (!S || SV.stopped) return true;
    SV.rev++; keepLocal(S);
    if (S.week !== SV.week || ended(S) || SV.failing) push();
    else { clearTimeout(SV.timer); SV.timer = setTimeout(push, 60000); }
    return true;
  };
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') push(); else beat(); });
  window.addEventListener('pagehide', function () { push(); });

  /* ---------- one device at a time ---------- */
  function beat() {
    if (SV.stopped || document.visibilityState === 'hidden') return;
    api('beat', { device: device() }).then(function (j) {
      if (j.status === 423) stop('other');
      else if (j.status === 401 || j.status === 403) stop('signed', j.error);
      else if (j.ok && SV.failing) push();
    });
  }
  setInterval(beat, 30000);
  function stop(why, msg) {
    SV.stopped = true; UI.running = false; UI.auto = false; clearTimeout(UI.timer); clearTimeout(SV.timer);
    UI.stop11 = why === 'other' ? 'This code is now open on another device, so play has stopped here. What you did here is kept on this device and goes up when you come back.' : (msg || 'Your sign-in has ended. Sign in again with your code.');
    render(); return false;
  }

  /* ---------- the screen: who is signed in, the save mark, no New game, no save points ---------- */
  U.saveBox = null;
  var shell11 = U.shell;
  U.shell = function () {
    var out = shell11.apply(this, arguments), me = UI.me10 || {};
    var mark = SV.failing ? '<span class="sync11" data-tip="Not saved to the server yet. It is kept on this device and will go up by itself.">' + ico(IC.warn, 13) + ' Not saved yet</span>' : '';
    out = out.replace(/(<div class="org-pick"><b>[^<]*<\/b>)/, '$1<span class="me10">' + esc(me.name) + '</span>' + mark);
    out = out.replace(/<button class="side-item" data-act="newAsk" data-tip="New game" aria-label="New game">[\s\S]*?<\/button>/, '<button class="side-item" data-act="me11" data-tip="Sign out" aria-label="Sign out">' + ico(IC.user || IC.one, 20) + '</button>');
    out = out.replace(/<button class="btn primary" data-act="newDo">New game<\/button>/g, '<button class="btn primary" data-act="me11">Sign out</button>');
    if (UI.stop11) out += '<div class="stop11"><div class="g10-card"><h2>Play has stopped here</h2><div class="lg-msg bad">' + esc(UI.stop11) + '</div><button class="btn primary g10-go" data-act="out11">Back to sign-in</button></div></div>';
    return out;
  };
  var more11 = U.dialogs.more;
  U.dialogs.more = function (S, d) {
    return more11.apply(this, arguments).replace(/<button class="side-item" style="color:var\(--ink\)" data-act="saveMenu">[\s\S]*?<\/button>/, '')
      .replace(/<button class="side-item" style="color:var\(--ink\)" data-act="newAsk">[\s\S]*?<\/button>/, '<button class="side-item" style="color:var(--ink)" data-act="me11">' + ico(IC.user || IC.one) + '<span>Sign out</span></button>');
  };
  ['saveMenu', 'saveGame', 'saveLoad', 'saveLoadAsk', 'saveDel', 'saveDelAsk'].forEach(function (k) { U.ACT[k] = function () { toast('Save points are off in the playtest. Your game is saved for you.'); }; });
  U.ACT.newDo = U.ACT.newAsk = function () { U.ACT.me11(); };
  U.dialogs.me11 = function () {
    return dlg(esc((UI.me10 || {}).name || ''), '', '<p>Your game is saved for you at the end of every week. The same code and name bring you back to where you were.</p>' + (SV.failing ? '<div class="lg-msg bad">The last save has not reached the server yet. If you sign out now, it waits on this device until you come back here.</div>' : ''),
      '<button class="btn" data-act="closeDlg">Keep playing</button><button class="btn primary" data-act="out11">Sign out</button>');
  };
  U.ACT.me11 = function () { UI.bell = false; UI.dlg = { type: 'me11' }; render(); };
  U.ACT.out11 = function () {
    UI.running = false; clearTimeout(UI.timer);
    var go = function () { api('logout', { device: device() }).then(function () { location.reload(); }); };
    if (SV.stopped) { location.reload(); return; }
    push().then(go, go);
  };

  /* ---------- Results open only when the run has ended ---------- */
  var results11 = U.views.results;
  U.views.results = function (S) {
    if (!ended(S)) {
      return '<div class="page"><h1>Results</h1><div class="card lock10">' + ico(IC.shield, 22) + '<div><b>Your results open at the end</b><p class="small muted">' +
        (S.assess ? 'They open when you finish week ' + E.lenOf(S) + ' or when the clock runs out.' : 'They open when you finish week ' + E.lenOf(S) + ', or when the run ends.') + ' Until then, play it the way you would run it.</p></div></div></div>';
    }
    var saved = SV.sent >= SV.rev;
    return results11(S).replace('<h1>Results</h1>', '<h1>Results</h1><div class="card send10">' + ico(IC.check, 20) + '<div><b>' + (saved ? 'Your run is finished and saved' : 'Your run is finished. Saving...') + '</b><p class="small muted">The person who invited you sees this result. Once you leave this page, this code no longer signs in.</p></div></div>');
  };

  /* ---------- start or resume ---------- */
  function render() { U.render(); }
  function enter(S) {
    UI.me10 = { id: '', code: '', name: P.tester.name };
    UI.running = false; UI.auto = false; clearTimeout(UI.timer); UI.run = null; UI.bell = false; UI.navMin = true;
    UI.sel = null; UI.dirSel = null; UI.place = null; UI.fitted = false; UI.hubLoc = 'hq'; UI.calSel = null; UI.gate10 = null;
    U.state = S; U.go('dashboard');
  }
  var S = null, local = null;
  try { local = JSON.parse(localStorage.getItem(LK) || 'null'); } catch (e) { local = null; }
  if (local && local.run === RUN.id && local.rev > (RUN.rev || 0) && local.state && local.state.v === 10) { S = local.state; SV.rev = local.rev; }
  else if (RUN.state) { try { S = JSON.parse(RUN.state); } catch (e) { S = null; } }
  if (S && !S.over && E.migrate13) E.migrate13(S);   /* v0.13: an unfinished run from an earlier build gets the new hidden values; a finished run is left as it is */
  if (S) {
    enter(S); UI.dlg = !S.objective ? { type: 'objective' } : null;
    var A = S.assess; if (A && S.objective && !A.end) A.opens = (A.opens || 0) + 1;   /* a page closed and opened again is noted, as in v0.8 */
    SV.week = SV.rev > (RUN.rev || 0) ? -1 : S.week;
    render(); if (SV.rev > SV.sent) push();
  } else {
    S = E.newGame();
    if (RUN.mode === 'a') E.setAssess(S, RUN.min || 20); else { E.setAssess(S, 0); E.setLength(S, RUN.mode === 'y' ? 52 : 12); }
    S.lenSet = true; S.run11 = { n: RUN.n, before: RUN.before }; S.lic11 = LIC;   /* the saved game carries whose copy played it */
    S.start11 = { cash: Math.round(S.cash), coh: Math.round(E.summary(S).coh) };
    enter(S); UI.dlg = { type: 'tut', page: 0, first: true };
    SV.rev = Math.max(SV.rev, 0) + 1; keepLocal(S); render(); push();
  }
})();
