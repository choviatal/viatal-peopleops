/* People Ops v0.12: the pitch page. It holds no game code: that comes from the server, to a signed-in admin only. */
(function () {
  'use strict';
  var root = document.getElementById('root');
  root.innerHTML = '<div class="gate10"><div class="g10-card"><div class="boot11">Loading...</div></div></div>';
  var s = document.createElement('script'); s.src = '/api/admin/pitch';
  s.onerror = function () {
    root.innerHTML = '<div class="gate10"><div class="g10-card"><h2>Pitch mode</h2><div class="lg-msg bad">Pitch mode opens from the admin page. Sign in there first.</div><a class="btn primary g10-go" href="/admin">Go to sign-in</a></div></div>';
  };
  document.body.appendChild(s);
})();
