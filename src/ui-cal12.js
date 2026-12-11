/* People Ops v0.12 (Build 8): the Calendar gets an action palette to drag from, and three bars for how the week splits.
   Drag an action over the week: a ghost block shows on the slot under the pointer, slots that cannot take it show the usual "no" state,
   a two-slot action shows both slots. Dropping opens the usual booking flow beside the slot, with the time filled in. On a phone you tap, as before. */
(function () {
  'use strict';
  var E = window.PO, D = window.PO_DATA, U = window.PO_UI, UI = U.UI, IC = U.IC, h = U.h, O = window.PO_OFFICE;
  var esc = h.esc, ico = h.ico;
  function render() { U.render(); }
  function phone() { return O && O.phone ? O.phone() : h.small(); }
  var PAL = [['one', '1:1'], ['coach', 'Coach'], ['walk', 'Walk the floor'], ['own', 'Own work'], ['learn', 'Learn'], ['relax', 'Relax']];
  var TYPE_OF = { one: 'care', coach: 'develop', walk: 'care', own: 'own', learn: 'self', relax: 'self' };
  /* More reuses the shared "more" glyph: one concept, one icon */
  function icOf(k) { var t = k.split(':')[0]; return IC[D.BLOCK_IC[t]] || IC.cal; }

  /* every action of the booking list, read from the list itself so the two can never differ */
  function actions(S) {
    var keep = UI.pick, html = ''; UI.pick = { i: null, step: 'what', k: null, grp: 'direct' };
    try { html = U.dialogs.pick(S) || ''; } catch (e) { html = ''; } finally { UI.pick = keep; }
    var re = /<button class="pick" style="border-left-color:([^"]*)" data-act="pickAct" data-k="([^"]+)">([\s\S]*?)<span>([^<]*)<small>([^<]*)<\/small><\/span><\/button>/g, m, out = [];
    while ((m = re.exec(html))) out.push({ c: m[1], k: m[2], icon: m[3], label: m[4], sub: m[5] });
    return out;
  }
  function proto(k) { var p = k.split(':'); if (p[0] === 'own') return { t: 'own', task: p[1] || D.CEO_TASKS[0].id }; if (p[0] === 'diag') return { t: 'diag', id: p[1] }; return { t: p[0] }; }
  function labelOf(S, k) { var a = PAL.filter(function (x) { return x[0] === k; })[0]; if (a) return a[1]; var l = actions(S).filter(function (x) { return x.k === k; })[0]; return l ? l.label : k; }
  /* what a slot says to an action before anyone is picked: past, taken, or a double block that lunch would split */
  function slotStates(S, k) {
    var b = proto(k), span = E.spanOf(b), min = E.minIndex(S), map = null, out = [];
    try { map = E.slotMap(S, b, null); } catch (e) { map = null; }
    for (var i = 0; i < 20; i++) {
      var no = i < min || !!S.cal[i];
      if (!no && span === 2) { var a = i - (i % 2); no = a < min || !!S.cal[a] || !!S.cal[a + 1]; }
      if (!no && map && (map[i] === 'past' || map[i] === 'no' || map[i] === 'taken')) no = true;
      out.push(no ? 'no' : 'ok');
    }
    return { st: out, span: span };
  }
  U.slotStates12 = slotStates;

  /* ---------- the page: palette on the left, the week, the three bars on the right ---------- */
  function split(S) {
    var n = { biz: 0, ppl: 0, dev: 0, other: 0 };
    S.cal.forEach(function (b, i) { if (!b) return; var hb = b.t === 'cont' ? S.cal[E.headOf(S, i)] : b; if (!hb) return; var t = E.describeBlock(S, hb).type; if (t === 'own') n.biz++; else if (t === 'self') n.dev++; else if (t === 'care' || t === 'develop' || t === 'org') n.ppl++; else n.other++; });
    return n;
  }
  U.split12 = split;
  function barsHtml(S) {
    var n = split(S), rows = [['biz', 'Business', n.biz, 'Own work: strategy, clients, the bank, the management meeting, problems you put right'], ['ppl', 'People', n.ppl, '1:1s, coffee chats, walks, recognition, coaching, reviews, interviews, town halls, pay and retention talks'], ['dev', 'Your development', n.dev, 'Learning, training yourself, relaxing']];
    return '<div class="bars3" aria-label="How your week splits"><h3>' + ico(IC.gauge9 || IC.chart || IC.cal, 14) + ' Your week</h3>' + rows.map(function (r) {
      return '<div class="b3 ' + r[0] + '" data-tip="' + esc(r[3]) + '"><span>' + r[1] + '</span><i><u style="width:' + Math.min(100, r[2] / 20 * 100) + '%"></u></i><b data-n="' + r[0] + '">' + r[2] + '</b></div>';
    }).join('') + (n.other ? '<div class="b3 oth" data-tip="Events that land on you and blocks fixed by a policy: not yours to choose"><span>Events and fixed</span><i><u style="width:' + Math.min(100, n.other / 20 * 100) + '%"></u></i><b data-n="other">' + n.other + '</b></div>' : '') + '</div>';
  }
  function palette(S) {
    var ph = phone(), drag = ph ? '' : ' draggable="true" data-drag="act"';
    var btn = PAL.map(function (a) { return '<button class="pa12" style="--c:' + D.BLOCK_TYPES[TYPE_OF[a[0]]].color + '"' + drag + ' data-k="' + a[0] + '" data-act="pal12" data-tip="' + a[1] + (ph ? '' : ': drag it onto the week') + '" aria-label="' + a[1] + '">' + ico(icOf(a[0]), 20) + '</button>'; }).join('');
    var more = '<button class="pa12 more" data-act="pal12More" aria-expanded="' + !!UI.palMore12 + '" data-tip="More actions" aria-label="More actions">' + ico(IC.more, 20) + '</button>';
    var fly = UI.palMore12 ? '<div class="palx12" data-scroll="palx">' + actions(S).map(function (a) { return '<button class="pi12" style="--c:' + esc(a.c) + '"' + drag + ' data-k="' + esc(a.k) + '" data-act="pal12">' + a.icon + '<span><b>' + a.label + '</b><small>' + a.sub + '</small></span></button>'; }).join('') + '</div>' : '';
    if (ph) return '<aside class="pal12" aria-label="Actions">' + btn + '</aside>';        /* a phone: the six, tap to place; the full list is under Book your time */
    return '<aside class="pal12" aria-label="Actions">' + btn + more + fly + '</aside>';
  }
  var cal12 = U.views.calendar;
  U.views.calendar = function (S) {
    var out = cal12(S), a = out.indexOf('<div class="cal-wrap'), b = a < 0 ? -1 : out.indexOf('>', a), s = out.indexOf('<aside class="cal-side"');
    if (a < 0 || b < 0 || S.over) return out;
    if (s >= 0) { var se = out.indexOf('>', s); out = out.slice(0, se + 1) + barsHtml(S) + out.slice(se + 1); }
    out = out.slice(0, b + 1) + palette(S) + out.slice(b + 1);
    return out.replace('<div class="cal-wrap', '<div class="cal-wrap pal12w');
  };
  U.ACT.pal12More = function () { UI.palMore12 = !UI.palMore12; render(); };

  /* ---------- starting the booking flow from an action, with or without a slot ---------- */
  function start(k, i, rect) {
    var S = U.state; UI.palMore12 = false;
    UI.ghost12 = i == null ? null : { i: i, span: E.spanOf(proto(k)), label: labelOf(S, k) };
    UI.at12 = rect && !phone() ? { l: rect.left, r: rect.right, t: rect.top } : null;
    if (k === 'own') { UI.pick = null; UI.dlg = { type: 'own12', i: i }; render(); return; }
    UI.pick = { i: i, step: 'what', k: null, grp: 'direct' }; UI.dlg = { type: 'pick' }; U.ACT.pickAct({ k: k });
  }
  U.ACT.pal12 = function (d) { if (U.state.over) return; start(d.k, null, null); };
  U.dialogs.own12 = function (S, d) {
    var list = actions(S).filter(function (a) { return /^(own|diag):/.test(a.k); });
    return h.dlg('Own work: which?', d.i != null ? esc(h.slotName(d.i)) : 'Then you pick the time', '<div class="pick-grid">' + list.map(function (a) { return '<button class="pick" style="border-left-color:' + esc(a.c) + '" data-act="own12Pick" data-k="' + esc(a.k) + '">' + a.icon + '<span>' + a.label + '<small>' + a.sub + '</small></span></button>'; }).join('') + '</div>', '<button class="btn" data-act="closeDlg">Cancel</button>');
  };
  U.ACT.own12Pick = function (d) { var i = UI.dlg && UI.dlg.i != null ? UI.dlg.i : null; UI.pick = { i: i, step: 'what', k: null, grp: 'direct' }; UI.dlg = { type: 'pick' }; U.ACT.pickAct({ k: d.k }); };

  /* ---------- drag and drop (mouse; a phone taps) ---------- */
  var dragK = null, dragSt = null;
  function clear() { document.querySelectorAll('.gh12').forEach(function (el) { el.classList.remove('gh12'); el.removeAttribute('data-gh'); }); }
  function slotEl(i) { return document.querySelector('.cal-main .cal-grid .blk[data-i="' + i + '"]'); }
  function ghost(i, span, label) { clear(); var a = span === 2 ? i - (i % 2) : i; for (var k = 0; k < span; k++) { var el = slotEl(a + k); if (el) { el.classList.add('gh12'); el.setAttribute('data-gh', k ? 'second half' : label); } } }
  document.addEventListener('dragstart', function (e) {
    var el = e.target.closest ? e.target.closest('[data-drag="act"]') : null; if (!el) return;
    e.stopPropagation();                                               /* the game's own drag code is for blocks and org boxes */
    var S = U.state; dragK = el.getAttribute('data-k'); dragSt = slotStates(S, dragK);
    try { e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', 'act:' + dragK); } catch (er) { /* fine */ }
    document.querySelectorAll('.cal-main .cal-grid .blk[data-i]').forEach(function (x) { x.classList.add(dragSt.st[+x.getAttribute('data-i')] === 'no' ? 'dz-no' : 'dz-ok'); });
    var w = document.querySelector('.cal-wrap'); if (w) setTimeout(function () { w.classList.add('drag12'); }, 0);
    U.hideTip && U.hideTip();
  }, true);
  document.addEventListener('dragover', function (e) {
    if (!dragK) return; e.stopPropagation();
    var el = e.target.closest ? e.target.closest('.cal-main .cal-grid .blk[data-i]') : null; if (!el) { clear(); return; }
    var i = +el.getAttribute('data-i'); if (dragSt.st[i] === 'no') { clear(); return; }
    e.preventDefault(); try { e.dataTransfer.dropEffect = 'copy'; } catch (er) { /* fine */ }
    if (!el.classList.contains('gh12')) ghost(i, dragSt.span, labelOf(U.state, dragK));
  }, true);
  document.addEventListener('drop', function (e) {
    if (!dragK) return; e.stopPropagation();
    var el = e.target.closest ? e.target.closest('.cal-main .cal-grid .blk[data-i]') : null, k = dragK;
    if (!el || dragSt.st[+el.getAttribute('data-i')] === 'no') return;
    e.preventDefault(); var i = +el.getAttribute('data-i'), r = el.getBoundingClientRect(); dragK = null;
    start(k, i, r);
  }, true);
  document.addEventListener('dragend', function () {
    if (dragK === null && !document.querySelector('.drag12')) return;
    dragK = null; dragSt = null; var w = document.querySelector('.cal-wrap'); if (w) w.classList.remove('drag12');
    document.querySelectorAll('.dz-ok, .dz-no').forEach(function (x) { x.classList.remove('dz-ok', 'dz-no'); });
    if (!UI.ghost12) clear();
  }, true);

  /* the ghost stays while the flow is open; the flow sits beside the slot */
  var after = U.afterRender;
  U.afterRender = function () {
    if (after) after.apply(this, arguments);
    var open = UI.dlg && (UI.dlg.type === 'pick' || UI.dlg.type === 'own12');
    if (!open) { UI.ghost12 = null; UI.at12 = null; return; }
    if (UI.ghost12) ghost(UI.ghost12.i, UI.ghost12.span, UI.ghost12.label);
    var at = UI.at12, wrap = document.querySelector('.dlg-wrap'), box = wrap ? wrap.querySelector('.dlg') : null; if (!at || !box) return;
    wrap.classList.add('at12w'); box.classList.add('at12');
    var w = box.offsetWidth, hh = box.offsetHeight, left = at.r + 12; if (left + w > window.innerWidth - 10) left = at.l - w - 12; if (left < 10) left = 10;
    box.style.left = left + 'px'; box.style.top = Math.max(10, Math.min(window.innerHeight - hh - 10, at.t - 24)) + 'px';
  };
})();
