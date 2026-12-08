/* People Ops v0.10 - screens, part 11: the report by subject, login, admin, and the comment fixes. Loaded last. */
(function () {
  'use strict';
  var D = window.PO_DATA, E = window.PO, U = window.PO_UI, UI = U.UI, IC = U.IC, h = U.h;
  var esc = h.esc, baht = h.baht, ico = h.ico, dlg = h.dlg, toast = h.toast, save = h.save, rich = h.rich;
  function render() { U.render(); }
  function first(n) { return String(n).split(' ')[0]; }

    /* ---------- Task 4: the report by subject: lens guide, attention board, week by week, lens cards, most impactful decisions, item list ---------- */
  var H9 = U.h9, WHO_C = { you: '#2563B0', gave: '#C47F0A', heads: '#00A888', nobody: '#6A4CE2', auto: '#879899' };
  U.WHO10C = WHO_C;
  function seatIc() { return IC.position || IC.seat || '<rect x="5" y="4" width="14" height="10" rx="2"/><path d="M5 18h14M8 14v4M16 14v4"/>'; }
  function sIc(id, n) { var s = E.SUBJ10_OF[id]; return ico(IC[s ? s.ic : 'info'] || IC.info, n || 16); }
  function key(k) { return '<i class="k10" style="background:' + WHO_C[k] + '"></i>'; }
  function wkLabel(w) { return typeof w === 'number' ? 'Week ' + w : 'Weeks ' + w; }
  function dur(ms) { var s = Math.round(ms / 1000); return s >= 60 ? Math.floor(s / 60) + ' min ' + (s % 60 < 10 ? '0' : '') + (s % 60) + ' s' : s + ' s'; }
  function shortB(v) { v = Math.abs(v); return v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : Math.round(v / 1000) + 'k'; }
  function day3(d) { return String(D.DAYS[d || 0] || '').slice(0, 3); }
  function arrow(dir) { return dir === 'up' ? '<span class="u10">▲</span> ' : dir === 'down' ? '<span class="d10">▼</span> ' : ''; }
  /* subject icons inside the text of a decision: one per kind, at its first mention */
  var TXT_IC = [[/(฿[\d,.]+[kM]?)/, 'money'], [/\b(seats?)\b/, null], [/\b(candidates?)\b/, 'userplus'], [/\b(Interviewed|interview)\b/, 'cal'], [/\b(payroll|raise)\b/i, 'money'], [/\b([Pp]olicy)\b/, 'shield'],
    [/\b(training|coaching)\b/, 'coach'], [/\b(warning|problem)\b/i, 'warn'], [/\b(1:1)\b/, 'one'], [/\b(step up|promotion)\b/, 'promo'], [/\b(joins as)\b/, 'userplus']];
  function richIc(x) {
    var t = esc(String(x)), used = {};
    TXT_IC.forEach(function (p) { var name = p[1] || 'seat'; if (used[name]) return; var m = p[0].exec(t); if (!m) return; used[name] = 1; t = t.slice(0, m.index) + '<span class="tic">' + ico(p[1] ? IC[p[1]] : seatIc(), 14) + '</span>' + t.slice(m.index); });
    return t;
  }
  U.richIc10 = richIc;
  function lvl(n, mx) { return !n ? 0 : n >= mx * .67 ? 3 : n >= mx * .34 ? 2 : 1; }
  function boardHtml(R) {
    var B = R.board, mxB = Math.max.apply(null, B.rows.map(function (r) { return r.blocks; }).concat([1])), mxW = Math.max.apply(null, B.rows.map(function (r) { return Math.max.apply(null, r.wk.concat([0])); }).concat([1]));
    function cells(r) { return E.WHO10.map(function (k) { return '<b class="q10 q-' + k + (r[k] ? (k === 'nobody' ? ' open' : '') : ' z') + '" data-l="' + esc(E.WHO10_EN[k]) + '">' + r[k] + '</b>'; }).join(''); }
    var head = '<div class="b10-r b10-h"><span></span><span></span><span class="band mid">Who dealt with it</span><span class="band">Your own time</span><span class="band">When</span></div>' +
      '<div class="b10-r b10-h b10-h2"><span>Subject</span><span class="hd">Items</span>' + E.WHO10.map(function (k) { return '<span class="hd">' + key(k) + esc(E.WHO10_EN[k]) + '</span>'; }).join('') + '<span>Calendar blocks, of ' + B.of + '</span><span class="b10-wl"><span>' + (R.year ? 'Weeks 1-4' : 'Week 1') + '</span><span>' + esc(R.year ? String(R.wbw[R.wbw.length - 1].w) : 'Week ' + R.wbw.length) + '</span></span></div>';
    var rows = B.rows.map(function (r) {
      return '<button class="b10-r" data-act="rp10Subj" data-v="' + r.subj + '" aria-label="' + esc(r.en) + ': open the list"><span class="sub">' + sIc(r.subj, 18) + esc(r.en) + '</span><b class="q10 qi" data-l="Items">' + r.items + '</b>' + cells(r) +
        '<span class="tm" data-l="Your own time"><span class="bar10"><i style="width:' + (r.blocks / mxB * 100).toFixed(1) + '%"></i></span><span class="bk10"><b>' + r.blocks + '</b> blocks</span></span>' +
        '<span class="wk10" style="grid-template-columns:repeat(' + r.wk.length + ',minmax(0,1fr))">' + r.wk.map(function (n) { return '<i class="w' + lvl(n, mxW) + '"></i>'; }).join('') + '</span></button>';
    }).join('');
    var T = B.tot, tot = '<div class="b10-r b10-t"><span class="sub">All subjects</span><b class="q10 qi" data-l="Items">' + T.items + '</b>' + cells(T) + '<span class="tm" data-l="Your own time"><span class="lab10 grow">of ' + B.of + ' in ' + R.weeks + ' week' + (R.weeks === 1 ? '' : 's') + '</span><span class="bk10"><b>' + T.blocks + '</b> blocks</span></span><span class="lab10">darker = more items</span></div>';
    var tb = B.rows.slice().sort(function (a, b) { return b.blocks - a.blocks; })[0], ti = B.rows.slice().sort(function (a, b) { return b.items - a.items; })[0];
    var sum = '<p class="b10-sum"><b>' + tb.blocks + '</b> of your <b>' + T.blocks + '</b> blocks went to ' + esc(tb.en) + '. ' + esc(ti.en) + ' had <b>' + ti.items + '</b> item' + (ti.items === 1 ? '' : 's') + ' and got <b>' + ti.blocks + '</b> of your blocks: you did <b>' + ti.you + '</b> yourself, gave <b>' + ti.gave + '</b> to someone, your heads did <b>' + ti.heads + '</b> without you, <b>' + ti.nobody + '</b> had nobody.</p>';
    return '<p class="lab10 b10-ph">Each card: who dealt with the items, your own time, then the weeks, darker for more items.</p><div class="b10"><div class="b10-in">' + head + rows + tot + '</div></div>' + sum;
  }
  function wbwHtml(R) {
    var W = R.wbw, mx = Math.max.apply(null, W.map(function (x) { return x.you + x.gave + x.heads + x.nobody; }).concat([1])), unit = Math.max(2, Math.min(12, Math.floor(96 / mx))), T = R.board.tot;
    var sel = Math.max(0, Math.min(W.length - 1, UI.rp10w == null ? W.length - 1 : UI.rp10w));
    var leg = '<div class="w10-leg">' + E.WHO10.map(function (k) { return '<span>' + key(k) + esc(E.WHO10_EN[k]) + ' <b>' + T[k] + '</b></span>'; }).join('') + '</div>';
    var cols = W.map(function (x, i) {
      var n = x.you + x.gave + x.heads + x.nobody;
      return '<button class="w10-c' + (x.auto ? ' auto' : '') + '" data-act="rp10Week" data-i="' + i + '" aria-label="' + esc(wkLabel(x.w)) + ': ' + n + ' items"><b class="n">' + n + '</b><span class="stk">' + E.WHO10.map(function (k) { return x[k] ? '<i style="height:' + (x[k] * unit) + 'px;background:' + WHO_C[k] + '"></i>' : ''; }).join('') +
        '</span><span class="l">' + esc(String(x.w)) + '</span><span class="l c ' + (x.cash >= 0 ? 'u10' : 'd10') + '">' + (x.cash >= 0 ? '▲' : '▼') + '<span class="amt"> ' + shortB(x.cash) + '</span></span><span class="l">' + x.blocks + '</span></button>';
    }).join('');
    return '<div class="card10 w10">' + leg + '<div class="w10-g"><span class="w10-c lc"><span class="n">Items</span><span class="stk"></span><span class="l">' + (R.year ? 'Weeks' : 'Week') + '</span><span class="l">Cash</span><span class="l">Your blocks</span></span>' + cols + '</div>' +
      '<div class="w10-step"><button class="btn" data-act="rp10WeekStep" data-v="-1" aria-label="Previous week"' + (sel ? '' : ' disabled') + '>' + ico(IC.back, 16) + '</button><b>' + esc(wkLabel(W[sel].w)) + '</b><button class="btn" data-act="rp10WeekStep" data-v="1" aria-label="Next week"' + (sel < W.length - 1 ? '' : ' disabled') + '>' + ico(IC.next, 16) + '</button><button class="btn" data-act="rp10Week" data-i="' + sel + '">Open ' + esc(wkLabel(W[sel].w).toLowerCase()) + '</button></div>' +
      '<p class="lab10 w10-note"><span class="w10-ph">Arrows show cash up or down; the amount shows when you open the week. </span>Shaded weeks ran on Auto. Your blocks: how many of your calendar blocks went to people, teams and your own work.</p></div>';
  }
  function lensCard10(S, R, L) {
    var ks = R.keys[L.id] || [], top = '';
    if (!L.ok) return '<section class="l10 rp9-lens wait" data-l="' + L.id + '"><header>' + ico(IC[L.ic], 18) + '<b>' + esc(L.en) + '</b></header><div class="rp-need">' + ico(IC.info, 14) + ' Not enough yet: ' + esc(L.opp) + '.</div></section>';
    if (L.dial) top = H9.dialHtml(L.dial);
    else if (L.bars) { var a = Math.max(1, L.bars.acts || 1); top = '<div class="l10-two">' + [['Results', L.bars.res], ['People', L.bars.ppl]].map(function (x) { return '<span>' + x[0] + '</span><span class="bar10"><i style="width:' + (x[1].n / a * 100).toFixed(1) + '%"></i></span><b>' + x[1].n + '</b>'; }).join('') + '</div><p class="lab10">your blocks on results subjects and on people subjects</p>'; }
    return '<section class="l10 rp9-lens" data-l="' + L.id + '"><header>' + ico(IC[L.ic], 18) + '<b>' + esc(L.en) + '</b></header>' + top + '<div class="kn10">' + ks.map(function (k) { return '<div>' + H9.numBtn(k.n, k.refs) + '<span>' + esc(k.t) + '</span></div>'; }).join('') + '</div><details class="l10-more"><summary>Details</summary>' + H9.lensBody(S, L, true) + '</details></section>';
  }
  function impactHtml(R) {
    if (!R.impact.length) return '<p class="small muted">No big call yet.</p>';
    return '<div class="m10"><div class="m10-in"><div class="m10-r m10-h"><span>Week</span><span>Decision</span><span>Cash</span><span>People</span><span>Checked first?</span><span>Two weeks later</span></div>' + R.impact.map(function (m) {
      return '<div class="m10-r"><span><span class="pill">W' + m.w + '</span></span><span class="x">' + richIc(m.x) + '</span><span data-l="Cash" class="mono">' + (m.cash ? arrow(m.cashDir) + esc(E.money(m.cash)) : esc(E.money(0))) + '</span><span data-l="People">' + arrow(m.ppl.dir) + esc(m.ppl.t) + '</span><span data-l="Checked first?"' + (m.chk ? '' : ' class="d10"') + '>' +
        (m.chk ? '<b>Yes</b> · ' + esc(m.chkBy.en) + (m.chkBy.w ? ', week ' + m.chkBy.w : '') : 'No · ' + esc(m.no)) + '</span><span data-l="Two weeks later">' + esc(m.later) + '</span></div>';
    }).join('') + '</div></div>';
  }
  U.reportCard10 = function (S) {
    U.reportCard9(S);                       /* fills the refs store and the parts this card keeps: play line, level note, outcome band */
    var R = E.report10(S), P = UI.rp9P || {}, Lv = U.LVL8[R.level]; UI.rp10R = R;
    var head = '<h3>' + ico(IC.report8, 15) + ' Your ' + R.weeks + ' week' + (R.weeks === 1 ? '' : 's') + ', in numbers <span class="pill ' + Lv[1] + '">' + Lv[0] + '</span><span class="rp10-acts"><button class="btn small" data-act="rp10Guide">' + ico(IC.book, 14) + ' How to read this report</button><button class="btn small" data-act="rpPdf" data-tip="A presentation-style PDF of this report">' + ico(IC.pdf8, 14) + ' Export PDF</button></span></h3>';
    var body = P.top || '';
    if (R.level !== 'none') {
      body += '<h4>Where your attention went</h4><p class="small muted">One row per subject. Read it left to right: how many items the subject had, who dealt with them, how many of your calendar blocks it got, and in which weeks. Tap a row for the list.</p>' + boardHtml(R);
      body += '<h4>Week by week</h4><p class="small muted">The same ' + R.board.tot.items + ' items, one column per ' + (R.year ? '4 weeks' : 'week') + '. Tap a column to see each item and who dealt with it.</p>' + wbwHtml(R);
      body += '<h4>Six lenses</h4><p class="small muted">A dial is a style, not a grade. The key numbers under it are counted from what you did. Tap a number for what is behind it.</p><div class="l10s rp9-lenses">' + R.lenses.map(function (L) { return lensCard10(S, R, L); }).join('') + '</div>';
      body += '<h4>Most impactful decisions</h4><p class="small muted">Ranked by the cash and people each one moved directly. Green up, red down.</p>' + impactHtml(R);
      body += '<h4>' + ico(IC.hands9, 14) + ' Hands-off weeks</h4>' + (R.hands.length ? '<ul class="rp9-hands">' + R.hands.map(function (x) { return '<li><span class="pill">W' + x.w + '</span><b>' + esc(x.kind) + '</b><span>' + (x.cash != null ? 'cash ' + (x.cash >= 0 ? '+' : '-') + E.money(Math.abs(x.cash)) + '. ' : '') + esc(x.moved.join('. ') || 'Nothing else moved that you were told about.') + '</span></li>'; }).join('') + '</ul>' : '<p class="small muted">None: every week had a decision or a block of yours.</p>');
    }
    return '<div class="card rp-card rp9 rp10" id="the-report">' + head + body + '</div>';
  };
  U.reportCard8 = U.reportCard10;
  var REC10 = [['check', 'Decisions', 'A click that changes the company: a hire, a pay change, giving a problem to someone, a policy. Logged once, when it takes effect.'], ['cal', 'Your time', 'Every calendar block you book: 20 a week. A 1:1, coaching, a walk on the floor, your own work.'],
    ['eye', 'Looked at', 'What you opened or ticked without changing anything: a profile, a page, a focus. Kept apart from decisions.'], ['flag', 'What came up', 'Every problem, warning, request and incident the company sent you, and who dealt with it: you, someone you gave it to, a head, or nobody.']];
  U.guide10 = function () {
    return '<p class="g10-lead">Nothing here is a grade. The report counts what you did in the game and shows it back to you through six lenses.</p><h4>What the game records</h4><div class="g10-rec">' + REC10.map(function (r) { return '<div>' + ico(IC[r[0]], 20) + '<span><b>' + r[1] + '</b><p>' + r[2] + '</p></span></div>'; }).join('') + '</div>' +
      '<h4>The six lenses</h4><div class="g10-t"><div class="g10-r g10-h"><span>Lens</span><span>What it shows</span><span>What it counts</span><span>The two ends</span></div>' + E.GUIDE10.map(function (g) { var L = E.LENS9_OF[g.id];
        return '<div class="g10-r"><span class="ln">' + ico(IC[L.ic], 18) + esc(L.en) + '</span><span data-l="What it shows">' + esc(g.shows) + '</span><span data-l="What it counts">' + esc(g.counts) + '</span><span data-l="The two ends">' + g.ends.map(function (e) { return '<span class="pill">' + esc(e) + '</span>'; }).join(' ') + (g.bars ? '<small>two bars, not a dial</small>' : '') + '</span></div>'; }).join('') + '</div>' +
      '<h4>Three rules</h4><ol class="g10-rules"><li><b>A dial is a style, not a grade.</b> Both ends can win. The key numbers under each dial show what your style cost or earned.</li><li><b>Every number opens its list.</b> Tap it to see the decisions, blocks or items behind it, with the week.</li><li><b>Hidden numbers appear only here.</b> Morale, stress and the cause behind a warning stay hidden while you play, as they would in a real company.</li></ol>';
  };
  U.dialogs.rp10Guide = function () { return dlg('How to read this report', 'Page 1 of the report', U.guide10(), '<span class="top-gap"></span><button class="btn primary" data-act="closeDlg">Close</button>', true); };
  U.ACT.rp10Guide = function () { UI.dlg = { type: 'rp10Guide' }; render(); };
  function whoCell(it) {
    var t = it.who === 'you' ? 'You, yourself' + (it.blocks ? ' · ' + it.blocks + (it.blocks === 1 ? ' block' : ' blocks') : '') : it.who === 'gave' ? 'You gave it to someone' : it.who === 'heads' ? (it.byName ? esc(it.byName) + ', without you' : 'A head, without you') + (it.sat ? ' (sat on it)' : '') : it.who === 'auto' ? 'On Auto' : 'Nobody yet';
    return '<span class="who10">' + key(it.who) + '<span>' + t + '</span></span>';
  }
  function whenPill(it) { return '<span class="pill' + (it.open && it.who === 'nobody' ? ' open10' : '') + '">' + (it.open && it.who === 'nobody' ? 'Open' : 'W' + it.w + ' ' + day3(it.d)) + '</span>'; }
  function itemRow(it) { return '<div class="i10-r"><span>' + whenPill(it) + '</span><span class="x">' + richIc(it.x) + '</span>' + whoCell(it) + '<span class="mono c">' + (it.cash ? arrow(it.cashD < 0 ? 'down' : it.cashD > 0 ? 'up' : null) + esc(E.money(it.cash)) : '') + '</span></div>'; }
  U.dialogs.rp10Subj = function (S, d) {
    var R = UI.rp10R || E.report10(S), sj = d.subj && E.SUBJ10_OF[d.subj] ? d.subj : 'all', tab = d.tab === 'looked' ? 'looked' : 'did';
    var its = R.items.filter(function (x) { return sj === 'all' || x.subj === sj; }), lk = R.looked.filter(function (x) { return sj === 'all' || x.subj === sj; });
    var row = sj === 'all' ? R.board.tot : R.board.rows.filter(function (r) { return r.subj === sj; })[0], opts = [['all', 'All', R.board.tot.items]].concat(R.board.rows.map(function (r) { return [r.subj, r.en, r.items]; }));
    var sw = '<div class="s10-chips">' + opts.map(function (o) { return '<button class="chip' + (o[0] === sj ? ' on' : '') + '" data-act="rp10Subj" data-v="' + o[0] + '">' + esc(o[1]) + ' <b>' + o[2] + '</b></button>'; }).join('') + '</div><label class="s10-sel"><span class="lab10">Subject</span><select data-chg="dlgSet" data-f="subj">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sj ? ' selected' : '') + '>' + esc(o[1]) + ' (' + o[2] + ')</option>'; }).join('') + '</select></label>';
    var cnt = '<div class="c10"><span class="chip10">Items <b>' + row.items + '</b></span>' + E.WHO10.map(function (k) { return '<span class="chip10">' + key(k) + esc(E.WHO10_EN[k]) + ' <b>' + row[k] + '</b></span>'; }).join('') + '<span class="chip10">Your time <b>' + row.blocks + '</b> blocks</span></div>';
    var tabs = '<div class="t10"><button class="' + (tab === 'did' ? 'on' : '') + '" data-act="rp10Tab" data-v="did">Decisions and actions <b>' + its.length + '</b></button><button class="' + (tab === 'looked' ? 'on' : '') + '" data-act="rp10Tab" data-v="looked">Looked at <b>' + lk.length + '</b></button></div>';
    var lim = 200, list = tab === 'did' ? (its.length ? '<div class="i10"><div class="i10-r i10-h"><span>When</span><span>What was done</span><span>Who did it</span><span class="c">Cash moved</span></div>' + its.slice(0, lim).map(itemRow).join('') + '</div>' + (its.length > lim ? '<p class="lab10">Showing the first ' + lim + ' of ' + its.length + '. The PDF lists them all.</p>' : '') : '<p class="small muted">Nothing on this subject.</p>')
      : '<p class="lab10">Opened or ticked, nothing changed. Never counted as a decision.</p>' + (lk.length ? '<div class="i10"><div class="i10-r i10-h"><span>When</span><span>What you looked at</span><span>Around which decision</span><span class="c">Time on it</span></div>' + lk.slice(0, lim).map(function (l) {
        return '<div class="i10-r"><span><span class="pill">W' + l.w + ' ' + day3(l.d) + '</span></span><span class="x"><span class="tic">' + ico(IC.eye, 14) + '</span>' + esc(l.x) + (l.n > 1 ? ' (' + l.n + ' times)' : '') + '</span><span class="lab10">' + esc(l.near || '') + '</span><span class="mono c">' + (l.ms ? dur(l.ms) : '') + '</span></div>'; }).join('') + '</div>' : '<p class="small muted">Nothing looked at on this subject.</p>');
    return dlg(sj === 'all' ? 'All subjects' : E.SUBJ10_OF[sj].en, 'Every item, who dealt with it, and what was only looked at', sw + cnt + tabs + list, '<span class="top-gap"></span><button class="btn primary" data-act="closeDlg">Close</button>', true);
  };
  U.ACT.rp10Subj = function (d) { UI.dlg = { type: 'rp10Subj', subj: d.v, tab: UI.dlg && UI.dlg.type === 'rp10Subj' ? UI.dlg.tab : 'did' }; render(); };
  U.ACT.rp10Tab = function (d) { if (UI.dlg) { UI.dlg.tab = d.v; render(); } };
  U.dialogs.rp10Week = function (S, d) {
    var R = UI.rp10R || E.report10(S), i = Math.max(0, Math.min(R.wbw.length - 1, +d.i || 0)), x = R.wbw[i], lo = R.year ? i * 4 + 1 : i + 1, hi = R.year ? Math.min(R.weeks, i * 4 + 4) : i + 1, n = x.you + x.gave + x.heads + x.nobody, bl = {};
    var its = R.items.filter(function (it) { var w = Math.max(1, Math.min(R.weeks, it.w)); return w >= lo && w <= hi; });
    (E.r10(S).blk || []).forEach(function (b) { if (b.w >= lo && b.w <= hi && b.subj) bl[b.subj] = (bl[b.subj] || 0) + 1; });
    var step = '<div class="w10-nav"><button class="btn" data-act="rp10Week" data-i="' + (i - 1) + '"' + (i ? '' : ' disabled') + ' aria-label="Previous week">' + ico(IC.back, 16) + '</button><b>' + esc(wkLabel(x.w)) + '</b><button class="btn" data-act="rp10Week" data-i="' + (i + 1) + '"' + (i < R.wbw.length - 1 ? '' : ' disabled') + ' aria-label="Next week">' + ico(IC.next, 16) + '</button><span class="lab10">' + n + ' item' + (n === 1 ? '' : 's') + ' · cash ' + arrow(x.cash >= 0 ? 'up' : 'down') + esc(E.money(Math.abs(x.cash))) + ' · ' + x.blocks + ' of your blocks' + (x.auto ? ' · ran on Auto' : '') + '</span></div>';
    var list = its.length ? '<div class="i10"><div class="iw10-r i10-h"><span>Item</span><span>Who dealt with it</span></div>' + its.map(function (it) { return '<div class="iw10-r"><span class="x">' + richIc(it.x) + '</span>' + whoCell(it) + '</div>'; }).join('') + '</div>' : '<p class="small muted">Nothing came up and nothing was decided.</p>';
    var chips = '<div class="c10"><span class="lab10">Your ' + x.blocks + ' blocks</span>' + E.SUBJ10.filter(function (s) { return bl[s.id]; }).sort(function (a, b) { return bl[b.id] - bl[a.id]; }).map(function (s) { return '<span class="chip10">' + esc(s.en) + ' <b>' + bl[s.id] + '</b></span>'; }).join('') + '</div>';
    return dlg('Week by week', 'One column opened: each item and who dealt with it', step + list + chips, '<span class="top-gap"></span><button class="btn primary" data-act="closeDlg">Close</button>', true);
  };
  U.ACT.rp10Week = function (d) { var R = UI.rp10R; if (!R) return; var i = Math.max(0, Math.min(R.wbw.length - 1, +d.i || 0)); UI.rp10w = i; UI.dlg = { type: 'rp10Week', i: i }; render(); };
  U.ACT.rp10WeekStep = function (d) { var R = UI.rp10R; if (!R) return; var cur = UI.rp10w == null ? R.wbw.length - 1 : UI.rp10w; UI.rp10w = Math.max(0, Math.min(R.wbw.length - 1, cur + (+d.v || 0))); render(); };

    /* ---------- Task 5: the PDF in the same order as the screen: how to read, what happened, attention, week by week, lenses, most impactful decisions, hands-off weeks, every item ---------- */
  U.reportPdf10 = function (S, jsPDF, opts) {
    opts = opts || {};
    var R = E.report10(S), doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), PW = 297, PH = 210, mx = 16, page = 1, latin = U.latin8;
    var INK = '#172629', INK2 = '#496366', INK3 = '#879899', RULE = '#D4DCDB', PAPER = '#F1F4F3', GOLD = '#D1BB71', UP = '#3A6230', DN = '#B2432E';
    function rgb(h0) { h0 = h0.replace('#', ''); return [parseInt(h0.slice(0, 2), 16), parseInt(h0.slice(2, 4), 16), parseInt(h0.slice(4, 6), 16)]; }
    function fill(c) { var a = rgb(c); doc.setFillColor(a[0], a[1], a[2]); }
    function stroke(c) { var a = rgb(c); doc.setDrawColor(a[0], a[1], a[2]); }
    function ink(c) { var a = rgb(c); doc.setTextColor(a[0], a[1], a[2]); }
    function txt(s, x, y, o) { o = o || {}; doc.setFont('helvetica', o.b ? 'bold' : 'normal'); doc.setFontSize(o.size || 9); ink(o.c || INK); doc.text(latin(String(s)), x, y, { align: o.align || 'left', maxWidth: o.w || undefined }); }
    function wrap(s, w, size, b) { doc.setFont('helvetica', b ? 'bold' : 'normal'); doc.setFontSize(size || 9); return doc.splitTextToSize(latin(String(s)), w); }
    function lines(ls, x, y, o) { o = o || {}; var lh = (o.size || 9) * .42; ls.forEach(function (l, i) { txt(l, x, y + i * lh, o); }); return ls.length * lh; }
    function box(x, y, w, h, c, r) { fill(c); doc.roundedRect(x, y, w, h, r == null ? 2 : r, r == null ? 2 : r, 'F'); }
    function frame(x, y, w, h) { stroke(RULE); doc.setLineWidth(.3); doc.roundedRect(x, y, w, h, 2, 2, 'S'); }
    function rule(y) { stroke(RULE); doc.setLineWidth(.2); doc.line(mx, y, PW - mx, y); }
    function tri(x, y, up) { fill(up ? UP : DN); if (up) doc.triangle(x, y, x + 2.4, y, x + 1.2, y - 2.2, 'F'); else doc.triangle(x, y - 2.2, x + 2.4, y - 2.2, x + 1.2, y, 'F'); }
    function foot() {
      rule(PH - 12); txt('People Ops report - ' + D.COMPANY.en + ' - ' + R.mode + (opts.who ? ' - ' + opts.who : ''), mx, PH - 7, { size: 7.5, c: INK3 });
      txt('Counted from the game record. Not a rating of the player.', PW - mx - 12, PH - 7, { size: 7.5, c: INK3, align: 'right' }); txt(String(page), PW - mx, PH - 7, { size: 7.5, c: INK2, align: 'right' });
    }
    function head(title, sub) { fill(GOLD); doc.rect(mx, 14, 3, 11, 'F'); txt(title, mx + 7, 21.5, { b: 1, size: 20 }); if (sub) txt(sub, mx + 7, 28, { size: 9.5, c: INK2 }); if (opts.early) { box(PW - mx - 62, 14, 62, 9, '#F5EFDA', 2); txt('Early read, week ' + R.lastW, PW - mx - 31, 20, { size: 9, b: 1, c: '#5E4C17', align: 'center' }); } }
    function next(title, sub) { foot(); doc.addPage(); page++; head(title, sub); }
    function money(v) { return latin(E.money(v)); }
    var CW = PW - 2 * mx, y, i;
    /* 1. how to read */
    head('How to read this report', 'Nothing here is a grade. The report counts what you did in the game and shows it back through six lenses.');
    var rec = [['Decisions', 'A click that changes the company: a hire, a pay change, giving a problem to someone, a policy. Logged once, when it takes effect.'], ['Your time', 'Every calendar block you book: 20 a week. A 1:1, coaching, a walk on the floor, your own work.'], ['Looked at', 'What you opened or ticked without changing anything: a profile, a page, a focus. Kept apart from decisions.'], ['What came up', 'Every problem, warning, request and incident the company sent you, and who dealt with it: you, someone you gave it to, a head, or nobody.']];
    rec.forEach(function (r, k) { var x = mx + (k % 2) * (CW / 2 + 2), yy = 34 + Math.floor(k / 2) * 19; frame(x, yy, CW / 2 - 2, 17); txt(r[0], x + 4, yy + 6, { b: 1, size: 10 }); lines(wrap(r[1], CW / 2 - 10, 8), x + 4, yy + 10.5, { size: 8, c: INK2 }); });
    y = 78; txt('Lens', mx, y, { size: 7.5, c: INK3 }); txt('What it shows', mx + 52, y, { size: 7.5, c: INK3 }); txt('What it counts', mx + 106, y, { size: 7.5, c: INK3 }); txt('The two ends', mx + 228, y, { size: 7.5, c: INK3 }); y += 2;
    E.GUIDE10.forEach(function (g) { rule(y); var L = E.LENS9_OF[g.id], a = wrap(g.shows, 50, 8), b = wrap(g.counts, 118, 8), hh = Math.max(a.length, b.length, 2) * 3.4 + 3; txt(L.en, mx, y + 5, { b: 1, size: 9 }); lines(a, mx + 52, y + 5, { size: 8 }); lines(b, mx + 106, y + 5, { size: 8, c: INK2 }); txt(g.ends[0], mx + 228, y + 5, { size: 8 }); txt(g.ends[1], mx + 228, y + 8.6, { size: 8 }); y += hh; });
    rule(y); txt('A dial is a style, not a grade: both ends can win. Hidden numbers (morale, stress, the cause behind a warning) appear only in the report, after the run.', mx, y + 6, { size: 8, c: INK2 });
    /* 2. what happened */
    next('What happened', U.coverLine8(R) + ' - weeks auto-run: ' + R.play.auto + ' - actions on people: ' + R.play.pplActs);
    var O = R.outcome, tiles = [[O.obj.en || 'Objective', Math.round(O.obj.start * 100) + '%', Math.round(O.obj.end * 100) + '%'], ['Cash', money(O.cash[0]), money(O.cash[1])], ['Profit, 4 weeks', money(O.profit[0]), money(O.profit[1])]].concat(O.coh ? [['Cohesion', String(O.coh[0]), String(O.coh[1])]] : []).concat([['Lost to failed tasks', null, money(O.lost)]]);
    var tw = (CW - (tiles.length - 1) * 4) / tiles.length;
    tiles.forEach(function (t, k) { var x = mx + k * (tw + 4); box(x, 36, tw, 24, PAPER); txt(t[0], x + 4, 43, { size: 8, c: INK2 }); txt((t[1] == null ? '' : t[1] + '  >  ') + t[2], x + 4, 52, { b: 1, size: tw < 50 ? 9.5 : 11 }); });
    y = 70; txt('Key people who left', mx, y, { b: 1, size: 10 }); y += 6;
    if (!O.exits.length) { txt('None.', mx, y, { size: 9, c: INK2 }); y += 6; }
    O.exits.slice(0, 8).forEach(function (x) { var s = x.name + ', ' + x.pos + ', week ' + x.w + '. ' + (x.outside ? 'Resigned: ' + x.outside + '. ' : x.why === 'contract' ? 'Contract ended. ' : x.why === 'released' ? 'Let go. ' : 'Resigned. ') + (x.top ? 'Top quarter by output. ' : '') + (x.contact ? 'You had contact in the 4 weeks before.' : 'No contact with you in the 4 weeks before.'); y += lines(wrap(s, CW, 9), mx, y, { size: 9 }) + 2; });
    if (O.market && O.market.length) { y += 4; txt('Outside your control', mx, y, { b: 1, size: 10 }); y += 6; y += lines(wrap(O.market.map(function (m) { return 'W' + m.w + ' ' + m.x; }).join('  |  '), CW, 8.5), mx, y, { size: 8.5, c: INK2 }); }
    if (R.level !== 'none') {
      /* 3. where your attention went */
      next('Where your attention went', 'One row per subject: how many items it had, who dealt with them, how many of your calendar blocks it got, and in which weeks.');
      var cx = [mx, mx + 70, mx + 88, mx + 110, mx + 134, mx + 158, mx + 182, mx + 210], B = R.board, mxW = 1; B.rows.forEach(function (r) { r.wk.forEach(function (n) { if (n > mxW) mxW = n; }); });
      y = 40; ['Subject', 'Items', 'You did it', 'You gave it', 'Heads did it', 'Nobody yet', 'Your blocks', R.year ? 'Weeks, by 4' : 'Weeks 1 to ' + R.wbw.length].forEach(function (hh, k) { txt(hh, cx[k], y, { size: 7.5, c: INK3 }); });
      txt('yourself', cx[2], y + 3, { size: 7.5, c: INK3 }); txt('to someone', cx[3], y + 3, { size: 7.5, c: INK3 }); txt('without you', cx[4], y + 3, { size: 7.5, c: INK3 }); y += 6;
      function brow(r, name, bold) {
        rule(y); txt(name, cx[0], y + 6.5, { b: 1, size: 9.5 }); [r.items, r.you, r.gave, r.heads, r.nobody].forEach(function (n, k) { txt(String(n), cx[k + 1] + 8, y + 6.5, { b: k === 0 || bold, size: 10, align: 'right', c: n ? (k === 4 ? DN : INK) : INK3 }); });
        txt(String(r.blocks), cx[6] + 10, y + 6.5, { b: 1, size: 10, align: 'right' }); txt('of ' + B.of, cx[6] + 12, y + 6.5, { size: 7.5, c: INK3 });
        if (r.wk) { var cw = Math.min(5, (PW - mx - cx[7]) / r.wk.length); r.wk.forEach(function (n, k) { var lv = !n ? 0 : n >= mxW * .67 ? 3 : n >= mxW * .34 ? 2 : 1; box(cx[7] + k * cw, y + 2.6, cw - .6, 5, ['#E5EBEA', '#B5C4C2', '#6F8A8C', '#172629'][lv], .6); }); }
        y += 10;
      }
      B.rows.forEach(function (r) { brow(r, r.en); }); box(mx, y, CW, 10, PAPER, 1.5); brow(B.tot, 'All subjects', true);
      var tb = B.rows.slice().sort(function (a, b) { return b.blocks - a.blocks; })[0], ti = B.rows.slice().sort(function (a, b) { return b.items - a.items; })[0];
      lines(wrap(tb.blocks + ' of your ' + B.tot.blocks + ' blocks went to ' + tb.en + '. ' + ti.en + ' had ' + ti.items + ' items and got ' + ti.blocks + ' of your blocks: you did ' + ti.you + ' yourself, gave ' + ti.gave + ' to someone, your heads did ' + ti.heads + ' without you, ' + ti.nobody + ' had nobody.', CW, 9.5), mx, y + 8, { size: 9.5 });
      /* 4. week by week */
      next('Week by week', 'The same ' + B.tot.items + ' items, one column per ' + (R.year ? '4 weeks' : 'week') + ': who dealt with them, cash, and your blocks.');
      var W = R.wbw, wcol = (CW - 30) / W.length, base = 128, mxN = Math.max.apply(null, W.map(function (x) { return x.you + x.gave + x.heads + x.nobody; }).concat([1])), un = Math.min(7, 78 / mxN);
      E.WHO10.forEach(function (k, n) { box(mx + n * 66, 36, 3.2, 3.2, WHO_C[k], .6); txt(E.WHO10_EN[k] + '  ' + B.tot[k], mx + n * 66 + 5, 39, { size: 8.5 }); });
      txt('Items', mx, 47, { size: 8, c: INK3 }); txt(R.year ? 'Weeks' : 'Week', mx, base + 7, { size: 8, c: INK3 }); txt('Cash', mx, base + 14, { size: 8, c: INK3 }); txt('Your blocks', mx, base + 21, { size: 8, c: INK3 });
      W.forEach(function (x, k) {
        var xx = mx + 30 + k * wcol, n = x.you + x.gave + x.heads + x.nobody, yy = base, bw = Math.min(14, wcol - 3), bx = xx + (wcol - bw) / 2;
        if (x.auto) box(xx + .5, 42, wcol - 1, base - 42 + 24, PAPER, 1.5);
        txt(String(n), xx + wcol / 2, 47, { b: 1, size: 9.5, align: 'center' });
        E.WHO10.forEach(function (who) { if (!x[who]) return; var hh = x[who] * un; yy -= hh; box(bx, yy + .3, bw, Math.max(.6, hh - .6), WHO_C[who], .8); });
        txt(String(x.w), xx + wcol / 2, base + 7, { size: 8.5, align: 'center' });
        tri(xx + wcol / 2 - 6.5, base + 14, x.cash >= 0); txt(shortB(x.cash), xx + wcol / 2 + 4, base + 14, { size: 7.5, align: 'right', c: x.cash >= 0 ? UP : DN, b: 1 });
        txt(String(x.blocks), xx + wcol / 2, base + 21, { size: 8.5, align: 'center' });
      });
      txt('Shaded columns ran on Auto. Your blocks: how many of your calendar blocks went to people, teams and your own work.', mx, base + 31, { size: 8, c: INK2 });
      /* 5. six lenses */
      next('Six lenses', 'A dial is a style, not a grade. The key numbers under it are counted from what you did.');
      var lw = (CW - 8) / 3, lh = 72;
      R.lenses.forEach(function (L, k) {
        var x = mx + (k % 3) * (lw + 4), yy = 36 + Math.floor(k / 3) * (lh + 4), ks = R.keys[L.id] || [], ty;
        frame(x, yy, lw, lh); txt(L.en, x + 4, yy + 7, { b: 1, size: 11 });
        if (!L.ok) { lines(wrap('Not enough yet: ' + L.opp + '.', lw - 8, 8.5), x + 4, yy + 15, { size: 8.5, c: INK2 }); return; }
        if (L.dial) { var d = L.dial, tot = d.ln + d.rn, at = tot ? d.rn / tot : .5;
          txt(d.ln + '  ' + d.l, x + 4, yy + 15, { b: 1, size: 9 }); txt(d.r + '  ' + d.rn, x + lw - 4, yy + 15, { b: 1, size: 9, align: 'right' });
          box(x + 4, yy + 18, lw - 8, 1.8, '#E5EBEA', .9); box(x + 4 + (lw - 8) * at - .6, yy + 16.6, 1.2, 4.6, INK, .4);
          lines(wrap(d.lsub, lw / 2 - 6, 7), x + 4, yy + 25, { size: 7, c: INK2 }); var rs = wrap(d.rsub, lw / 2 - 6, 7); rs.forEach(function (l, n) { txt(l, x + lw - 4, yy + 25 + n * 2.94, { size: 7, c: INK2, align: 'right' }); }); ty = yy + 38;
        } else if (L.bars) { var a = Math.max(1, L.bars.acts || 1); [['Results', L.bars.res.n], ['People', L.bars.ppl.n]].forEach(function (b, n) { txt(b[0], x + 4, yy + 16 + n * 7, { b: 1, size: 9 }); box(x + 24, yy + 13.6 + n * 7, lw - 42, 2.4, '#E5EBEA', 1.2); box(x + 24, yy + 13.6 + n * 7, Math.max(.8, (lw - 42) * b[1] / a), 2.4, INK, 1.2); txt(String(b[1]), x + lw - 4, yy + 16 + n * 7, { size: 9, align: 'right' }); });
          txt('your blocks on results subjects and on people subjects', x + 4, yy + 31, { size: 7, c: INK2 }); ty = yy + 38; }
        else ty = yy + 16;
        ks.forEach(function (kk, n) { stroke(RULE); doc.setLineWidth(.2); doc.line(x + 4, ty + n * 10 - 3, x + lw - 4, ty + n * 10 - 3); txt(kk.n, x + 4, ty + n * 10 + 3, { b: 1, size: 12 }); lines(wrap(kk.t, lw - 36, 8), x + 30, ty + n * 10 + 2.4, { size: 8, c: INK2 }); });
      });
      /* 6. most impactful decisions */
      next('Most impactful decisions', 'Ranked by the cash and people each one moved directly.');
      var ix = [mx, mx + 16, mx + 128, mx + 158, mx + 196, mx + 246]; y = 40; ['Week', 'Decision', 'Cash', 'People', 'Checked first?', 'Two weeks later'].forEach(function (hh, k) { txt(hh, ix[k], y, { size: 7.5, c: INK3 }); }); y += 3;
      if (!R.impact.length) txt('No big call yet.', mx, y + 8, { size: 9, c: INK2 });
      R.impact.forEach(function (m) {
        rule(y); var ls = wrap(m.x, 106, 8.5), cs = wrap(m.chk ? 'Yes: ' + m.chkBy.en + (m.chkBy.w ? ', week ' + m.chkBy.w : '') : 'No: ' + m.no, 46, 8.5), hh = Math.max(ls.length, cs.length, 1) * 3.6 + 5;
        txt('W' + m.w, ix[0], y + 6, { b: 1, size: 9 }); lines(ls, ix[1], y + 6, { size: 8.5 });
        if (m.cash && m.cashDir) tri(ix[2], y + 6, m.cashDir === 'up'); txt(money(m.cash), ix[2] + (m.cash && m.cashDir ? 4 : 0), y + 6, { size: 8.5 });
        if (m.ppl.dir) tri(ix[3], y + 6, m.ppl.dir === 'up'); lines(wrap(m.ppl.t, 34, 8.5), ix[3] + (m.ppl.dir ? 4 : 0), y + 6, { size: 8.5 });
        lines(cs, ix[4], y + 6, { size: 8.5, c: m.chk ? INK : DN }); txt(m.later, ix[5], y + 6, { size: 8.5 }); y += hh;
      });
      /* 7. hands-off weeks */
      next('Hands-off weeks', 'Weeks with no decision and no block of yours, and weeks run on Auto.');
      y = 40; if (!R.hands.length) txt('None: every week had a decision or a block of yours.', mx, y, { size: 9.5, c: INK2 });
      R.hands.slice(0, 22).forEach(function (x) { var s = 'W' + x.w + '  ' + x.kind + '. ' + (x.cash != null ? 'Cash ' + (x.cash >= 0 ? '+' : '-') + E.money(Math.abs(x.cash)) + '. ' : '') + (x.moved.join('. ') || 'Nothing else moved that you were told about.'); y += lines(wrap(s, CW, 9), mx, y, { size: 9 }) + 2.5; });
    }
    /* 8. every item, by subject */
    next('Appendix: every item, by subject', 'What was done, by whom, and the cash it moved. Items on Auto are listed and not counted.');
    y = 38; var ax = [mx, mx + 22, mx + 190, mx + 244];
    function room(hh, title) { if (y + hh > PH - 18) { next('Appendix: every item, by subject', title ? title + ', continued' : ''); y = 38; } }
    var WHO_T = { you: 'You, yourself', gave: 'You gave it to someone', heads: 'A head, without you', nobody: 'Nobody yet', auto: 'On Auto' };
    E.SUBJ10.forEach(function (s) {
      var its = R.items.filter(function (x) { return x.subj === s.id; }); if (!its.length) return;
      room(16, s.en); box(mx, y, CW, 7, PAPER, 1.5); txt(s.en + '  (' + its.length + ')', mx + 3, y + 5, { b: 1, size: 9.5 }); y += 10;
      its.forEach(function (it) {
        var ls = wrap(it.x, 164, 8), hh = ls.length * 3.4 + 2; room(hh, s.en);
        txt(it.open && it.who === 'nobody' ? 'Open' : 'W' + it.w + ' ' + day3(it.d), ax[0], y + 3, { size: 8, c: INK2 }); lines(ls, ax[1], y + 3, { size: 8 });
        box(ax[2], y + .6, 2.6, 2.6, WHO_C[it.who], .5); txt((it.who === 'heads' && it.byName ? it.byName + ', without you' : WHO_T[it.who]) + (it.blocks ? ', ' + it.blocks + (it.blocks === 1 ? ' block' : ' blocks') : ''), ax[2] + 4, y + 3, { size: 8 });
        if (it.cash) txt((it.cashD < 0 ? '- ' : it.cashD > 0 ? '+ ' : '') + money(it.cash), PW - mx, y + 3, { size: 8, align: 'right' });
        y += hh;
      });
      y += 3;
    });
    foot();
    return doc;
  };
  U.reportPdf8 = U.reportPdf10;

})();
