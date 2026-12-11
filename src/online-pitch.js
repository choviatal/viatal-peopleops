/* People Ops v0.12 (Build 8): pitch mode. Sent only to a signed-in admin, from /api/admin/pitch.
   A ready-made company at week 6: weeks 1 to 5 are really played, on a fixed seed, by the test suite's own "sensible" player,
   so the log, the series and the decisions behind the report are real. From there a prospect plays on, week after week, and can open the report at any time.
   Nothing is saved or recorded: no server call, no tester code, nothing kept on the device. Closing the tab throws the run away. */
(function () {
  'use strict';
  var E = window.PO, D = window.PO_DATA, U = window.PO_UI, UI = U.UI, IC = U.IC, h = U.h, B = window.PO_BOTS;
  var esc = h.esc, ico = h.ico, toast = h.toast;
  var LIC = '__PO_LIC__', SEED = 20261308, OBJECTIVE = 'people', FROM_WEEK = 6;
  function render() { U.render(); }
  U.PITCH12 = { seed: SEED, week: FROM_WEEK, lic: LIC, writes: 0 };

  function play() {
    var S = E.newGame(SEED), guard = 0;
    E.setAssess(S, 0); E.setLength(S, 52); S.lenSet = true; E.setObjective(S, OBJECTIVE);
    S.commit9 = { at: 0 }; S.pitch12 = 1; S.lic11 = LIC;
    while (!S.over && S.week < FROM_WEEK && guard++ < 80) {
      B.sensible(S);
      if (S.week === 2 && !E.up(S, 'it1', 'hq') && !E.canBuy(S, 'it1').err) E.buyUpgrade(S, 'it1');   /* one upgrade done: Basic IT, in week 2 */
      var w = S.week, g = 0;
      while (!S.over && S.week === w && g++ < 12) { var r = E.runDay(S); if (r.pending) { var it = S.inbox.filter(function (x) { return x.id === r.pending; })[0]; if (it) E.respondEvent(S, it.id, 'attend'); } }
    }
    return S;
  }

  /* nothing is saved: not on the device, not on the server */
  U.save10 = function () { return true; };
  U.saveBox = null;
  ['saveMenu', 'saveGame', 'saveLoad', 'saveLoadAsk', 'saveDel', 'saveDelAsk'].forEach(function (k) { U.ACT[k] = function () { toast('Nothing is saved in pitch mode.'); }; });
  IC.exit12 = '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 16l-4-4 4-4M6 12h10"/>';
  U.ACT.newDo = U.ACT.newAsk = function () { UI.bell = false; UI.dlg = { type: 'pitch12' }; render(); };
  U.dialogs.pitch12 = function () {
    return h.dlg('Pitch mode', 'A ready-made company at week ' + FROM_WEEK, '<p>Weeks 1 to ' + (FROM_WEEK - 1) + ' were played for you. Play on from here and open the report whenever you like. Nothing is saved: closing this tab throws the run away.</p>',
      '<button class="btn" data-act="closeDlg">Keep playing</button><button class="btn" data-act="pitchAgain">Start again at week ' + FROM_WEEK + '</button><button class="btn primary" data-act="pitchExit">Exit pitch mode</button>');
  };
  U.ACT.pitchAgain = function () { location.reload(); };
  U.ACT.tutSkip = function () { UI.dlg = null; render(); };   /* the tutorial can still be opened; closing it keeps nothing on the device */
  U.ACT.pitchExit = function () { location.href = '/admin'; };

  var shell = U.shell;
  U.shell = function () {
    var out = shell.apply(this, arguments);
    out = out.replace(/(<div class="org-pick"><b>[^<]*<\/b>)/, '$1<span class="me10">Pitch mode</span>');
    out = out.replace(/<button class="side-item" data-act="newAsk" data-tip="New game" aria-label="New game">[\s\S]*?<\/button>/, '<button class="side-item" data-act="pitchExit" data-tip="Exit pitch mode" aria-label="Exit pitch mode">' + ico(IC.exit12, 20) + '</button>');
    out = out.replace(/<button class="btn primary" data-act="newDo">New game<\/button>/g, '<button class="btn primary" data-act="pitchAgain">Start again at week ' + FROM_WEEK + '</button>');
    return out + '<div class="pitch12" role="note">Pitch mode</div>';
  };
  var more = U.dialogs.more;
  U.dialogs.more = function () {
    return more.apply(this, arguments).replace(/<button class="side-item" style="color:var\(--ink\)" data-act="saveMenu">[\s\S]*?<\/button>/, '')
      .replace(/<button class="side-item" style="color:var\(--ink\)" data-act="newAsk">[\s\S]*?<\/button>/, '<button class="side-item" style="color:var(--ink)" data-act="pitchExit">' + ico(IC.exit12) + '<span>Exit pitch mode</span></button>');
  };

  /* the report opens at any time, as a player sees it, and says it is a pitch: on the page and on every page of the PDF */
  var results = U.views.results;
  U.views.results = function (S) { return results(S).replace('<h1>Results</h1>', '<h1>Results <span class="pill mixed pitchp12">Pitch mode</span></h1>'); };
  U.ACT.rpPdf = function () {
    var S = U.state, R = E.report8(S);
    U.savePdf8(S, 'people-ops-pitch-report-week-' + R.lastW + '.pdf', { early: R.level === 'early' ? R.lastW : 0, who: 'Pitch mode' });
  };

  var S = play();
  UI.running = false; UI.auto = false; clearTimeout(UI.timer); UI.run = null; UI.bell = false; UI.navMin = true; UI.dlg = null;
  UI.sel = null; UI.dirSel = null; UI.place = null; UI.fitted = false; UI.hubLoc = 'hq'; UI.calSel = null; UI.gate10 = null;
  U.state = S; U.go('dashboard'); render();
})();
