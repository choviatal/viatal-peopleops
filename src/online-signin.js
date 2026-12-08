/* People Ops v0.11: the admin sign-in. Same as the viatal.co desk: passcode plus a 6-digit code from the authenticator app.
   It holds no admin code: that arrives from the server after sign-in. */
(function () {
  'use strict';
  var root = document.getElementById('root');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function api(path, body) {
    return fetch('/api/admin/' + path, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; }); }, function () { return { ok: false, status: 0, error: 'Network problem. Try again.' }; });
  }
  var F = { pass: '', code: '', busy: false, err: '' };
  function ok() { return !!F.pass && F.code.length === 6 && !F.busy; }
  function draw() {
    root.innerHTML = '<div class="gate10"><form class="g10-card" id="si-form" autocomplete="off" novalidate><h2>Sign in</h2>' +
      '<label class="g10-f"><span>Passcode</span><input id="si-pass" class="g10-code" type="password" inputmode="numeric" autocomplete="off" value="' + esc(F.pass) + '"></label>' +
      '<label class="g10-f"><span>Authenticator code</span><input id="si-code" class="g10-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6 digits from the app" value="' + esc(F.code) + '"></label>' +
      '<div class="lg-err" role="alert">' + esc(F.err) + '</div>' +
      '<button class="btn primary g10-go" id="si-go" type="submit"' + (ok() ? '' : ' disabled') + '>' + (F.busy ? 'Checking...' : 'Sign in') + '</button>' +
      '<p class="small muted">This device stays signed in for 12 hours.</p></form></div>';
    var p = document.getElementById('si-pass'); if (p && !F.pass) p.focus();
  }
  function boot() {
    root.innerHTML = '<div class="gate10"><div class="g10-card"><div class="boot11">Loading...</div></div></div>';
    var s = document.createElement('script'); s.src = '/api/admin/app';
    s.onerror = function () { F.err = 'Could not load. Try again.'; draw(); };
    document.body.appendChild(s);
  }
  window.PO11_SIGNIN = function () { F = { pass: '', code: '', busy: false, err: '' }; draw(); };
  root.addEventListener('input', function (e) {
    var el = e.target;
    if (el.id === 'si-pass') { el.value = el.value.replace(/\s/g, ''); F.pass = el.value; }
    if (el.id === 'si-code') { var v = el.value.replace(/\D/g, '').slice(0, 6); if (v !== el.value) el.value = v; F.code = v; }
    var b = document.getElementById('si-go'); if (b) b.disabled = !ok();
  });
  root.addEventListener('submit', function (e) {
    e.preventDefault(); if (!ok()) return;
    F.busy = true; F.err = ''; var b = document.getElementById('si-go'); b.disabled = true; b.textContent = 'Checking...';
    api('login', { passcode: F.pass, code: F.code }).then(function (j) {
      F.busy = false;
      if (j.ok) { F.pass = ''; F.code = ''; boot(); return; }
      F.err = j.error || 'Could not sign in.'; F.code = ''; draw();
      var c = document.getElementById('si-code'); if (c && F.pass) c.focus();
    });
  });
  root.innerHTML = '<div class="gate10"><div class="g10-card"><div class="boot11">Loading...</div></div></div>';
  api('me').then(function (j) { if (j.ok) boot(); else draw(); });
})();
