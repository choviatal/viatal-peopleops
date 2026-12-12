/* People Ops v0.12 (Build 8): pages pop up over the office, and the week runs in the office.
   Desktop: a page is a window over the dimmed office. Phone: a page is full screen and the office is not there at all while it is open.
   Closing a page (X, Esc, a click on the office around it) shows the whole office; the menu and the top bar stay. */
(function () {
  'use strict';
  var E = window.PO, D = window.PO_DATA, U = window.PO_UI, UI = U.UI, IC = U.IC, h = U.h, O = window.PO_OFFICE;
  var esc = h.esc, ico = h.ico;
  function render() { U.render(); }
  function phone() { return O && O.phone ? O.phone() : h.small(); }
  IC.fit12 = '<path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/><rect x="9" y="9" width="6" height="6" rx="1"/>';
  UI.open12 = true;

  /* any move to a page opens it: every part of the game that changes page goes through history.replaceState (U.go) */
  var quiet = 0, replace0 = history.replaceState;
  history.replaceState = function (a, b, url) { if (!quiet && typeof url === 'string' && url.charAt(0) === '#') { if (!UI.open12) UI.just12 = true; UI.open12 = true; } return replace0.apply(history, arguments); };
  function running(S) { return !!(UI.running && S && !S.over); }

  var shell12 = U.shell;
  U.shell = function () {
    var S = U.state; if (!S || UI.gate10) return shell12.apply(this, arguments);
    var run = running(S), closed = run || !UI.open12, keep = UI.tab, out;
    /* a closed page is not drawn at all: nothing of it runs behind the office */
    if (closed) { UI.tab = 'none12'; U.views.none12 = U.views.none12 || function () { return ''; }; }
    try { out = shell12.apply(this, arguments); } finally { UI.tab = keep; }
    var from = out.indexOf('<nav class="subnav"'), c0 = out.indexOf('<div class="content">'), end = out.indexOf('</div></div><nav class="bottom">');
    if (c0 < 0 || end < 0) return out;
    if (from < 0 || from > c0) from = c0;
    var page = out.slice(from, end + 6), win = '';
    if (!closed) win = (phone() ? '' : '<button class="dim12" data-act="pageClose" aria-label="Close the page: back to the office"></button>') +
      '<section class="win12' + (UI.just12 ? ' in12' : '') + '" aria-label="Page">' + page + '</section>' +
      /* the close button stands beside the window, not inside it: the window animates in, and a fixed button inside an animated box is measured from that box */
      '<button class="x12" data-act="pageClose" data-tip="Back to the office" aria-label="Close: back to the office">' + h.X + '</button>';
    UI.just12 = false;
    var extra = '';
    if (closed) {
      var mid = S.phase === 'run' && UI.run && !UI.run.done;
      if (run || mid) extra += strip(S, run);
      if (UI.run && U.runPanel) extra += '<div class="dock12' + (run ? ' on' : '') + '">' + U.runPanel(S) + '</div>';
      if (!run && O && !O.failed && !window.PO_OFFICE_OFF) extra += '<button class="fit12" data-act="officeFit" data-tip="Show the whole office" aria-label="Show the whole office">' + ico(IC.fit12, 18) + '</button>';
    }
    out = out.slice(0, from) + win + extra + out.slice(end + 6);
    return out.replace('<div class="app min v5">', '<div class="app min v5 v12 ' + (closed ? 'closed12' : 'open12') + (run ? ' run12' : '') + '">');
  };
  function strip(S, run) {
    var day = S.phase === 'run' ? Math.min(5, S.day) : 0;
    var days = D.DAYS.map(function (d, i) { return '<i class="' + (i < day ? 'done' : i === day && S.phase === 'run' ? 'now' : '') + '">' + d + '</i>'; }).join('');
    return '<div class="strip12" role="status" aria-label="Week ' + S.week + ', ' + (D.DAYS[Math.min(4, day)] || '') + '"><span class="wk">Week ' + S.week + '</span><span class="dy">' + days + '</span>' +
      (run ? '<button class="sb12" data-act="pause" data-tip="Pause" aria-label="Pause">' + ico(IC.pause, 16) + '</button><span class="spdsw" role="radiogroup" aria-label="Speed" data-v="' + UI.speed + '" data-tip="Speed">' + [1, 2, 4].map(function (v) { return '<button role="radio" data-act="speed" data-v="' + v + '" aria-checked="' + (UI.speed === v) + '" aria-label="Speed ' + v + ' times">' + v + '×</button>'; }).join('') + '<i aria-hidden="true"></i></span><button class="sb12 spd12" data-act="speedNext" data-tip="Speed. Tap to change." aria-label="Speed ' + UI.speed + ' times">' + UI.speed + '×</button>' : '<span class="small muted">Paused</span>') +
      '<span class="bar"><i style="width:' + (day / 5 * 100) + '%"></i></span></div>';
  }

  /* ---------- open, close, run ---------- */
  U.ACT.pageClose = function () { if (UI.dlg || !UI.open12) return; UI.open12 = false; UI.bell = false; UI.place = null; UI.pick = null; render(); };
  U.ACT.officeFit = function () { if (O && O.fit) O.fit(); };
  /* Pause and speed on the week strip act on the press, not on the release: while a week runs the screen is drawn again every tick,
     and a button that is replaced between press and release would never see its click */
  var pressed12 = 0;
  document.addEventListener('pointerdown', function (e) {
    var el = e.target.closest ? e.target.closest('.strip12 [data-act]') : null; if (!el || e.button > 0) return;
    var f = U.ACT[el.getAttribute('data-act')]; if (!f) return;
    pressed12 = Date.now(); e.preventDefault(); f(el.dataset, el, e);
  }, true);
  document.addEventListener('click', function (e) {
    if (Date.now() - pressed12 < 700 && e.target.closest && e.target.closest('.strip12 [data-act]')) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  var run12 = U.ACT.run;
  U.ACT.run = function () {
    quiet++; try { run12.apply(this, arguments); } finally { quiet--; }
    if (UI.running) { UI.open12 = false; render(); }
  };
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !U.state || UI.gate10) return;
    if (UI.dlg || UI.place || UI.pick || UI.bell || UI.calSel != null || UI.running || !UI.open12) return;
    var t = e.target && e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
    U.ACT.pageClose();
  }, true);
  var mount12 = U.mountOrg;
  U.mountOrg = function () { if (!UI.open12 || running(U.state)) return; return mount12 && mount12.apply(this, arguments); };

  /* ---------- the office follows what is on screen ---------- */
  var after12 = U.afterRender;
  U.afterRender = function () { if (after12) after12.apply(this, arguments); office(); };
  function office() {
    var S = U.state; if (!O || !S || UI.gate10 || window.PO_OFFICE_OFF) return;
    var run = running(S), open = UI.open12 && !run, ph = phone();
    if (ph && open) { O.remove(); return; }                           /* phone with a page open: no canvas, no loop */
    O.sync(S); if (!O.ok) return;
    O.speed = UI.speed || 1;                                           /* v0.13.1: people move at the game's speed */
    O.cap = open ? 20 : 60;                                            /* a page open on a desktop: the office keeps living, at a lower frame rate */
    var dock = !open && UI.run;
    if (ph) O.setPad(8, run ? 70 : 64, 8, (run ? 12 : 72) + (dock ? Math.round(window.innerHeight * 0.4) : 0));
    else O.setPad(run ? 24 : 84, run ? 76 : 76, dock ? 380 : 24, 24);
    O.start();
  }
  if (O) O.nameOf = function (pid) { var S = U.state, p = S && S.people[pid]; return p ? (E.isMe(S, p) ? 'You' : p.name) : ''; };
  if (O) O.onPerson = function (pid) { var S = U.state; if (!S || running(S) || pid === 'ceo' || !S.people[pid]) return; UI.open12 = true; UI.just12 = true; U.ACT.seePerson({ id: pid }); };
  window.addEventListener('resize', function () { if (U.state && !UI.gate10) { var p = phone(); if (p !== UI.ph12) { UI.ph12 = p; render(); } } });
  UI.ph12 = phone();
})();
