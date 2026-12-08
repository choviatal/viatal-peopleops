"""v0.5.1 Org Explorer: people without a team stack under their manager, the chart zooms under the pointer
(wheel, two fingers, buttons) and is never cut when it fits, the bar is one line, Show all / Hide all are icons,
and the phone drawer follows the finger."""
from patchlib import rep, after, before, region, done

F = 'ui-views.js'

# ---- N8: layout. People with no team of their own stack in a block; sub-teams stand beside it.
region(F, "  function layout(S) {", "  function moodDot(S, p) {", r"""  function layout(S) {
    var kids = {}, node = {};
    S.order.forEach(function (id) { var m = S.pos[id].mgr; if (m && S.pos[m]) (kids[m] = kids[m] || []).push(id); });
    function size(id, depth) {
      var ks = kids[id] || [];
      if (!ks.length) return (node[id] = { w: BW, h: BH });
      /* v0.5.1: two or more reports with no team of their own stack in a block, four to a column; anyone with a team stands beside it */
      var leaves = ks.filter(function (k) { return !(kids[k] || []).length; }), stack = leaves.length > 1 ? leaves : [], flow = stack.length ? ks.filter(function (k) { return (kids[k] || []).length; }) : ks;
      var n = { gap: depth === 0 ? 34 : GX, vg: depth === 0 ? 46 : 12, flow: flow }, w = 0, hh = 0;
      if (stack.length) {
        var cols = Math.ceil(stack.length / 4), rows = Math.ceil(stack.length / cols);
        stack.forEach(function (k) { node[k] = { w: BW, h: BH }; });
        n.grid = { cols: cols, rows: rows, ids: stack, w: cols * BW + (cols - 1) * GX, h: rows * BH + (rows - 1) * n.vg };
        w = n.grid.w; hh = n.grid.h;
      }
      flow.forEach(function (k) { var s = size(k, depth + 1); w += (w ? n.gap : 0) + s.w; hh = Math.max(hh, s.h); });
      n.kw = w; n.w = Math.max(BW, w); n.h = BH + GY + hh;
      return (node[id] = n);
    }
    function place(id, x, y) {
      var n = node[id], ks = kids[id] || []; n.bx = x; n.by = y; n.x = x + (n.w - BW) / 2; n.y = y;
      if (!ks.length) return;
      var cx = x + (n.w - n.kw) / 2;
      if (n.grid) {
        n.grid.ids.forEach(function (k, i) { var c = Math.floor(i / n.grid.rows), r = i % n.grid.rows, kn = node[k]; kn.x = cx + c * (BW + GX); kn.y = y + BH + GY + r * (BH + n.vg); kn.bx = kn.x; kn.by = kn.y; kn.gridOf = id; });
        cx += n.grid.w + n.gap;
      }
      n.flow.forEach(function (k) { place(k, cx, y + BH + GY); cx += node[k].w + n.gap; });
    }
    size('ceo', 0); place('ceo', 0, 0);
    return { node: node, kids: kids, w: node.ceo.w, h: node.ceo.h };
  }
""", tag='layout')
rep(F, "        if (n.grid) wires += '<path d=\"M' + px + ' ' + py + ' V' + (py + GY / 2) + ' H' + (c.x - 8) + ' V' + (c.y + BH / 2) + ' H' + c.x + '\"/>';",
    "        if (c.gridOf === id) wires += '<path d=\"M' + px + ' ' + py + ' V' + (py + GY / 2) + ' H' + (c.x - 8) + ' V' + (c.y + BH / 2) + ' H' + c.x + '\"/>';", tag='wires')

# ---- N3 + N9: the bar is one line; what the layer shows, and Show all / Hide all as icons, sit on the chart
region(F, "    return '<div class=\"ox\">' + orgBar(S, '<div class=\"seg io\" role=\"group\">' + [['report', 'Reporting lines', 'lines']", "      '<div class=\"ox-main' + drawerCls(sel) + '\"><div class=\"canvas\" id=\"canvas\">", r"""    var note = mode === 'rel' ? (selP ? '<b>' + esc(selP.name) + '</b> only. ' + nRel + ' shown.' : UI.relAll ? nRel + ' shown, for people you know.' : 'Tap a person to see theirs.') : mode === 'load' ? 'As you last saw it.' : (sel && sel !== 'ceo' && !h.small() ? 'Drag the box onto a manager or a vacant seat.' : '');
    var eyes = mode === 'rel' ? '<div class="seg small eyes" role="group" aria-label="Relationship lines"><button data-act="relAll" data-v="1" aria-pressed="' + (!!UI.relAll && !selP) + '" data-tip="Show all" aria-label="Show all">' + ico(IC.eye, 16) + '</button><button data-act="relAll" data-v="0" aria-pressed="' + (!UI.relAll && !selP) + '" data-tip="Hide all" aria-label="Hide all">' + ico(IC.eyeoff, 16) + '</button></div>' : '';
    var cvTop = eyes || note ? '<div class="cv-top">' + eyes + (note ? '<span>' + note + '</span>' : '') + '</div>' : '';
    return '<div class="ox">' + orgBar(S, '<div class="seg io layers" role="group" aria-label="Layer">' + [['report', 'Reporting lines', 'Lines', 'lines'], ['rel', 'Relationships', 'Relations', 'link'], ['load', 'Workload and mood', 'Workload', 'gauge']].map(function (x) { return '<button data-act="orgMode" data-v="' + x[0] + '" data-ic="' + x[3] + '" data-tip="' + x[1] + '" aria-label="' + x[1] + '" aria-pressed="' + (mode === x[0]) + '">' + (h.small() ? x[2] : x[1]) + '</button>'; }).join('') + '</div>', 'one') +
""", tag='bar')
rep(F, "      '<div class=\"ox-main' + drawerCls(sel) + '\"><div class=\"canvas\" id=\"canvas\"><div class=\"stage\" id=\"stage\"", "      '<div class=\"ox-main' + drawerCls(sel) + '\"><div class=\"canvas\" id=\"canvas\">' + cvTop + '<div class=\"stage\" id=\"stage\"", tag='cv-top in canvas')
rep(F, "  function orgBar(S, inner) {\n    return '<div class=\"ox-bar\">", "  function orgBar(S, inner, cls) {\n    return '<div class=\"ox-bar' + (cls ? ' ' + cls : '') + '\">", tag='orgBar')

# ---- N10: the drawer. On a phone its content is always there, so it can follow the finger.
region(F, "  function drawerHtml(S, sel) {", "  function listView(S) {", r"""  function sheetMax() { var top = document.querySelector('.top'), bot = document.querySelector('.bottom'); return Math.max(200, window.innerHeight - (top ? top.offsetHeight : 56) - (bot ? bot.offsetHeight : 60) - 6); }
  function sheetDefault() { return Math.round(Math.min(sheetMax(), window.innerHeight * .6)); }
  function drawerHtml(S, sel) {
    if (!sel) return '';
    var selP = E.holder(S, sel), pane = selP && sel !== 'ceo' ? profile(S, selP) : sel === 'ceo' ? ceoPane(S) : vacantPane(S, S.pos[sel]), open = UI.drawer !== false, phone = h.small();
    var hh = phone && open ? Math.min(sheetMax(), UI.drawerH || sheetDefault()) : 0;
    return '<aside class="drawer' + (open ? ' open' : '') + '"' + (hh ? ' style="height:' + hh + 'px"' : '') + '><button class="drawer-tab" id="drawer-tab" aria-label="' + (open ? 'Close the profile' : 'Open the profile') + '"' + (phone ? '' : ' data-tip="' + (open ? 'Click or drag to close' : 'Click or drag to open') + '"') + ' aria-expanded="' + open + '">' + ico(IC.next, 14) + '</button>' +
      (open || phone ? '<div class="drawer-b" data-scroll="orgpane"><button class="icon-btn pane-x" data-act="orgSel" data-id="" aria-label="Close">' + h.X + '</button>' + pane + '</div>' : '') + '</aside>';
  }
""", tag='drawerHtml')
region(F, "  /* the slide tab: a click toggles the drawer, a drag opens (to the left or up) or closes it */", "  function ceoPane(S) {", r"""  /* the slide tab. Desktop: a click toggles it, a drag opens or closes it.
     Phone (v0.5.1): the sheet follows the finger and stays where you leave it; dragged low it closes, dragged high it opens all the way; a tap on the handle opens or closes it. */
  var tabDown = null;
  document.addEventListener('pointerdown', function (e) {
    var t = e.target.closest ? e.target.closest('#drawer-tab') : null; if (!t) { tabDown = null; return; }
    tabDown = { x: e.clientX, y: e.clientY, h: t.parentNode.offsetHeight, el: t.parentNode, phone: h.small(), moved: false, id: e.pointerId, now: 0 };
    if (tabDown.phone) { try { t.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ } }
  });
  document.addEventListener('pointermove', function (e) {
    if (!tabDown || !tabDown.phone || e.pointerId !== tabDown.id) return;
    var dy = tabDown.y - e.clientY; if (!tabDown.moved && Math.abs(dy) < 6) return;
    tabDown.moved = true; tabDown.now = Math.max(30, Math.min(sheetMax(), tabDown.h + dy));
    tabDown.el.classList.add('dragging'); tabDown.el.style.height = tabDown.now + 'px';
  });
  function tabUp(e) {
    if (!tabDown) return; var t = tabDown; tabDown = null;
    if (t.phone) {
      if (!t.moved) UI.drawer = UI.drawer === false;
      else if (t.now < 130) UI.drawer = false;
      else { UI.drawer = true; UI.drawerH = t.now > sheetMax() * .86 ? sheetMax() : Math.round(t.now); }
    } else { var dx = e.clientX - t.x; UI.drawer = Math.abs(dx) > 20 ? dx < 0 : UI.drawer === false; }
    render();
  }
  document.addEventListener('pointerup', tabUp); document.addEventListener('pointercancel', tabUp);
""", tag='drawer drag')

rep(F, "  U.ACT.orgSel = function (d) { if (UI.suppress) return; UI.tsel = []; UI.sel = d.id || null; UI.drawer = true; render(); };",
    "  U.ACT.orgSel = function (d) { if (UI.suppress) return; UI.tsel = []; UI.sel = d.id || null; UI.drawer = true; UI.showSel = !!d.id; render(); };", tag='orgSel')

# ---- N1 + N2: zoom, fit, pan, wheel, pinch
region(F, "  U.ACT.zoom = function (d) { UI.zoom = Math.max(.35, Math.min(1.6, UI.zoom * +d.v)); render(); };", "  /* drag a selected box: onto a manager seat = new reporting line; onto a vacant seat = move the person in */", r"""  /* v0.5.1: zoom stays under the pointer (wheel, two fingers) or the middle (buttons); a chart that fits the space is never cut,
     and one that does not fit shows a soft edge where it goes on */
  var MINZ = .25, MAXZ = 1.6;
  IC.eyeoff = '<path d="M3.500 3.500l17 17M10.300 5.700c.500-.100 1.100-.200 1.700-.200 6 0 9.500 6.500 9.500 6.500s-1 1.900-2.900 3.600M6.400 7.200C3.900 9 2.500 12 2.500 12S6 18.500 12 18.500c1.400 0 2.700-.400 3.800-.900M9.900 9.900a2.800 2.800 0 004 4"/>';
  function cvEl() { return document.getElementById('canvas'); }
  /* how much of the canvas the phone drawer covers */
  function coverPx(cv) { var dr = h.small() ? document.querySelector('.ox aside.drawer') : null; return dr ? Math.max(0, cv.getBoundingClientRect().bottom - dr.getBoundingClientRect().top) : 0; }
  function applyView() {
    var st = document.getElementById('stage'), cv = cvEl(); if (!st || !cv) return;
    st.style.transform = 'translate(' + UI.panX + 'px,' + UI.panY + 'px) scale(' + UI.zoom + ')';
    var w = +st.getAttribute('data-w') * UI.zoom, hh = +st.getAttribute('data-h') * UI.zoom;
    cv.classList.toggle('more-b', UI.panY + hh > cv.clientHeight + 6); cv.classList.toggle('more-t', UI.panY < -6);
    cv.classList.toggle('more-r', UI.panX + w > cv.clientWidth + 6); cv.classList.toggle('more-l', UI.panX < -6);
  }
  function clampPan() {
    var cv = cvEl(), st = document.getElementById('stage'); if (!cv || !st) return;
    var w = +st.getAttribute('data-w') * UI.zoom, hh = +st.getAttribute('data-h') * UI.zoom, cw = cv.clientWidth, ch = cv.clientHeight - coverPx(cv), mx = 20, top = 30, bot = 24;
    if (!cw || ch <= 0) return;
    UI.panX = w + 2 * mx <= cw ? (cw - w) / 2 : Math.min(mx, Math.max(cw - w - mx, UI.panX));
    UI.panY = hh + top + bot <= ch ? top : Math.min(top, Math.max(ch - hh - bot, UI.panY));
  }
  function zoomAt(f, cx, cy) {
    var z0 = UI.zoom, z1 = Math.max(MINZ, Math.min(MAXZ, z0 * f)); if (Math.abs(z1 - z0) < 1e-4) return;
    UI.panX = cx - (cx - UI.panX) * z1 / z0; UI.panY = cy - (cy - UI.panY) * z1 / z0; UI.zoom = z1; clampPan(); applyView();
  }
  U.ACT.zoom = function (d) { var cv = cvEl(); if (cv) zoomAt(+d.v, cv.clientWidth / 2, (cv.clientHeight - coverPx(cv)) / 2); };
  function fit() {
    var cv = cvEl(), st = document.getElementById('stage'); if (!cv || !st) return;
    var w = +st.getAttribute('data-w'), hh = +st.getAttribute('data-h'), cw = cv.clientWidth, ch = cv.clientHeight - coverPx(cv); if (!cw || ch <= 0) return;
    /* readable first: the text is never shrunk below 90% unless you ask for the whole chart */
    var whole = Math.min(1, (cw - 40) / w, (ch - 60) / hh);
    UI.zoom = UI.fitAll ? Math.max(MINZ, whole) : Math.max(.9, whole); UI.panX = Math.max(16, (cw - w * UI.zoom) / 2); UI.panY = 30;
  }
  /* bring a box into the part of the canvas you can see */
  function reveal(id) {
    var cv = cvEl(), bx = id ? document.querySelector('.box[data-id="' + id + '"]') : null; if (!cv || !bx) return;
    var x = parseFloat(bx.style.left) * UI.zoom + UI.panX, y = parseFloat(bx.style.top) * UI.zoom + UI.panY, w = BW * UI.zoom, hh = BH * UI.zoom, cw = cv.clientWidth, ch = cv.clientHeight - coverPx(cv);
    if (x < 8 || x + w > cw - 8) UI.panX += cw / 2 - (x + w / 2);
    if (y < 8 || y + hh > ch - 8) UI.panY += Math.max(8, (ch - hh) / 2) - y;
  }
  U.ACT.zoomFit = function () { UI.fitAll = !UI.fitAll; UI.fitted = false; render(); };
  var dragOn = null, pts = {}, pinch = null;
  function nPts() { return Object.keys(pts).length; }
  U.mountOrg = function () {
    var cv = cvEl(); if (!cv) return;
    pts = {}; pinch = null;
    var size = cv.clientWidth + 'x' + cv.clientHeight;
    if (!UI.fitted) { UI.fitted = true; fit(); } else if (UI.fitAll && UI.cvSize && UI.cvSize !== size) fit();
    UI.cvSize = size;
    /* "See on the chart" brings the seat to the middle */
    if (UI.centerOn) {
      var bx = document.querySelector('.box[data-id="' + UI.centerOn + '"]'); UI.centerOn = null;
      if (bx) { UI.panX = cv.clientWidth / 2 - (parseFloat(bx.style.left) + BW / 2) * UI.zoom; UI.panY = (cv.clientHeight - coverPx(cv)) / 2 - (parseFloat(bx.style.top) + BH / 2) * UI.zoom; bx.classList.add('ping'); }
    }
    if (UI.showSel) { UI.showSel = false; reveal(UI.sel); }
    clampPan(); applyView();
    cv.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.zoom') || e.target.closest('.cv-top')) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (nPts() === 2) {
        var k = Object.keys(pts), a = pts[k[0]], b = pts[k[1]], r = cv.getBoundingClientRect();
        pinch = { d: Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)), z: UI.zoom, cx: (a.x + b.x) / 2 - r.left, cy: (a.y + b.y) / 2 - r.top, px: UI.panX, py: UI.panY, left: r.left, top: r.top, moved: false };
        dragOn = null; return;
      }
      if (e.target.closest('.box.sel[draggable]')) return;
      dragOn = { x: e.clientX, y: e.clientY, px: UI.panX, py: UI.panY, moved: false };
    });
    cv.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = cv.getBoundingClientRect(), dy = Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1)));
      zoomAt(Math.exp(-dy * (e.ctrlKey ? .01 : .0016)), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
  };
  window.addEventListener('pointermove', function (e) {
    if (pts[e.pointerId]) { pts[e.pointerId].x = e.clientX; pts[e.pointerId].y = e.clientY; }
    var cv = cvEl();
    if (pinch) {
      var k = Object.keys(pts); if (k.length < 2) return;
      var a = pts[k[0]], b = pts[k[1]], z1 = Math.max(MINZ, Math.min(MAXZ, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d)), mx = (a.x + b.x) / 2 - pinch.left, my = (a.y + b.y) / 2 - pinch.top;
      UI.panX = mx - (pinch.cx - pinch.px) * z1 / pinch.z; UI.panY = my - (pinch.cy - pinch.py) * z1 / pinch.z; UI.zoom = z1; pinch.moved = true;
      clampPan(); applyView(); if (cv) cv.classList.add('drag'); return;
    }
    if (!dragOn) return;
    var dx = e.clientX - dragOn.x, dy = e.clientY - dragOn.y;
    if (!dragOn.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
    dragOn.moved = true; UI.panX = dragOn.px + dx; UI.panY = dragOn.py + dy;
    clampPan(); applyView(); if (cv) cv.classList.add('drag');
  });
  function endPan(e) {
    if (e && pts[e.pointerId]) delete pts[e.pointerId];
    if (!dragOn && !pinch) return;
    var moved = (dragOn && dragOn.moved) || (pinch && pinch.moved); dragOn = null; pinch = null;
    var cv = cvEl(); if (cv) cv.classList.remove('drag');
    if (moved) { UI.suppress = true; setTimeout(function () { UI.suppress = false; }, 0); }
  }
  window.addEventListener('pointerup', endPan); window.addEventListener('pointercancel', endPan);
  window.addEventListener('resize', function () { if (UI.tab !== 'org' || !cvEl()) return; if (UI.fitAll) fit(); clampPan(); applyView(); });

""", tag='zoom pan')

# the List keeps its filters; they may wrap under the tabs on a phone
rep(F, "    return '<div class=\"ox\">' + orgBar(S, tabs + '<div class=\"filters\" style=\"margin:0\">' + filters + '</div>') +", "    return '<div class=\"ox\">' + orgBar(S, tabs + '<div class=\"filters\" style=\"margin:0\">' + filters + '</div>', 'list') +", tag='list bar')

# ---- N15: a relief seat says what it is
rep(F, "    var tasks = q.tasks.map(function (t) { return taskRow(S, q, t, null, true); }).join('');\n    return '<div class=\"pane\"><div class=\"eyebrow\">' + esc(unit(q.dept).en) + ' · level ' + q.lvl + '</div><h2>' + esc(q.title) + '</h2>",
    "    var tasks = (q.tasks.length ? q.tasks : q.reliefTasks || []).map(function (t) { return taskRow(S, q, t, null, true); }).join('');\n    return '<div class=\"pane\"><div class=\"eyebrow\">' + esc(unit(q.dept).en) + ' · level ' + q.lvl + '</div><h2>' + esc(q.title) + '</h2>", tag='vacant tasks')
rep(F, "      (bz ? '<div class=\"note\">Most talked-about for this seat: <b>' + esc(bz.name) + '</b>. That is visibility, not ability.</div>' : '') +",
    "      (bz ? '<div class=\"note\">Most talked-about for this seat: <b>' + esc(bz.name) + '</b>. That is visibility, not ability.</div>' : '') +\n      (q.relief ? '<div class=\"note\">' + ico(IC.userplus, 14) + ' A seat ' + (q.askedBy && S.people[q.askedBy] ? '<b>' + esc(S.people[q.askedBy].name) + '</b>' : 'the manager') + ' asked for. Its work starts when someone is hired: the core of the role, plus whatever teammates carry over a full week.</div>' : '') +", tag='vacant relief note')
rep(F, "      (p.promoHope ? '<div class=\"note\">Reviewed for promotion in week ' + p.promoHope + '.",
    "      (q && q.relief ? '<div class=\"note\">' + ico(IC.userplus, 14) + ' Added at the manager\\'s request. ' + (q.reliefNow ? 'Takes about <b>' + q.reliefNow.hrs + ' hours</b> a week off <b>' + q.reliefNow.names.map(esc).join('</b>, <b>') + '</b>.' : 'Nobody on the team is over a full week, so there is nothing to take off them.') + '</div>' : '') +\n      (p.promoHope ? '<div class=\"note\">Reviewed for promotion in week ' + p.promoHope + '.", tag='profile relief note')
rep(F, "(note.tone && note.tone !== 'ok' ? '<div class=\"blurb ' + note.tone + '\">' + ico(IC.bulb, 14) + '<span>' + esc(note.text) + '</span></div>' : '');",
    "(note.tone && note.tone !== 'ok' ? '<div class=\"blurb ' + note.tone + '\">' + ico(IC.bulb, 14) + '<span>' + h.rich(note.text) + '</span></div>' : '');", tag='blurb rich')

done()
