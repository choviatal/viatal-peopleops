/* People Ops v0.11: the tester sign-in page. It holds no game: the game arrives from /api/play/game once the code is accepted. */
(function () {
  'use strict';
  var root = document.getElementById('root');
  var MODE_EN = { q: '12 weeks', y: '1 year', a: 'Assessment' };
  function modeEn(m, min) { return m === 'a' ? 'Assessment, ' + (min || 20) + ' minutes' : MODE_EN[m] || '12 weeks'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rand() { var a = new Uint8Array(18); crypto.getRandomValues(a); return btoa(String.fromCharCode.apply(null, a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function device() {
    try { var d = localStorage.getItem('po11-device'); if (!/^[A-Za-z0-9_-]{16,64}$/.test(d || '')) { d = rand(); localStorage.setItem('po11-device', d); } return d; }
    catch (e) { return window.__po11dev || (window.__po11dev = rand()); }
  }
  window.PO11_DEVICE = device;
  function api(path, body) {
    return fetch('/api/play/' + path, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-PO-Device': device() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; }); }, function () { return { ok: false, status: 0, error: 'No connection. Check your internet and try again.' }; });
  }
  var CONSENT = [['What', 'The name you type, every decision you make in the game, how you spend your time in it, and how long you play. Nothing else from your device.'],
    ['Who sees it', 'The person at VIATAL who invited you.'],
    ['What for', 'Testing the game. It is not a job assessment and is not used for any decision about you.'],
    ['Where', 'On VIATAL\'s playtest server, with the database in Singapore.'],
    ['How long', 'Until this test round ends, or until VIATAL deletes it. Ask the person who invited you to delete yours sooner.'],
    ['The game', 'The game is VIATAL\'s. Do not copy or share it.']];
  var L = { code: '', name: '', ok: false, mode: '', info: null, err: '', msg: '', msgKind: '', busy: false, taken: false };
  function ready() { return /^\d{6}$/.test(L.code) && !!L.name.trim() && L.ok && !!L.info && !L.busy; }
  function brand() { return '<div class="g10-brand"><span class="logo">P</span><div><b>People Ops</b><span>Playtest</span></div></div>'; }
  function modeHtml() {
    var I = L.info;
    if (!I) return '<span class="muted">Shows once your code is in</span>';
    if (I.modes.length < 2) return '<b>' + esc(modeEn(I.modes[0], I.min)) + '</b>';
    var m = I.modes.indexOf(L.mode) >= 0 ? L.mode : I.modes[0];
    return '<div class="seg" role="group" aria-label="You will play">' + I.modes.map(function (x) { return '<button type="button" data-mode="' + x + '" aria-pressed="' + (x === m) + '">' + esc(modeEn(x, I.min)) + '</button>'; }).join('') + '</div>';
  }
  function draw() {
    if (L.taken) {
      root.innerHTML = '<div class="gate10 lg-page"><div class="g10-card taken10">' + brand() + '<h2>This code is already in use</h2><div class="lg-msg bad">The name you typed does not match the name this code was started with. A code holds one person.</div>' +
        '<button class="btn g10-go" id="lg-back" type="button">Use another code</button><p class="small muted">Not you? Ask the person who invited you for your own code.</p></div></div>';
      return;
    }
    root.innerHTML = '<div class="gate10 lg-page"><form class="g10-card lg10" id="lg-form" autocomplete="off" novalidate>' + brand() +
      (L.msg ? '<div class="lg-msg ' + L.msgKind + '" role="status">' + esc(L.msg) + '</div>' : '') +
      '<label class="g10-f"><span>Enter your code</span><input id="lg-code" class="lg-code6" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" placeholder="6 digits" value="' + esc(L.code) + '"><small>6-digit code from your invite</small></label>' +
      '<label class="g10-f"><span>Your name</span><input id="lg-name" type="text" maxlength="60" autocomplete="name" value="' + esc(L.name) + '"><small>' + (L.info && L.info.claimed ? 'Type the name you started with.' : 'Your name stays with this code.') + '</small></label>' +
      '<div class="g10-f"><span>You will play</span><div id="lg-mode">' + modeHtml() + '</div></div>' +
      '<details class="lg-consent"><summary>What we record and who sees it</summary><dl>' + CONSENT.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl></details>' +
      '<label class="lg-tick"><input type="checkbox" id="lg-ok"' + (L.ok ? ' checked' : '') + '><span>I have read this and agree to take part.</span></label>' +
      '<div class="lg-err" role="alert">' + esc(L.err) + '</div>' +
      '<button class="btn primary g10-go" id="lg-go" type="submit"' + (ready() ? '' : ' disabled') + '>' + (L.busy ? 'Checking...' : L.info && L.info.resume ? 'Continue' : 'Start') + '</button>' +
      '<p class="small muted">One person per code. If you stop, the same code and name bring you back to your week.</p></form></div>';
  }
  function sync() { var b = document.getElementById('lg-go'); if (b) b.disabled = !ready(); }
  /* after a code check, only the parts that change are redrawn, so typing is never interrupted */
  function part() {
    var m = document.getElementById('lg-mode'), er = document.querySelector('.lg-err'), b = document.getElementById('lg-go'), hint = document.querySelector('#lg-name + small');
    if (!m) { draw(); return; }
    m.innerHTML = modeHtml(); er.textContent = L.err;
    if (hint) hint.textContent = L.info && L.info.claimed ? 'Type the name you started with.' : 'Your name stays with this code.';
    b.textContent = L.busy ? 'Checking...' : L.info && L.info.resume ? 'Continue' : 'Start'; sync();
  }
  function boot(p) {
    window.PO_SESSION = p;
    root.innerHTML = '<div class="gate10"><div class="g10-card"><div class="boot11">Loading the game...</div></div></div>';
    var s = document.createElement('script');
    s.src = '/api/play/game';
    s.onerror = function () { L.busy = false; L.err = 'The game could not load. Check your internet and try again.'; draw(); };
    document.body.appendChild(s);
  }
  window.PO11_LOGIN = function (msg, kind) { L = { code: '', name: '', ok: false, mode: '', info: null, err: '', msg: msg || '', msgKind: kind || '', busy: false, taken: false }; draw(); };
  function check() {
    var code = L.code; L.info = null; L.err = '';
    api('check', { code: code }).then(function (j) {
      if (code !== L.code) return;
      if (j.ok) { L.info = { modes: j.modes, min: j.min, claimed: j.claimed, resume: j.resume }; L.mode = j.modes[0]; }
      else L.err = j.error || 'No such code.';
      part();
    });
  }
  root.addEventListener('input', function (e) {
    var el = e.target;
    if (el.id === 'lg-code') { var v = el.value.replace(/\D/g, '').slice(0, 6); if (v !== el.value) el.value = v; if (v !== L.code) { L.code = v; L.info = null; L.err = ''; var m = document.getElementById('lg-mode'); if (m) m.innerHTML = modeHtml(); if (v.length === 6) check(); } }
    else if (el.id === 'lg-name') L.name = el.value;
    else if (el.id === 'lg-ok') L.ok = el.checked;
    sync();
  });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mode]'); if (b) { L.mode = b.getAttribute('data-mode'); var m = document.getElementById('lg-mode'); if (m) m.innerHTML = modeHtml(); return; }
    if (e.target.closest('#lg-back')) { window.PO11_LOGIN(); }
  });
  root.addEventListener('submit', function (e) {
    e.preventDefault(); if (!ready()) return;
    L.busy = true; L.err = ''; part();
    api('login', { code: L.code, name: L.name, mode: L.mode || undefined, consent: true, device: device() }).then(function (j) {
      L.busy = false;
      if (j.ok) { boot(j); return; }
      if (j.status === 409) { L.taken = true; draw(); return; }
      L.err = j.error || 'Could not sign in.'; part();
    });
  });
  /* coming back: the cookie may still hold a run */
  root.innerHTML = '<div class="gate10"><div class="g10-card"><div class="boot11">Loading...</div></div></div>';
  api('me').then(function (j) {
    if (j.ok) { boot(j); return; }
    if (j.status === 410 || j.status === 403 || j.status === 423) window.PO11_LOGIN(j.error, j.status === 410 ? 'ok' : 'bad');
    else window.PO11_LOGIN();
  });
})();
