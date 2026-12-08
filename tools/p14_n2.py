"""v0.6 note 2: the block you click is selected; Ctrl+C copies it and you paste by clicking free blocks; Esc stops."""
from patchlib import rep, after, before, region, done

before('ui-v6.js', "  /*V6-UI*/", r"""  /* ---------- Note 2: Ctrl+C copies the block you picked; you paste by clicking free blocks; Esc stops ---------- */
  var NO_COPY6 = { interview: 1, fix: 1, paycheck: 1, prep: 1, pay: 1, retain: 1, probation: 1, grieve: 1, event: 1, mand: 1, cont: 1, heads: 1 };
  U.canCopyBlock = function (b) { return !!b && !NO_COPY6[b.t]; };
  var slot0 = U.ACT.slot;
  U.ACT.slot = function (d) { var S = U.state, i = +d.i; if (!UI.place) UI.calSel = S.cal[i] && i >= E.minIndex(S) ? E.headOf(S, i) : null; slot0(d); };
  function copySel() {
    var S = U.state, i = UI.dlg && UI.dlg.type === 'block' ? UI.dlg.i : UI.calSel, b = i != null ? S.cal[i] : null;
    if (!b || UI.place) return false;
    if (!U.canCopyBlock(b)) { toast('This kind of block cannot be copied'); return true; }
    var c = JSON.parse(JSON.stringify(b)); delete c.series; delete c.span; delete c.rep;
    UI.dlg = null; U.startPlace(c, null, 99); UI.place.copy = true; render();
    return true;
  }
  U.copySel = copySel;
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!UI.place && !UI.dlg && UI.calSel != null) { UI.calSel = null; render(); } return; }
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || String(e.key).toLowerCase() !== 'c') return;
    if (UI.tab !== 'calendar' || UI.running) return;
    var t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (window.getSelection && String(window.getSelection())) return;
    if (copySel()) e.preventDefault();
  });
  var afterRender0 = U.afterRender;
  U.afterRender = function () {
    if (afterRender0) afterRender0();
    var S = U.state; if (!S) return;
    if (UI.calSel != null && (!S.cal[UI.calSel] || UI.tab !== 'calendar')) UI.calSel = null;
    if (UI.calSel != null && !UI.place) document.querySelectorAll('.cal-grid [data-act=slot][data-i="' + UI.calSel + '"]').forEach(function (el) { el.classList.add('ksel'); });
  };

""", tag='n2 ui')

rep('ui-v5.js', """'<div class="place-bar"><div><b>' + (moving ? 'Moving: ' : 'Placing: ') + esc(pds.label) + (P.left > 1 ? ' (' + P.left + ' to place)' : '') + '</b><span>' + U.cal.placeHint(S, P) + '</span></div><button class="btn small" data-act="placeCancel">Cancel</button></div>';""",
    """'<div class="place-bar' + (P.copy ? ' copy' : '') + '"><div><b>' + (moving ? 'Moving: ' : P.copy ? 'Copying: ' : 'Placing: ') + esc(pds.label) + (!P.copy && P.left > 1 ? ' (' + P.left + ' to place)' : '') + '</b><span>' + (P.copy ? 'Click every free block where it should go. Esc when you are done. ' : '') + U.cal.placeHint(S, P) + '</span></div><button class="btn small" data-act="placeCancel">' + (P.copy ? 'Done' : 'Cancel') + '</button></div>';""", tag='place bar')
rep('ui-cal.js', """(NO_COPY[b.t] ? '' : '<button class="btn" data-act="blockCopy" data-i="' + d.i + '" data-ic="copy">Copy</button>')""",
    """(NO_COPY[b.t] ? '' : '<button class="btn" data-act="blockCopy" data-i="' + d.i + '" data-ic="copy" data-tip="One copy. Ctrl+C copies it as often as you like.">Copy</button>')""", tag='copy tip')
done()
