"""v0.6 note 9, delivery: inside the claude.ai artifact frame a page cannot start a download itself.
There the CSV goes through the platform's downloads capability (the viewer confirms); a local copy of the file
still downloads directly. 'As text' gets a Copy button."""
from patchlib import rep, done
rep('ui-v6.js', "  U.ACT.jrCsv = function () {\n    var S = U.state, name = 'people-ops-decisions-week-' + S.week + '.csv';\n    try {",
"""  /* in the artifact frame, files go through the platform (claude.use('downloads')); a local file downloads directly */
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
    try {""", tag='framed download')
rep('ui-v6.js', """<div class="jr-dl"><button class="btn small" data-act="jrCsv"' + (J.length ? '' : ' disabled') + '>Download CSV</button>""",
    """<div class="jr-dl">' + (U.canDownload() ? '<button class="btn small" data-act="jrCsv"' + (J.length ? '' : ' disabled') + '>Download CSV</button>' : '') + '""", tag='hide when no downloads')
rep('ui-v6.js', """'<button class="btn" data-act="jrSelect">Select all</button><button class="btn primary" data-act="closeDlg">Done</button>'""",
    """'<button class="btn" data-act="jrCopy">Copy</button><button class="btn" data-act="jrSelect">Select all</button><button class="btn primary" data-act="closeDlg">Done</button>'""", tag='copy button')
rep('ui-v6.js', "  U.ACT.jrSelect = function () {",
    """  U.ACT.jrCopy = function () {
    var txt = U.journalCsv(U.state).replace(/^\\ufeff/, '');
    try { navigator.clipboard.writeText(txt).then(function () { toast('Copied. Paste it into a spreadsheet.'); }, function () { U.ACT.jrSelect(); toast('Select all is done: press Ctrl+C or Cmd+C'); }); }
    catch (e) { U.ACT.jrSelect(); toast('Select all is done: press Ctrl+C or Cmd+C'); }
  };
  U.ACT.jrSelect = function () {""", tag='copy act')
done()
