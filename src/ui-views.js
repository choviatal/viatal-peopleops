/* People Ops v0.4 - screens, part 3: profile, Org Explorer (arrows, drag to move), Directory, task dialog, Results. */
(function () {
  'use strict';
  var D = window.PO_DATA, E = window.PO, U = window.PO_UI, UI = U.UI, h = U.h, IC = U.IC;
  var esc = h.esc, baht = h.baht, full = h.full, pc = h.pc, sgn = h.sgn, unit = h.unit, skillName = h.skillName, traitPill = h.traitPill, traitPills = h.traitPills, dots = h.dots, meter = h.meter, dlg = h.dlg, toast = h.toast, save = h.save, ico = h.ico;
  function render() { U.render(); }
  function weeks(n) { return n >= 52 ? (n / 52).toFixed(1) + ' years' : n + ' weeks'; }
  function linkText(S, q, t) {
    if (!t.with) return 'Works alone';
    var c = E.contactOf(S, q, t), who = c ? ' (' + esc(c.name) + ')' : '';
    return (t.link === 'sequential' ? 'Hands over to ' : 'Back and forth with ') + D.DEPTS[t.with].en + who;
  }
  function valueText(t) {
    if (t.kind === 'sell') return 'Earns up to ' + baht(t.amt) + ' of new deals a week';
    if (t.kind === 'deliver') return 'Delivers up to ' + baht(t.amt) + ' of work a week';
    if (t.kind === 'boost') return 'Lifts ' + (t.target === 'all' ? 'every team' : D.DEPTS[t.target].en) + ' by ' + (t.amt * 100).toFixed(1) + '%';
    if (t.kind === 'protect') return 'Protects ' + { client: 'client satisfaction', cash: 'cash (a failure leaks about ' + baht(t.amt * 12000) + ')', compliance: 'against compliance risk', people: 'HR service to staff' }[t.target];
    return 'Leads the team: a failure weakens them as a manager next week';
  }
  function hist(t) { return '<span class="tiles">' + t.hist.map(function (x) { return '<i class="tile ' + (x === 1 ? 'ok' : x === 2 ? 'res' : 'fail') + '" title="' + (x === 1 ? 'Landed' : x === 2 ? 'Rescued by a teammate' : 'Failed') + '"></i>'; }).join('') + '</span>'; }
  function need(S, t) { return t.req + (t.skill === 'dig' ? S.digitalBar : 0); }
  /* one task row: name, the skill it needs against the skill the doer has, who it works with, odds */
  function taskRow(S, q, t, own, pick) {
    var doer = E.doerOf(S, q, t), o = E.taskOdds(S, q, t, doer), lvl = doer ? E.sk(doer, t.skill) : 0, req = need(S, t), sh = E.sharers(S, q, t).map(function (id) { return S.people[id]; }).filter(Boolean);
    var cov = sh.length > 1 ? ' <span class="pill mixed">shared: ' + esc(sh.map(function (x) { return x.name.split(' ')[0]; }).join(', ')) + '</span>' : t.cover && doer && (!own || doer.id !== own.id) ? ' <span class="pill mixed">by ' + esc(doer.name) + '</span>' : '';
    var on = UI.tsel.indexOf(t.id) >= 0;
    return '<div class="task-w' + (on ? ' on' : '') + '">' + (pick ? '<button class="tchk' + (on ? ' on' : '') + '" data-act="tsel" data-id="' + t.id + '" aria-pressed="' + on + '" aria-label="Select ' + esc(t.name) + '" data-tip="Tick to hand this task to someone">' + (on ? '✓' : '') + '</button>' : '') +
      '<button class="task ' + (!doer ? 'un' : lvl < req ? 'weak' : '') + '" data-act="taskInfo" data-id="' + t.id + '"><span>' + esc(t.name) + cov + '</span>' +
      '<small>' + esc(D.SKILL[t.skill].en) + ' ' + dots(lvl, req) + ' ' + lvl + ' / ' + req + (doer ? '' : ' · nobody on it') + '</small>' +
      '<span class="p ' + (o.p < .7 ? 'bad-t' : o.p < .9 ? 'warn-t' : 'good-t') + '">' + (o.auto ? 'auto' : pc(o.p)) + '</span></button></div>';
  }
  function tselBar() { var n = UI.tsel.length; return n ? '<div class="tsel-bar"><b>' + n + ' task' + (n > 1 ? 's' : '') + ' ticked</b><span class="top-gap"></span><button class="btn small" data-act="tselClear">Clear</button><button class="btn small primary" data-act="assignT" data-ic="userplus">Assign to…</button></div>' : ''; }
  U.ACT.tsel = function (d) { var i = UI.tsel.indexOf(d.id); if (i >= 0) UI.tsel.splice(i, 1); else UI.tsel.push(d.id); render(); };
  U.ACT.tselClear = function () { UI.tsel = []; render(); };
  /* tasks this person carries for other seats */
  function carried(S, p) {
    var out = [];
    S.order.forEach(function (id) { var q = S.pos[id]; if (q.holder === p.id) return; q.tasks.forEach(function (t) { if (t.cover === p.id || (t.also && t.also.indexOf(p.id) >= 0)) out.push({ q: q, t: t }); }); });
    return out;
  }

  /* ---------- profile ---------- */
  function quickBar(S, p) {
    var out = !E.inWindow(S, E.locOf(S, p)), dis = E.working(p) ? '' : ' disabled';
    var items = [
      ['oneAsk', '', '1:1', IC.one, 'A 1:1: once or repeating, with a topic', false],
      ['coachAsk', '', 'Coach', IC.coach, 'Coach one of their skills', false],
      ['book', 'data-t="review"', 'Review', IC.review, 'Performance review' + (out ? '. Outside the review period: it raises eyebrows' : ''), out],
      ['book', 'data-t="promo"', 'Promotion', IC.promo, 'Promotion review, needed before a manager seat' + (out ? '. Outside the review period: word gets round' : ''), out],
      ['book', 'data-t="recog"', 'Recognise', IC.recog, 'Recognise them in front of the team', false],
      ['assignFrom', '', 'Move', IC.move, 'Move or promote into a vacant seat', false]
    ];
    return '<div class="quick" role="toolbar" aria-label="Book your time with ' + esc(p.name) + '"><span class="quick-l">Book your time</span>' + items.map(function (x) {
      return '<button class="qb' + (x[5] ? ' warn' : '') + '" data-act="' + x[0] + '" ' + x[1] + ' data-pid="' + p.id + '" title="' + esc(x[4]) + '" aria-label="' + esc(x[4]) + '"' + dis + '>' + ico(x[3], 19) + '<span>' + x[2] + '</span></button>';
    }).join('') + '</div>';
  }
  function relWord(v) { return v >= 60 ? 'Very close' : v >= 35 ? 'Close' : v >= 12 ? 'Friendly' : v <= -60 ? 'Hostile' : v <= -35 ? 'Strained' : v <= -12 ? 'Cool' : 'Neutral'; }
  /* v0.5: one scroll, the facts you decide on first */
  function profile(S, p) {
    var q = E.posOf(S, p), m = E.mgrOf(S, p), known = E.knows(S, p), u = unit(p.dept), note = E.blurb(S, p), sr = E.seriesFor(S, p.id);
    var flags = (p.status === 'notice' ? '<span class="pill bad">' + (p.letgo13 ? 'Leaving in week ' + p.leaveAt : 'Resigned, working notice') + '</span>' : '') + (p.sick > 0 ? (p.offWhy === 'start' ? '<span class="pill info">' + (p.startW13 ? 'Starts week ' + p.startW13 : 'Starts next week') + '</span>' : '<span class="pill bad">Off sick</span>') : '') + (p.ramp > 0 ? '<span class="pill info">New in the seat (' + p.ramp + ' wk)</span>' : '') + h.loadTagP(S, p);
    var head = '<div class="eyebrow">' + esc(u.en) + ' · level ' + p.lvl + '</div><h2>' + esc(p.name) + '</h2><div class="sub-h">' + esc(q ? q.title : '') + (q && q.th ? ' <span class="th">' + esc(q.th) + '</span>' : '') + '</div><div class="chips">' + flags + '</div>' +
      (note.tone && note.tone !== 'ok' ? '<div class="blurb ' + note.tone + '">' + ico(IC.bulb, 14) + '<span>' + h.rich(note.text) + '</span></div>' : '');
    var st = known ? '<div class="stats"><div class="' + (p.morale < 45 ? 'bad' : '') + '"><b>' + Math.round(p.morale) + '</b><span>Morale</span></div><div class="' + (E.shownStress(S, p) > 75 ? 'bad' : '') + '"><b>' + E.shownStress(S, p) + '</b><span>Stress</span></div><div><b>' + Math.round(p.trustCeo) + '</b><span>Trust in you</span></div><div><b>' + Math.round(p.trustMgr) + '</b><span>Trust in manager</span></div></div>'
      : '<div class="note">Not known yet. A 1:1 or a review shows you.</div>';
    var hidden = p.traits.length - p.seen.length;
    var traits = p.seen.map(function (t) { return traitPill(t); }).join('') + (p.misread || []).map(function (t) { return traitPill(t, 'guess'); }).join('') + (hidden > 0 ? '<span class="pill unk" data-tip="Spend time with them to find out">' + hidden + ' unknown</span>' : '');
    var gap = E.payGap(S, p), market = p.base * S.idx.pay * (E.locPay ? E.locPay(S, p) : 1), rw = E.rewards(S, p);
    var pay = '<div class="pay-top"><div class="' + (gap < -.06 ? 'bad' : gap < 0 ? 'warn' : 'good') + '" data-tip="Their whole package against the market package for the seat"><b>' + sgn(gap) + '</b><span>vs market</span></div><div data-tip="What the law says you owe if you let them go now: severance for their service plus a month in place of notice. Game figures; not legal advice."><b>' + baht(E.exitCost(S, p)) + '</b><span>To let go</span></div><div><b>' + baht(p.salary) + '</b><span>Salary a month</span></div></div>' +
      '<dl class="kv"><dt>With benefits</dt><dd class="mono">' + full(rw) + '</dd><dt>Market package</dt><dd class="mono">' + full(market * (1 + D.MARKET_BENEFITS)) + '</dd><dt>Last raise</dt><dd>' + (p.lastRaise ? 'week ' + p.lastRaise : 'none on record') + '</dd></dl>' +
      '<div class="acts"><button class="btn small" data-act="raise" data-pid="' + p.id + '" data-v="0.05">Raise 5%</button><button class="btn small" data-act="raise" data-pid="' + p.id + '" data-v="0.1">Raise 10%</button><button class="btn small" data-act="tab" data-tab="company-hub" data-sub="benefits">Benefits…</button><button class="btn small danger" data-act="fireAsk" data-pid="' + p.id + '">Release</button></div>';
    var facts = '<dl class="kv"><dt>Reports to</dt><dd>' + esc(m.name) + '</dd><dt>With the company</dt><dd>' + weeks(p.tenure) + (p.since > 1 ? ' · hired week ' + p.since : '') + '</dd><dt>Last week</dt><dd>' + (p.lastRate == null ? 'no record yet' : pc(p.lastRate) + ' of tasks landed') + '</dd>' +
      '<dt>1:1 with you</dt><dd>' + (sr ? (sr.every === 2 ? 'every 2 weeks' : 'every week') + (sr.topic ? ' · ' + esc(sr.topic.label) : '') : (p.lastOne ? 'last in week ' + p.lastOne + ' · ' : '') + '<button class="link-btn" data-act="oneAsk" data-pid="' + p.id + '" data-opts="1">set a topic or repeat</button>') + '</dd></dl>' + (U.profile13 ? U.profile13(S, p) : '');;
    var ex = E.extras(S, p), tasks = q ? q.tasks.map(function (t) { return taskRow(S, q, t, p, true); }).join('') : '', car = carried(S, p);
    var ties = [];
    E.people(S).forEach(function (o) { if (o.id !== p.id) { var v = E.tie(S, p.id, o.id); if (Math.abs(v) >= 8) ties.push([o, v]); } });
    ties.sort(function (a, b) { return b[1] - a[1]; });
    var show = ties.slice(0, 4).concat(ties.length > 4 ? ties.slice(-Math.min(3, ties.length - 4)) : []);
    var rel = p.k >= .4 || S.upgrades.hris ? (show.map(function (x) { var v = x[1]; return '<div class="rel v5"><span>' + esc(x[0].name) + ' <span class="muted small">' + esc(unit(x[0].dept).en) + '</span></span><span class="rel-d ' + (v > 0 ? 'pos' : 'neg') + '"><em>' + relWord(v) + '</em><span class="rel-bar"><i style="width:' + Math.min(100, Math.abs(v)) + '%"></i></span><b>' + (v > 0 ? '+' : '') + Math.round(v) + '</b></span></div>'; }).join('') || '<div class="empty">No strong ties either way.</div>') : '<div class="empty">Not known yet.</div>';
    var skills = Object.keys(p.skills).sort(function (a, b) { return p.skills[b].l - p.skills[a].l; }).map(function (id) { return '<div class="sk-row"><span>' + skillName(id) + '</span>' + dots(p.skills[id].l) + '</div>'; }).join('');
    var body = '<h3>How they are doing <span data-tip="How well you know them">' + meter(p.k * 100, p.k >= .5 ? 'good' : 'warn') + '</span></h3>' + st +
      '<div class="chips traits">' + (traits || '<span class="pill unk">No trait discovered yet</span>') + '</div>' +
      (q && q.relief ? '<div class="note">' + ico(IC.userplus, 14) + ' Added at the manager\'s request. ' + (q.reliefNow ? 'Takes about <b>' + q.reliefNow.hrs + ' hours</b> a week off <b>' + q.reliefNow.names.map(esc).join('</b>, <b>') + '</b>' + (/\.$/.test(q.reliefNow.names[q.reliefNow.names.length - 1]) ? '' : '.') : 'Nobody on the team is over a full week, so there is nothing to take off them.') + '</div>' : '') +
      (p.promoHope ? '<div class="note">Reviewed for promotion in week ' + p.promoHope + '. They expect an answer by week ' + (p.promoHope + 8) + '.</div>' : '') +
      (p.mgrSeen ? '<div class="note">Promotion review, week ' + p.promoReview + ': manager potential looks <b>' + (E.mgrEff(S, p) >= .55 ? 'strong' : E.mgrEff(S, p) >= .4 ? 'solid' : 'weak') + '</b>.' + (S.week - p.promoReview > 8 ? ' Older than 8 weeks: redo it before a promotion.' : '') + '</div>' : '') +
      '<h3>Pay</h3>' + pay + '<h3>Facts</h3>' + facts +
      (ex.length ? '<h3>Extra work this week</h3>' + ex.map(function (x) { return '<div class="sk-row"><span data-tip="' + esc(x.src || '') + '">' + esc(x.name) + '</span><span class="mono small">+' + x.hrs + 'h</span></div>'; }).join('') : '') +
      '<h3>Tasks <span>skill has / needs</span></h3>' + tselBar() + tasks +
      (car.length ? '<h3>Carries for other seats <span>' + car.length + '</span></h3>' + car.map(function (x) { return taskRow(S, x.q, x.t, null, true).replace('<span>' + esc(x.t.name), '<span>' + esc(x.t.name) + ' <span class="th">' + esc(x.q.title) + '</span>'); }).join('') : '') +
      '<h3>Relationships <span>how deep</span></h3>' + rel +
      '<h3><button class="fold" data-act="tog" data-k="skOpen" aria-expanded="' + !!UI.skOpen + '">' + ico(UI.skOpen ? IC.down : IC.next, 14) + ' Skills</button> <span>' + Object.keys(p.skills).length + ' of ' + D.SKILLS.length + '</span></h3>' + (UI.skOpen ? skills : '');
    return '<div class="pane">' + head + quickBar(S, p) + body + '<div class="acts" style="margin-top:14px"><button class="btn small" data-act="moveAsk" data-pos="' + p.pos + '">Change manager…</button></div></div>';
  }
  /* an empty seat: its staffing lives in Recruitment */
  function vacantPane(S, q) {
    var key = E.openKey(S, q), og = E.openings(S).filter(function (g) { return g.key === key; })[0], nc = og ? og.cands.length : 0, bz = q.isMgr ? E.buzz(S, q.id) : null, m = q.mgr ? S.pos[q.mgr] : null;
    var tasks = (q.tasks.length ? q.tasks : q.reliefTasks || []).map(function (t) { return taskRow(S, q, t, null, true); }).join('');
    return '<div class="pane"><div class="eyebrow">' + esc(unit(q.dept).en) + ' · level ' + q.lvl + '</div><h2>' + esc(q.title) + '</h2><div class="sub-h"><span class="vacant-tag">Vacant</span> since week ' + q.openSince + (m ? ' · reports to ' + esc(m.title) : '') + '</div>' +
      (bz ? '<div class="note">Most talked-about for this seat: <b>' + esc(bz.name) + '</b>. That is visibility, not ability.</div>' : '') +
      (q.relief ? '<div class="note">' + ico(IC.userplus, 14) + ' A seat ' + (q.askedBy && S.people[q.askedBy] ? '<b>' + esc(S.people[q.askedBy].name) + '</b>' : 'the manager') + ' asked for. Its work starts when someone is hired: the core of the role, plus whatever teammates carry over a full week.</div>' : '') +
      '<div class="acts"><button class="btn small primary" data-ic="userplus" data-act="tab" data-tab="recruit" data-rec="' + key + '">Recruitment: ' + nc + ' candidate' + (nc === 1 ? '' : 's') + '</button></div>' +
      '<h3>Tasks <span>' + (q.reliefTasks ? 'start when someone is hired' : 'skill has / needs') + '</span></h3>' + tselBar() + tasks + '</div>';
  }
  function overviewPane(S) {
    var rows = h.units().map(function (d) { var coh = E.deptCoh(S, d) * 100, al = S.depts[d].align, u = unit(d); return '<div class="own-row" style="grid-template-columns:minmax(0,1fr) auto"><span><b>' + esc(u.en) + '</b> <span class="th">' + esc(u.th) + '</span><br><span class="small muted">Cohesion ' + Math.round(coh) + ' ' + meter(coh, coh >= 55 ? 'good' : 'warn') + ' &nbsp; Alignment ' + Math.round(al) + ' ' + meter(al, al >= 55 ? 'good' : al >= 40 ? 'warn' : 'bad') + '</span></span><span class="mono small">×' + E.teamMult(S, d, 'reciprocal').toFixed(2) + '</span></div>'; }).join('');
    return '<div class="pane"><div class="eyebrow">' + esc(D.COMPANY.en) + '</div><h2>Organisation</h2><h3>Culture by team <span>effect on teamwork ' + h.infoBtn('cohesion', 'What cohesion and alignment mean') + '</span></h3>' + rows +
      '<div class="acts"><button class="btn small primary" data-act="addPosAsk">+ Add position</button></div></div>';
  }
  U.ACT.profTab = function (d) { UI.profTab = d.v; render(); };
  U.ACT.tab2 = function (d) { U.go(d.tab); if (d.sub) UI.dirTab = d.sub; UI.dlg = null; render(); };
  U.ACT.raise = function (d) { E.raise(U.state, d.pid, +d.v); save(); render(); };

  /* ---------- Org Explorer ---------- */
  var BW = 180, BH = 92, GX = 14, GY = 46;
  function layout(S) {
    var kids = {}, node = {};
    S.order.forEach(function (id) { var m = S.pos[id].mgr; if (m && S.pos[m]) (kids[m] = kids[m] || []).push(id); });
    function size(id, depth) {
      var ks = kids[id] || [];
      if (!ks.length) return (node[id] = { w: BW, h: BH });
      /* v0.5.1: two or more reports with no team of their own stack in a block, four to a column; anyone with a team stands beside it */
      var leaves = ks.filter(function (k) { return !(kids[k] || []).length; }), stack = leaves.length > 1 ? leaves : [], flow = stack.length ? ks.filter(function (k) { return (kids[k] || []).length; }) : ks;
      if (depth === 0 && stack.length) { var ord0 = ['co'].concat(D.DEPT_ORDER, ['it']); stack = stack.map(function (k, i) { return [k, i]; }).sort(function (a, b) { var x = ord0.indexOf(S.pos[a[0]].dept), y = ord0.indexOf(S.pos[b[0]].dept); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y) || a[1] - b[1]; }).map(function (a) { return a[0]; }); }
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
  function moodDot(S, p) {
    if (!E.knows(S, p)) return '<span class="mood" style="background:#C9D4D3" title="Not known yet"></span>';
    var bad = p.morale < 45 || E.shownStress(S, p) > 75, mid = p.morale < 58 || E.shownStress(S, p) > 60;
    return '<span class="mood" style="background:' + (bad ? 'var(--gap)' : mid ? 'var(--signal)' : 'var(--ok)') + '" title="Morale ' + Math.round(p.morale) + ', stress ' + E.shownStress(S, p) + '"></span>';
  }
  /* the point where the line from this box's centre towards (tx, ty) leaves the box */
  function edge(n, tx, ty) {
    var cx = n.x + BW / 2, cy = n.y + BH / 2, dx = tx - cx, dy = ty - cy; if (!dx && !dy) return [cx, cy];
    var k = Math.min(dx ? (BW / 2 + 4) / Math.abs(dx) : 1e9, dy ? (BH / 2 + 4) / Math.abs(dy) : 1e9);
    return [cx + dx * k, cy + dy * k];
  }
  /* a curved arrow from one box to another; it bends to the left of its direction, so the two ways between a pair never overlap */
  function curve(a, b, bend) {
    var ac = [a.x + BW / 2, a.y + BH / 2], bc = [b.x + BW / 2, b.y + BH / 2], p0 = edge(a, bc[0], bc[1]), p1 = edge(b, ac[0], ac[1]), mx, my;
    var dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.sqrt(dx * dx + dy * dy) || 1, off, cx, cy;
    if (len < 60) {
      /* boxes that sit next to each other: the arrow loops round the side, so it is long enough to read */
      var down = bc[1] > ac[1] + 4, up = bc[1] < ac[1] - 4, right = bc[0] > ac[0];
      if (down || up) { var sx = down ? BW - 26 : 26; p0 = [a.x + sx, down ? a.y + BH : a.y]; p1 = [b.x + sx + (down ? 14 : -14), down ? b.y : b.y + BH]; cx = (p0[0] + p1[0]) / 2 + (down ? 34 : -34); cy = (p0[1] + p1[1]) / 2; }
      else { var sy = right ? 22 : BH - 22; p0 = [right ? a.x + BW : a.x, a.y + sy]; p1 = [right ? b.x : b.x + BW, b.y + sy + (right ? 12 : -12)]; cx = (p0[0] + p1[0]) / 2; cy = (p0[1] + p1[1]) / 2 + (right ? -30 : 30); }
      return { d: 'M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1), lx: .25 * p0[0] + .5 * cx + .25 * p1[0], ly: .25 * p0[1] + .5 * cy + .25 * p1[1] };
    }
    mx = (p0[0] + p1[0]) / 2; my = (p0[1] + p1[1]) / 2; off = Math.min(52, 14 + len * .16) * (bend || 1); cx = mx - dy / len * off; cy = my + dx / len * off;
    return { d: 'M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1), lx: .25 * p0[0] + .5 * cx + .25 * p1[0], ly: .25 * p0[1] + .5 * cy + .25 * p1[1] };
  }
  /* gold arrows, as in the HRIS: who carries tasks for which seat. Shown for the box you select, not all at once. */
  function coverArrows(S, L, sel) {
    var pairs = {}, out = '';
    if (!sel) return { svg: '', n: 0 };
    S.order.forEach(function (id) {
      var q = S.pos[id];
      q.tasks.forEach(function (t) {
        E.sharers(S, q, t).forEach(function (pid) {
          var cp = S.people[pid]; if (!cp || !E.active(cp) || !cp.pos || cp.pos === id || !L.node[cp.pos] || !L.node[id]) return;
          if (cp.pos !== sel && id !== sel) return;
          var k = cp.pos + '>' + id; pairs[k] = (pairs[k] || 0) + 1;
        });
      });
    });
    Object.keys(pairs).forEach(function (k) {
      var ab = k.split('>'), c = curve(L.node[ab[0]], L.node[ab[1]], 1);
      out += '<g class="cover"><path d="' + c.d + '" marker-end="url(#cov-arrow)"/><circle cx="' + c.lx.toFixed(1) + '" cy="' + c.ly.toFixed(1) + '" r="9"/><text x="' + c.lx.toFixed(1) + '" y="' + (c.ly + 3.5).toFixed(1) + '" text-anchor="middle">' + pairs[k] + '</text></g>';
    });
    return { svg: out, n: Object.keys(pairs).length };
  }
  U.views.org = function (S) {
    if (UI.orgView === 'list') return listView(S);
    var L = layout(S), sel = UI.sel && S.pos[UI.sel] ? UI.sel : null, selP = sel ? E.holder(S, sel) : null, mode = UI.orgMode === 'rel' ? 'rel' : 'report';   /* v0.10: two layers */
    var boxes = '', wires = '', divs = '', links = '';
    S.order.forEach(function (id) {
      var q = S.pos[id], n = L.node[id]; if (!n) return;
      var p = E.holder(S, id), cls = 'box' + (id === 'ceo' ? ' board' : '') + (!p ? ' vacant' : '') + (sel === id ? ' sel' : ''), flags = '';
      if (p && id !== 'ceo') {
        if (p.status === 'notice') flags += '<span class="flag gap">' + (p.letgo13 ? 'Leaving' : 'Resigned') + '</span>';
        if (p.sick > 0) flags += p.offWhy === 'start' ? '<span class="flag">' + (p.startW13 ? 'Starts week ' + p.startW13 : 'Starts next week') + '</span>' : '<span class="flag gap">Sick</span>';
        if (p.ramp > 0) flags += '<span class="flag out">New</span>';
        if (p.contract) flags += '<span class="flag out" data-tip="' + p.contract.term + '-month contract, ends week ' + p.contract.end + '">Contract</span>';
        var lv = E.loadView(S, p);
        if (mode === 'report') { if (lv) { cls += ' heat-' + (lv.L > 1.15 ? 2 : lv.L > 1.02 ? 1 : 0) + (lv.age > 4 ? ' heat-old' : ''); flags += '<span class="flag" data-tip="Workload ' + pc(lv.L) + (lv.live ? ', this week' : ', seen ' + h.ago(lv.age)) + '">' + pc(lv.L) + '</span>'; } else { cls += ' heat-unk'; } }   /* v0.10: short flags, so three fit in a box; the hatch says not seen */
        else if (lv && lv.age <= 4 && lv.L > 1.15) flags += '<span class="flag gap">Overloaded</span>';
        if (mode === 'rel' && selP && selP.id !== p.id) { var tv = E.feel(S, selP, p), tb = E.feel(S, p, selP), kn = S.upgrades.hris || selP.k >= .4 || p.k >= .4; if (kn && (Math.abs(tv) >= 12 || Math.abs(tb) >= 12)) flags += '<span class="flag ' + (tv > 0 ? 'good' : 'gap') + '">' + (tv > 0 ? '+' : '') + Math.round(tv) + '</span>'; else cls += ' dim'; }
        if (mode === 'rel' && E.knows(S, p)) flags += '<span class="flag mood" data-tip="Morale ' + Math.round(p.morale) + ', stress ' + E.shownStress(S, p) + '">' + ico(p.morale < 45 ? IC.frown : IC.smile, 10) + Math.round(p.morale) + ' · ' + E.shownStress(S, p) + '</span>';
        if (mode === 'report' && p.lastRate != null && p.lastRate < .9) flags += '<span class="flag ' + (p.lastRate < .75 ? 'out' : '') + '" data-tip="Share of last week\'s tasks that landed">' + pc(p.lastRate) + ' landed</span>';   /* v0.10: shown when it is below 90% */
      }
      if (!p) flags += q.relief && !q.tasks.length ? '<span class="flag out">New seat</span>' : '<span class="flag gap">' + q.tasks.filter(function (t) { return !E.doerOf(S, q, t); }).length + ' tasks open</span>';
      var canDrag = sel === id && id !== 'ceo';
      boxes += '<button class="' + cls + '" style="left:' + n.x + 'px;top:' + n.y + 'px;width:' + BW + 'px;height:' + BH + 'px" data-act="orgSel" data-id="' + id + '" data-drop="org"' + (canDrag ? ' draggable="true" data-drag="org" data-tip="Drag onto a manager to change who they report to, or onto a vacant seat"' : p && id !== 'ceo' ? (E.blurb(S, p).tone !== 'ok' ? ' data-tip="' + esc(E.blurb(S, p).text) + '"' : '') : '') + '><span class="t">' + esc(q.title) + '</span>' +
        (p && id !== 'ceo' ? moodDot(S, p) : '') + '<span><span class="who">' + (p ? esc(p.name) : 'Vacant') + '</span><span class="flags">' + flags + '</span></span></button>';
      var ks = L.kids[id] || [];
      ks.forEach(function (k) {
        var c = L.node[k], px = n.x + BW / 2, py = n.y + BH;
        if (c.gridOf === id) wires += '<path d="M' + px + ' ' + py + ' V' + (py + GY / 2) + ' H' + (c.x - 8) + ' V' + (c.y + BH / 2) + ' H' + c.x + '"/>';
        else wires += '<path d="M' + px + ' ' + py + ' V' + (py + GY / 2) + ' H' + (c.x + BW / 2) + ' V' + c.y + '"/>';
      });
      if (q.mgr === 'ceo' && q.dept !== 'exec' && n.gridOf !== 'ceo') {
        var dp = unit(q.dept), coh = Math.round(E.deptCoh(S, q.dept) * 100), al = Math.round(S.depts[q.dept] ? S.depts[q.dept].align : 50);
        divs += '<div class="division" style="left:' + (n.bx - 12) + 'px;top:' + (n.by - 16) + 'px;width:' + (n.w + 24) + 'px;height:' + (n.h + 30) + 'px;border-color:' + dp.color + ';background:' + dp.tint + '"><span class="dl" style="background:' + dp.color + '" title="Teamwork: work that depends on other people is worth this much more or less. Cohesion ' + coh + ', alignment ' + al + '."><b>' + esc(dp.en) + '</b>×' + E.teamMult(S, q.dept, 'reciprocal').toFixed(2) + '</span></div>';
      }
    });
    /* v0.13.1: the CEO's own direct reports that have no team stand in a grid; the ones of one department that stand together share one frame (CEO Office, IT, ...) */
    (function () {
      var g = L.node.ceo && L.node.ceo.grid; if (!g) return;
      var runs = []; g.ids.forEach(function (k, i) { var col = Math.floor(i / g.rows), d = S.pos[k].dept, last = runs[runs.length - 1]; if (last && last.d === d && last.col === col) last.ids.push(k); else runs.push({ d: d, col: col, ids: [k] }); });
      runs.forEach(function (r) {
        if (r.d === 'exec') return; var a = L.node[r.ids[0]], z = L.node[r.ids[r.ids.length - 1]], dp = unit(r.d);
        divs += '<div class="division" style="left:' + (a.x - 12) + 'px;top:' + (a.y - 16) + 'px;width:' + (BW + 24) + 'px;height:' + (z.y + BH - a.y + 30) + 'px;border-color:' + dp.color + ';background:' + dp.tint + '"><span class="dl" style="background:' + dp.color + '"><b>' + esc(dp.en) + '</b>×' + E.teamMult(S, r.d, 'reciprocal').toFixed(2) + '</span></div>';
      });
    })();
    var nRel = 0;
    if (mode === 'rel') {
      /* who feels what about whom: the arrow starts at the person who feels it. You only see it for people you know. */
      var vis = E.people(S).filter(function (x) { return x.pos && L.node[x.pos]; });
      vis.forEach(function (a) {
        if (!(S.upgrades.hris || a.k >= .4)) return;
        vis.forEach(function (b) {
          if (a.id === b.id || (selP ? a.id !== selP.id && b.id !== selP.id : !UI.relAll)) return;
          var v = E.feel(S, a, b); if (Math.abs(v) < (selP ? 12 : 26)) return;
          var c = curve(L.node[a.pos], L.node[b.pos], 1); nRel++;
          links += '<path class="rel ' + (v > 0 ? 'pos' : 'neg') + '" d="' + c.d + '" stroke-width="' + (1.2 + Math.abs(v) / 22).toFixed(1) + '" marker-end="url(#rel-' + (v > 0 ? 'pos' : 'neg') + ')"/>';
        });
      });
    }
    var cov = mode === 'report' ? coverArrows(S, L, sel) : { svg: '', n: 0 };
    var hint = mode === 'rel' ? '<span><i></i>likes</span><span><i class="neg"></i>dislikes</span><span>arrow = from who feels it</span><span>face = morale · stress, for people you know</span>' : '<span><i class="hb h0"></i>room</span><span><i class="hb h1"></i>heavy</span><span><i class="hb h2"></i>overloaded</span><span><i class="hb hu"></i>not seen</span><span>faded = seen over 4 wk ago</span>' + (cov.n ? '<span><i class="cov"></i>carries tasks for that seat</span>' : '');
    var note = mode === 'rel' ? (selP ? '<b>' + esc(selP.name) + '</b> only. ' + nRel + ' shown.' : UI.relAll ? nRel + ' shown, for people you know.' : 'Tap a person to see theirs.') : (sel && sel !== 'ceo' && !h.small() ? 'Drag the box onto a manager or a vacant seat.' : 'Workload as you last saw it.');
    var eyes = mode === 'rel' ? '<div class="seg small eyes" role="group" aria-label="Relationship lines"><button data-act="relAll" data-v="1" aria-pressed="' + (!!UI.relAll && !selP) + '" data-tip="Show all" aria-label="Show all">' + ico(IC.eye, 16) + '</button><button data-act="relAll" data-v="0" aria-pressed="' + (!UI.relAll && !selP) + '" data-tip="Hide all" aria-label="Hide all">' + ico(IC.eyeoff, 16) + '</button></div>' : '';
    var cvTop = eyes || note ? '<div class="cv-top">' + eyes + (note ? '<span>' + note + '</span>' : '') + '</div>' : '';
    return '<div class="ox">' + orgBar(S, '<div class="seg io layers" role="group" aria-label="Layer">' + [['report', 'Reporting and workload', 'Reporting', 'lines'], ['rel', 'Relationships and mood', 'Relations', 'link']].map(function (x) { return '<button data-act="orgMode" data-v="' + x[0] + '" data-ic="' + x[3] + '" data-tip="' + x[1] + '" aria-label="' + x[1] + '" aria-pressed="' + (mode === x[0]) + '">' + (h.small() ? x[2] : x[1]) + '</button>'; }).join('') + '</div>', 'one') +
      '<div class="ox-main' + drawerCls(sel) + '"><div class="canvas" id="canvas">' + cvTop + '<div class="stage" id="stage" style="width:' + L.w + 'px;height:' + L.h + 'px;transform:translate(' + UI.panX + 'px,' + UI.panY + 'px) scale(' + UI.zoom + ')" data-w="' + L.w + '" data-h="' + L.h + '">' + divs +
      '<svg class="wires" width="' + L.w + '" height="' + L.h + '">' + wires + '</svg>' + boxes +
      '<svg class="links" width="' + L.w + '" height="' + L.h + '" style="z-index:6"><defs><marker id="cov-arrow" viewBox="0 0 10 10" refX="8.500" refY="5" markerWidth="6.500" markerHeight="6.500" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#B4953F"/></marker><marker id="rel-pos" viewBox="0 0 10 10" refX="8.500" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#4F7942"/></marker><marker id="rel-neg" viewBox="0 0 10 10" refX="8.500" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#B2432E"/></marker></defs>' + links + cov.svg + '</svg></div>' +
      '<div class="zoom"><button data-act="zoom" data-v="1.15" aria-label="Zoom in" data-tip="Zoom in">+</button><button data-act="zoom" data-v="0.87" aria-label="Zoom out" data-tip="Zoom out">−</button><button data-act="zoomFit" aria-pressed="' + !!UI.fitAll + '" aria-label="' + (UI.fitAll ? 'Back to reading size' : 'See the whole chart') + '" data-tip="' + (UI.fitAll ? 'Back to reading size' : 'See the whole chart') + '">⤢</button></div>' +
      (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>' + drawerHtml(S, sel) + '</div></div>';
  };
  /* ---------- v0.5: the bar, the drawer and the List view are shared by Chart and List ---------- */
  function orgBar(S, inner, cls) {
    return '<div class="ox-bar' + (cls ? ' ' + cls : '') + '"><div class="seg io view-sw" role="group" aria-label="View">' + [['chart', 'Chart', 'org'], ['list', 'List', 'list']].map(function (x) { return '<button data-act="orgView" data-v="' + x[0] + '" data-ic="' + x[2] + '" aria-pressed="' + ((UI.orgView || 'chart') === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' + inner + '</div>';
  }
  function drawerCls(sel) { return !sel ? ' dr-none' : UI.drawer === false ? ' dr-closed' : ' dr-open'; }
  function sheetMax() { var top = document.querySelector('.top'), bot = document.querySelector('.bottom'); return Math.max(200, window.innerHeight - (top ? top.offsetHeight : 56) - (bot ? bot.offsetHeight : 60) - 6); }
  function sheetDefault() { return Math.round(Math.min(sheetMax(), window.innerHeight * .6)); }
  function drawerHtml(S, sel) {
    if (!sel) return '';
    var selP = E.holder(S, sel), pane = selP && sel !== 'ceo' ? profile(S, selP) : sel === 'ceo' ? ceoPane(S) : vacantPane(S, S.pos[sel]), open = UI.drawer !== false, phone = h.small();
    var hh = phone && open ? Math.min(sheetMax(), UI.drawerH || sheetDefault()) : 0;
    return '<aside class="drawer' + (open ? ' open' : '') + '"' + (hh ? ' style="height:' + hh + 'px"' : '') + '><button class="drawer-tab" id="drawer-tab" aria-label="' + (open ? 'Close the profile' : 'Open the profile') + '"' + (phone ? '' : ' data-tip="' + (open ? 'Click or drag to close' : 'Click or drag to open') + '"') + ' aria-expanded="' + open + '">' + ico(IC.next, 14) + '</button>' +
      (open || phone ? '<div class="drawer-b" data-scroll="orgpane"><button class="icon-btn pane-x" data-act="orgSel" data-id="" aria-label="Close">' + h.X + '</button>' + pane + '</div>' : '') + '</aside>';
  }
  function listView(S) {
    var ppl = E.people(S), us = h.units(), sel = UI.sel && S.pos[UI.sel] ? UI.sel : null, tab = UI.listTab === 'positions' ? 'positions' : 'people';
    if (UI.dept !== 'all' && us.indexOf(UI.dept) < 0) UI.dept = 'all';
    var tabs = '<div class="seg io" role="group">' + [['people', 'People', ppl.length, 'people'], ['positions', 'Positions', S.order.length - 1, 'seat']].map(function (x) { return '<button data-act="listTab" data-v="' + x[0] + '" data-ic="' + x[3] + '" aria-pressed="' + (tab === x[0]) + '">' + x[1] + ' <span class="count">' + x[2] + '</span></button>'; }).join('') + '</div>';
    var filters = '<select data-chg="dept" aria-label="Team"><option value="all">All teams</option>' + us.map(function (d) { return '<option value="' + d + '"' + (UI.dept === d ? ' selected' : '') + '>' + esc(unit(d).en) + '</option>'; }).join('') + '</select>' +
      (tab === 'people' ? '<input type="search" placeholder="Search name or position" value="' + esc(UI.q) + '" data-chg="q" aria-label="Search">' : '');
    var main = '';
    if (tab === 'people') {
      var ql = UI.q.toLowerCase();
      var list = ppl.filter(function (p) { return (UI.dept === 'all' || p.dept === UI.dept) && (!ql || (p.name + ' ' + E.posOf(S, p).title).toLowerCase().indexOf(ql) >= 0); }).sort(function (a, b) { return us.indexOf(a.dept) - us.indexOf(b.dept) || b.lvl - a.lvl; });
      main = '<div class="people">' + (list.map(function (p) {
        var known = E.knows(S, p), gap = E.payGap(S, p), nt = E.blurb(S, p);
        return '<button class="person-card' + (sel === p.pos ? ' on' : '') + '" data-act="orgSel" data-id="' + p.pos + '">' + h.avatar(p) + '<span class="pc-main"><b>' + esc(p.name) + (p.status === 'notice' ? ' <span class="pill bad">' + (p.letgo13 ? 'Leaving' : 'Resigned') + '</span>' : '') + (p.sick > 0 ? (p.offWhy === 'start' ? ' <span class="pill info">' + (p.startW13 ? 'Starts week ' + p.startW13 : 'Starts next week') + '</span>' : ' <span class="pill bad">Sick</span>') : '') + '</b><span class="pc-pos">' + esc(E.posOf(S, p).title) + ' · ' + esc(unit(p.dept).en) + '</span>' + (nt.tone && nt.tone !== 'ok' ? '<span class="pc-note ' + nt.tone + '">' + esc(nt.text) + '</span>' : '') + '</span>' +
          '<span class="pc-tags">' + traitPills(p, 3) + '</span><span class="pc-mood">' + (known ? '<span>Morale ' + meter(p.morale, h.moodCls(p.morale)) + '</span><span>Stress ' + meter(E.shownStress(S, p), h.stressCls(E.shownStress(S, p))) + '</span>' : '<span>Not known yet</span>') + '</span>' +
          '<span class="pc-pay">' + h.loadTagP(S, p) + '<span class="pill ' + (gap < -.06 ? 'bad' : gap < 0 ? 'mixed' : 'good') + '">' + sgn(gap) + ' pay</span></span></button>';
      }).join('') || '<div class="empty" style="padding:14px">Nobody matches.</div>') + '</div>';
    } else {
      main = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Position</th><th>Team</th><th>Level</th><th>Holder</th><th>Reports to</th><th>Tasks, last result</th><th>Load</th></tr></thead><tbody>' +
        S.order.filter(function (id) { return id !== 'ceo' && (UI.dept === 'all' || S.pos[id].dept === UI.dept); }).map(function (id) {
          var q = S.pos[id], p = E.holder(S, id);
          return '<tr class="click' + (sel === id ? ' on' : '') + '" data-act="orgSel" data-id="' + id + '"><td><b>' + esc(q.title) + '</b><br><span class="th">' + esc(q.th || '') + '</span></td><td>' + esc(unit(q.dept).en) + '</td><td><span class="lv-chip">' + q.lvl + '</span></td><td>' + (p ? esc(p.name) : '<span class="vacant-tag">Vacant</span>') + '</td><td>' + esc(S.pos[q.mgr] ? S.pos[q.mgr].title : '') + '</td>' +
            '<td><span class="tiles">' + q.tasks.map(function (t) { var l = t.hist.length ? t.hist[t.hist.length - 1] : null; return '<i class="tile ' + (l == null ? '' : l === 0 ? 'fail' : l === 2 ? 'res' : 'ok') + '" title="' + esc(t.name) + '"></i>'; }).join('') + '</span></td><td>' + (p ? h.loadTagP(S, p) : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    return '<div class="ox">' + orgBar(S, tabs + '<div class="filters" style="margin:0">' + filters + '</div>', 'list') + '<div class="ox-main list' + drawerCls(sel) + '"><div class="list-main" data-scroll="orglist">' + main + '</div>' + drawerHtml(S, sel) + '</div></div>';
  }
  U.ACT.orgView = function (d) { UI.orgView = d.v; UI.fitted = false; UI.tsel = []; render(); };
  U.ACT.listTab = function (d) { UI.listTab = d.v; render(); };
  U.ACT.tog = function (d) { UI[d.k] = !UI[d.k]; render(); };
  /* the slide tab. Desktop: a click toggles it, a drag opens or closes it.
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
  function ceoPane(S) {
    var c = S.people.ceo, skills = Object.keys(c.skills).sort(function (a, b) { return c.skills[b].l - c.skills[a].l; }).map(function (id) { return '<div class="sk-row"><span>' + skillName(id) + '</span>' + dots(c.skills[id].l) + '</div>'; }).join('');
    return '<div class="pane"><div class="eyebrow">Executive</div><h2>You</h2><div class="sub-h">' + esc(D.POS.ceo.title) + ' <span class="th">' + esc(D.POS.ceo.th) + '</span></div>' +
      '<div class="stats"><div class="' + (c.stress > 75 ? 'bad' : '') + '"><b>' + Math.round(c.stress) + '</b><span>Your stress</span></div><div><b>' + E.directReports(S).length + '</b><span>Direct reports</span></div><div><b>' + pc(E.ceoEff(S)) + '</b><span>As a manager</span></div><div><b>' + S.cal.filter(Boolean).length + '</b><span>Blocks booked</span></div></div>' +
      '<h3>Your skills <span>train them on the calendar</span></h3>' + skills + '<div class="note">Your skill sets the odds whenever you act yourself: mediation, retention talks, coaching, big deals. Above 75 stress, everything you do personally works 15% less well.</div></div>';
  }
  U.ACT.orgSel = function (d) { if (UI.suppress) return; UI.tsel = []; UI.sel = d.id || null; UI.drawer = true; UI.showSel = !!d.id; render(); };
  U.ACT.orgMode = function (d) { UI.orgMode = d.v; render(); };
  U.ACT.relAll = function (d) { UI.relAll = d.v === '1'; UI.sel = null; render(); };
  /* v0.5.1: zoom stays under the pointer (wheel, two fingers) or the middle (buttons); a chart that fits the space is never cut,
     and one that does not fit shows a soft edge where it goes on */
  var MINZ = .18, MAXZ = 1.6;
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
    UI.cvW = cv.clientWidth;   /* v0.10: remembered, so a resize can keep the same column in the middle */
  }
  function clampPan(center) {
    var cv = cvEl(), st = document.getElementById('stage'); if (!cv || !st) return;
    var w = +st.getAttribute('data-w') * UI.zoom, hh = +st.getAttribute('data-h') * UI.zoom, cw = cv.clientWidth, ch = cv.clientHeight - coverPx(cv), mx = 20, top = 44, bot = 24;
    if (!cw || ch <= 0) return;
    /* v0.10: the chart always drags, whether it fits or not. You can pan until an end box sits in the middle, no further. */
    var bw = BW * UI.zoom / 2, bh = BH * UI.zoom / 2;
    UI.panX = center && w + 2 * mx <= cw ? (cw - w) / 2 : Math.min(cw / 2 - bw, Math.max(cw / 2 - w + bw, UI.panX));
    UI.panY = center && hh + top + bot <= ch ? top : Math.min(Math.max(top, ch / 2 - bh), Math.max(Math.min(top, ch / 2 - hh + bh), UI.panY));   /* a zoom that makes the chart fit puts it back in the middle; a drag never does */
  }
  function zoomAt(f, cx, cy) {
    var z0 = UI.zoom, z1 = Math.max(MINZ, Math.min(MAXZ, z0 * f)); if (Math.abs(z1 - z0) < 1e-4) return;
    UI.panX = cx - (cx - UI.panX) * z1 / z0; UI.panY = cy - (cy - UI.panY) * z1 / z0; UI.zoom = z1; UI.userView = true; clampPan(true); applyView();
  }
  U.ACT.zoom = function (d) { var cv = cvEl(); if (cv) zoomAt(+d.v, cv.clientWidth / 2, (cv.clientHeight - coverPx(cv)) / 2); };
  function fit() {
    var cv = cvEl(), st = document.getElementById('stage'); if (!cv || !st) return;
    var w = +st.getAttribute('data-w'), hh = +st.getAttribute('data-h'), cw = cv.clientWidth, ch = cv.clientHeight - coverPx(cv); if (!cw || ch <= 0) return;
    /* readable first: the text is never shrunk below 90% unless you ask for the whole chart */
    var whole = Math.min(1, (cw - 40) / w, (ch - 72) / hh);
    UI.zoom = UI.fitAll ? Math.max(MINZ, whole) : Math.max(.9, whole); UI.panX = Math.max(16, (cw - w * UI.zoom) / 2); UI.panY = 44;
  }
  /* bring a box into the part of the canvas you can see */
  function reveal(id) {
    var cv = cvEl(), bx = id ? document.querySelector('.box[data-id="' + id + '"]') : null; if (!cv || !bx) return;
    var x = parseFloat(bx.style.left) * UI.zoom + UI.panX, y = parseFloat(bx.style.top) * UI.zoom + UI.panY, w = BW * UI.zoom, hh = BH * UI.zoom, cw = cv.clientWidth, ch = cv.clientHeight - coverPx(cv);
    if (x < 8 || x + w > cw - 8) UI.panX += cw / 2 - (x + w / 2);
    if (y < 8 || y + hh > ch - 8) UI.panY += Math.max(8, (ch - hh) / 2) - y;
  }
  U.ACT.zoomFit = function () { UI.fitAll = !UI.fitAll; UI.fitted = false; UI.userView = false; render(); };
  var dragOn = null, pts = {}, pinch = null;
  function nPts() { return Object.keys(pts).length; }
  U.mountOrg = function () {
    var cv = cvEl(); if (!cv) return;
    pts = {}; pinch = null;
    var size = cv.clientWidth + 'x' + cv.clientHeight;
    /* v0.13: the chart is fitted when it is first opened, when the window changes size in fit-all mode, and on the fit button. A move, a hire or a new seat keeps the position and zoom the player chose. */
    if (!UI.fitted) { UI.fitted = true; fit(); } else if (UI.fitAll && !UI.userView && UI.cvSize && UI.cvSize !== size) fit();
    UI.cvSize = size;
    /* "See on the chart" brings the seat to the middle */
    if (UI.centerOn) {
      var bx = document.querySelector('.box[data-id="' + UI.centerOn + '"]'); UI.centerOn = null;
      if (bx) { UI.panX = cv.clientWidth / 2 - (parseFloat(bx.style.left) + BW / 2) * UI.zoom; UI.panY = (cv.clientHeight - coverPx(cv)) / 2 - (parseFloat(bx.style.top) + BH / 2) * UI.zoom; bx.classList.add('ping'); }
    }
    /* the selected box stays in view: when you pick it, and when the phone sheet changes height */
    var cov = Math.round(coverPx(cv)); if (UI.sel && (UI.showSel || cov !== UI.lastCover)) reveal(UI.sel);
    UI.showSel = false; UI.lastCover = cov;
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
      UI.panX = mx - (pinch.cx - pinch.px) * z1 / pinch.z; UI.panY = my - (pinch.cy - pinch.py) * z1 / pinch.z; UI.zoom = z1; UI.userView = true; pinch.moved = true;
      clampPan(true); applyView(); if (cv) cv.classList.add('drag'); return;
    }
    if (!dragOn) return;
    var dx = e.clientX - dragOn.x, dy = e.clientY - dragOn.y;
    if (!dragOn.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
    dragOn.moved = true; UI.userView = true; UI.panX = dragOn.px + dx; UI.panY = dragOn.py + dy;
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
  window.addEventListener('resize', function () {
    var cv = cvEl(); if (UI.tab !== 'org' || !cv) return;
    if (UI.fitAll && !UI.userView) fit(); else if (UI.cvW && cv.clientWidth) UI.panX += (cv.clientWidth - UI.cvW) / 2;   /* the column that was in the middle stays there */
    clampPan(); applyView();
  });

  /* drag a selected box: onto a manager seat = new reporting line; onto a vacant seat = move the person in */
  var orgDrag = null;
  function dropKind(S, src, target) {
    var q = S.pos[src], t = S.pos[target]; if (!q || !t || src === target) return null;
    var canReport = t.isMgr && q.mgr !== target && E.subtree(S, src).indexOf(target) < 0;
    var canSeat = !t.holder && !!q.holder && target !== 'ceo';
    return canReport || canSeat ? { report: canReport, seat: canSeat } : null;
  }
  U.orgDragStart = function (id) {
    var S = U.state; orgDrag = id; dragOn = null;
    document.querySelectorAll('.box[data-id]').forEach(function (el) { var t = el.getAttribute('data-id'); if (t === id) return; el.classList.add(dropKind(S, id, t) ? 'dz-ok' : 'dz-no'); });
  };
  U.orgDragging = function () { return orgDrag; };
  U.orgDragEnd = function () { orgDrag = null; };
  U.orgDrop = function (target) {
    var S = U.state, src = orgDrag, k = src ? dropKind(S, src, target) : null; orgDrag = null;
    if (!k) { toast('Drop it on a manager\'s box, or on a vacant seat.'); render(); return; }
    UI.dlg = { type: 'drop', src: src, target: target, report: k.report, seat: k.seat }; render();
  };
  U.dialogs.drop = function (S, d) {
    var q = S.pos[d.src], t = S.pos[d.target]; if (!q || !t) return '';
    var p = E.holder(S, d.src), tm = E.holder(S, d.target), n = E.subtree(S, d.src).filter(function (id) { return S.pos[id].holder; }).length;
    var reloc = E.locOfUnit(S, q.dept) !== E.locOfUnit(S, t.dept), hint = p && tm ? E.moveHint(S, p, tm) : '';
    var body = '';
    if (d.report) body += '<p><b>' + esc(q.title) + '</b>' + (p ? ' (' + esc(p.name) + ')' : ' (vacant)') + ' would report to <b>' + esc(t.title) + '</b>' + (tm ? ' (' + esc(tm.name) + ')' : ' (vacant)') + '.' + (n > 1 ? ' ' + n + ' people move with the seat.' : '') + (d.target !== 'ceo' && q.dept !== t.dept ? ' They join ' + esc(unit(t.dept).en) + '.' : '') + '</p>' +
      (reloc ? '<div class="note bad">This moves them to ' + esc(E.locName(S, E.locOfUnit(S, t.dept))) + ': a relocation. Most people take that hard, and some start looking.</div>' : '') +
      '<div class="note">A move changes how people feel, according to who they are. A Stickler or a Worrier takes it badly, a Restless person welcomes it. It also matters whether they were close to the manager they leave, how they get on with the new one, and how many friends they leave behind.' + (hint ? ' What you know about ' + esc(p.name.split(' ')[0]) + ': <b>' + esc(hint) + '</b>.' : (p ? ' You do not know ' + esc(p.name.split(' ')[0]) + ' well enough to predict it.' : '')) + '</div>';
    if (d.seat) body += '<p' + (d.report ? ' style="margin-top:10px"' : '') + '>' + (d.report ? 'Or: ' : '') + 'move <b>' + esc(p.name) + '</b> into the vacant <b>' + esc(t.title) + '</b> seat. Their own seat becomes vacant.</p>';
    return dlg('Move ' + (p ? p.name : q.title), 'Reorganising raises uncertainty a little each time', body,
      '<button class="btn" data-act="closeDlg">Cancel</button>' + (d.seat ? '<button class="btn' + (d.report ? '' : ' primary') + '" data-act="dropSeat">Move into the seat…</button>' : '') + (d.report ? '<button class="btn primary" data-act="dropReport">Change who they report to</button>' : ''), true);
  };
  U.ACT.dropReport = function () {
    var S = U.state, d = UI.dlg, r = E.setManager(S, d.src, d.target); if (r.err) { toast(r.err); return; }
    UI.dlg = null; toast(r.notes && r.notes.length ? r.notes[0] : 'Moved. Nobody took it badly.'); save(); render();
  };
  U.ACT.dropSeat = function () { var d = UI.dlg, S = U.state; UI.dlg = { type: 'assign', pos: d.target, pid: S.pos[d.src].holder }; render(); };

  /* ---------- org dialogs ---------- */
  U.ACT.addPosAsk = function () { UI.dlg = { type: 'addPos', tpl: 'consultant', mgr: 'hd' }; render(); };
  U.CHG.dlgSet = function (v, d) { UI.dlg[d.f] = v; render(); };
  U.dialogs.addPos = function (S, d) {
    var T = D.POS[d.tpl], mgrs = S.order.filter(function (id) { return S.pos[id].isMgr; }), headOf = E.isHeadJob13 ? E.isHeadJob13(d.tpl) : null;
    /* v0.13.1: each time another job is picked, "Reports to" goes to the head of that job's department; the player can still change it */
    if (E.defaultMgr13 && d.mgrFor !== d.tpl) { d.mgr = E.defaultMgr13(S, d.tpl); d.mgrFor = d.tpl; }
    if (mgrs.indexOf(d.mgr) < 0 || headOf) d.mgr = 'ceo';
    var dept = d.mgr !== 'ceo' ? S.pos[d.mgr].dept : T.dept, l = E.locOfUnit(S, dept), cap = E.officeCap(S, l), desks = E.desksAt13 ? E.desksAt13(S, l) : E.headAt(S, l), lim = E.deskLimit13 ? E.deskLimit13(S, l) : cap + 2, room = cap - desks;
    function opt(k) { return '<option value="' + k + '"' + (d.tpl === k ? ' selected' : '') + '>' + D.POS[k].title + ' (about ' + baht(D.POS[k].salary * S.idx.pay) + ' a month)</option>'; }
    var groups = E.openGroups13 ? E.openGroups13(S) : [{ dept: null, jobs: D.HIREABLE }];
    var second = headOf && E.headSeats13(S, headOf, true).length;
    var body = '<div class="field">Position<select data-chg="dlgSet" data-f="tpl">' + groups.map(function (g) { return g.dept ? '<optgroup label="' + esc(D.DEPTS[g.dept].en) + '">' + g.jobs.map(opt).join('') + '</optgroup>' : g.jobs.map(opt).join(''); }).join('') + '</select></div>' +
      '<div class="field">Reports to<select data-chg="dlgSet" data-f="mgr"' + (headOf ? ' disabled' : '') + '>' + mgrs.map(function (id) { var hh = E.holder(S, id); return '<option value="' + id + '"' + (d.mgr === id ? ' selected' : '') + '>' + S.pos[id].title + (hh ? ' (' + hh.name + ')' : ' (vacant)') + (E.locOfUnit(S, S.pos[id].dept) !== 'hq' ? ' · ' + E.locName(S, 'br1') : '') + '</option>'; }).join('') + '</select></div>' +
      (headOf ? '<div class="note' + (second ? ' bad' : '') + '">' + (second ? esc(D.DEPTS[headOf].en) + ' already has a head. A second one reports to you and stays in ' + esc(D.DEPTS[headOf].en) + '. The head who is there will take it as being passed over, and the team will be less sure whose direction counts.' : 'A head reports to you.') + '</div>' : '') +
      (desks >= lim ? '<div class="note bad">' + esc(E.locName(S, l)) + ' has no room for another desk: ' + desks + ' desks in an office built for ' + cap + '. Move to a bigger office first: Company Hub, Office and systems.</div>'
        : room <= 0 ? '<div class="note bad">' + esc(E.locName(S, l)) + ' is full: ' + desks + ' desks in an office built for ' + cap + '. You can squeeze in ' + (lim - desks) + ' more, and every person over ' + cap + ' crowds the room: people mind, and work suffers.</div>'
        : '<p class="small muted">' + esc(E.locName(S, l)) + ' has room for ' + room + ' more desk' + (room === 1 ? '' : 's') + '.</p>') +
      '<h4>Tasks this position comes with</h4>' + T.tasks.map(function (t) { return '<div class="task"><span>' + esc(t.name) + '</span><small>' + D.SKILL[t.skill].en + ' / ' + D.SKILL[t.skill].th + ' level ' + t.req + ' · ' + t.hrs + ' h a week · ' + (t.with ? (t.link === 'sequential' ? 'hands over to ' : 'back and forth with ') + D.DEPTS[t.with].en : 'works alone') + '</small><span class="p small">' + (t.auto ? 'routine' : '') + '</span></div>'; }).join('') +
      '<p class="small muted" style="margin-top:8px">Tasks are generated from the position. Any task that works with another team opens a working relationship between the two people.</p>';
    return dlg('Add a position', 'Candidates arrive straight away', body, '<button class="btn" data-act="closeDlg">Cancel</button><button class="btn primary" data-act="addPosDo">Open the position</button>', true);
  };
  U.ACT.addPosDo = function () { var S = U.state, r = E.addPosition(S, UI.dlg.tpl, UI.dlg.mgr); if (r.err) { toast(r.err); return; } UI.sel = r.id; UI.dlg = null; U.go('org'); save(); render(); };
  U.ACT.closePos = function (d) { var r = E.closePosition(U.state, d.pos); if (r.err) toast(r.err); else { UI.sel = null; } save(); render(); };
  U.ACT.assignAsk = function (d) { UI.dlg = { type: 'assign', pos: d.pos, pid: null }; render(); };
  U.ACT.assignFrom = function (d) { var S = U.state, vac = S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder; }); if (!vac.length) { toast('There is no vacant seat to move into. Add a position first, or drag their box onto a manager in the Org Explorer.'); return; } UI.dlg = { type: 'assign', pos: vac[0], pid: d.pid, from: true }; render(); };
  U.dialogs.assign = function (S, d) {
    var vac = S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder; }); if (vac.indexOf(d.pos) < 0) d.pos = vac[0];
    if (!d.pos) return dlg('Move or promote', '', '<p>There is no vacant seat.</p>', '<button class="btn" data-act="closeDlg">Close</button>');
    var q = S.pos[d.pos], ppl = E.people(S).filter(function (p) { return p.status === 'active'; });
    if (!d.pid || !S.people[d.pid]) d.pid = (ppl.filter(function (p) { return p.dept === q.dept; })[0] || ppl[0]).id;
    var p = S.people[d.pid], chk = E.canAssign(S, d.pid, d.pos), pq = E.posOf(S, p), up = q.lvl > p.lvl || (q.isMgr && !(pq && pq.isMgr)), bz = q.isMgr ? E.buzz(S, q.id) : null;
    var outW = up && !E.inWindow(S, E.locOf(S, p)), reloc = E.locOf(S, p) !== E.locOfUnit(S, q.dept), nm = E.holder(S, q.mgr), hint = E.moveHint(S, p, nm);
    var fit = q.tasks.map(function (t) { var l = E.sk(p, t.skill); return '<div class="sk-row"><span>' + esc(t.name) + ' <span class="th">' + D.SKILL[t.skill].en + '</span></span>' + dots(l, t.req) + '</div>'; }).join('');
    var body = '<div class="field">Seat<select data-chg="dlgSet" data-f="pos">' + vac.map(function (id) { return '<option value="' + id + '"' + (d.pos === id ? ' selected' : '') + '>' + S.pos[id].title + ' (' + esc(unit(S.pos[id].dept).en) + ')</option>'; }).join('') + '</select></div>' +
      '<div class="field">Person<select data-chg="dlgSet" data-f="pid">' + personOpts(S, d.pid, function (x) { return x.status === 'active'; }) + '</select></div>' +
      (bz ? '<div class="note">People keep mentioning <b>' + esc(bz.name) + '</b> for this seat. Visibility is not ability.</div>' : '') +
      (chk.err ? '<div class="note bad">' + esc(chk.err) + '</div>' : '<div class="note ok">' + (up ? 'This is a promotion: pay rises to at least ' + full(Math.max(p.salary * 1.1, D.POS[q.tpl].salary * .9)) + ', and their old seat becomes vacant.' : 'A sideways move: their old seat becomes vacant.') + (q.isMgr && p.mgrSeen ? ' Manager potential looked ' + (E.mgrEff(S, p) >= .55 ? 'strong' : E.mgrEff(S, p) >= .4 ? 'solid' : 'weak') + ' at review.' : '') + '</div>') +
      (outW && !chk.err ? '<div class="note bad">Outside the review period: the team will ask why now. Peers lose a little morale and the team loses alignment.</div>' : '') +
      (reloc ? '<div class="note bad">This is a relocation to ' + esc(E.locName(S, E.locOfUnit(S, q.dept))) + '. Most people take that hard.</div>' : '') +
      (hint ? '<p class="small muted">What you know about how ' + esc(p.name.split(' ')[0]) + ' takes a move: ' + esc(hint) + '.</p>' : '') +
      '<h4>How ' + esc(p.name.split(' ')[0]) + ' fits the tasks <span class="th">red outline = level needed</span></h4>' + fit;
    return dlg('Move or promote', esc(q.title), body, (q.isMgr && chk.err ? '<button class="btn" data-act="book" data-t="promo" data-pid="' + p.id + '">Book promotion review</button>' : '') + '<button class="btn" data-act="closeDlg">Cancel</button><button class="btn primary" data-act="assignDo"' + (chk.err ? ' disabled' : '') + '>Confirm</button>', true);
  };
  function personOpts(S, sel, filter) {
    var dr = E.directReports(S).map(function (p) { return p.id; }), out = '<optgroup label="Your direct reports">';
    E.people(S).filter(function (p) { return dr.indexOf(p.id) >= 0 && (!filter || filter(p)); }).forEach(function (p) { out += '<option value="' + p.id + '"' + (sel === p.id ? ' selected' : '') + '>' + esc(p.name) + ' · ' + esc(E.posOf(S, p).title) + '</option>'; });
    out += '</optgroup>';
    h.units().forEach(function (d) {
      var mem = E.deptMembers(S, d).filter(function (p) { return dr.indexOf(p.id) < 0 && (!filter || filter(p)); }); if (!mem.length) return;
      out += '<optgroup label="' + esc(unit(d).en) + '">' + mem.map(function (p) { return '<option value="' + p.id + '"' + (sel === p.id ? ' selected' : '') + '>' + esc(p.name) + ' · ' + esc(E.posOf(S, p).title) + '</option>'; }).join('') + '</optgroup>';
    });
    return out;
  }
  U.ACT.assignDo = function () { var S = U.state, r = E.assign(S, UI.dlg.pid, UI.dlg.pos); if (r.err) { toast(r.err); return; } UI.sel = UI.dlg.pos; UI.dlg = null; if (r.mood && r.mood.text) toast(r.mood.text); save(); render(); };
  U.ACT.moveAsk = function (d) { UI.dlg = { type: 'move', pos: d.pos, mgr: U.state.pos[d.pos].mgr }; render(); };
  U.dialogs.move = function (S, d) {
    var q = S.pos[d.pos], sub = E.subtree(S, d.pos), mgrs = S.order.filter(function (id) { return S.pos[id].isMgr && sub.indexOf(id) < 0; }), p = E.holder(S, d.pos), nm = E.holder(S, d.mgr), hint = p ? E.moveHint(S, p, nm) : '';
    var body = '<div class="field">New manager seat<select data-chg="dlgSet" data-f="mgr">' + mgrs.map(function (id) { var hh = E.holder(S, id); return '<option value="' + id + '"' + (d.mgr === id ? ' selected' : '') + '>' + S.pos[id].title + (hh ? ' (' + hh.name + ')' : ' (vacant)') + '</option>'; }).join('') + '</select></div>' +
      '<p class="small muted">The seat, and anyone under it, joins the new manager\'s team. People react to a move according to who they are and whom they leave. Reorganising raises uncertainty a little each time.' + (hint ? ' What you know: ' + esc(hint) + '.' : '') + '</p>';
    return dlg('Change manager', esc(q.title), body, '<button class="btn" data-act="closeDlg">Cancel</button><button class="btn primary" data-act="moveDo">Confirm</button>');
  };
  U.ACT.moveDo = function () { var r = E.setManager(U.state, UI.dlg.pos, UI.dlg.mgr); if (r.err) { toast(r.err); return; } UI.dlg = null; if (r.notes && r.notes.length) toast(r.notes[0]); save(); render(); };
  U.ACT.fireAsk = function (d) { UI.dlg = { type: 'fire', pid: d.pid }; render(); };
  U.dialogs.fire = function (S, d) {
    var p = S.people[d.pid]; if (!p) return '';
    return dlg('Release ' + p.name + '?', esc(E.posOf(S, p).title), '<p>Exit cost: <b>' + full(E.exitCost(S, p)) + '</b> (a game rule, not legal guidance). Their tasks fail until the seat is covered or filled, uncertainty rises, and their friends take it hard.</p>',
      '<button class="btn" data-act="closeDlg">Cancel</button><button class="btn danger" data-act="fireDo" data-pid="' + p.id + '">Release</button>');
  };
  U.ACT.fireDo = function (d) { E.fire(U.state, d.pid); UI.dlg = null; UI.dirSel = null; save(); render(); };

  /* ---------- Directory ---------- */
  U.ACT.dirTab = function (d) { UI.dirTab = d.v; render(); };
  U.ACT.dirSel = function (d) { UI.tsel = []; UI.dirSel = d.id || null; render(); };
  U.CHG.dept = function (v) { UI.dept = v; render(); };
  U.CHG.q = function (v) { UI.q = v; render(); };
  U.ACT.hire = function (d) { var r = E.hire(U.state, d.cid); if (r.err) toast(r.err); else { UI.dirTab = 'people'; UI.dirSel = r.pid; UI.fitted = false; } save(); render(); };
  U.views.directory = function (S) {
    var ppl = E.people(S), vac = S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder; }), us = h.units();
    if (UI.dept !== 'all' && us.indexOf(UI.dept) < 0) UI.dept = 'all';
    var tabs = '<div class="tabs-line">' + [['people', 'People', ppl.length, 'people'], ['positions', 'Positions', S.order.length - 1, 'list']].map(function (x) { return '<button data-act="dirTab" data-v="' + x[0] + '" data-ic="' + x[3] + '" aria-selected="' + (UI.dirTab === x[0]) + '">' + x[1] + '<span class="count">' + x[2] + '</span></button>'; }).join('') + '</div>';
    var filters = '<div class="filters"><select data-chg="dept" aria-label="Team"><option value="all">All teams</option>' + us.map(function (d) { return '<option value="' + d + '"' + (UI.dept === d ? ' selected' : '') + '>' + esc(unit(d).en) + '</option>'; }).join('') + '</select>' +
      '<input type="search" placeholder="Search name or position" value="' + esc(UI.q) + '" data-chg="q" aria-label="Search"></div>';
    var main = '';
    if (UI.dirTab !== 'people' && UI.dirTab !== 'positions') UI.dirTab = 'people';
    if (UI.dirTab === 'people') {
      var ql = UI.q.toLowerCase();
      var list = ppl.filter(function (p) { return (UI.dept === 'all' || p.dept === UI.dept) && (!ql || (p.name + ' ' + E.posOf(S, p).title).toLowerCase().indexOf(ql) >= 0); })
        .sort(function (a, b) { return us.indexOf(a.dept) - us.indexOf(b.dept) || b.lvl - a.lvl; });
      main = filters + '<div class="people">' + (list.map(function (p) {
        var known = E.knows(S, p), gap = E.payGap(S, p), nt = E.blurb(S, p);
        return '<button class="person-card' + (UI.dirSel === p.id ? ' on' : '') + '" data-act="dirSel" data-id="' + p.id + '">' + h.avatar(p) + '<span class="pc-main"><b>' + esc(p.name) + (p.status === 'notice' ? ' <span class="pill bad">' + (p.letgo13 ? 'Leaving' : 'Resigned') + '</span>' : '') + (p.sick > 0 ? (p.offWhy === 'start' ? ' <span class="pill info">' + (p.startW13 ? 'Starts week ' + p.startW13 : 'Starts next week') + '</span>' : ' <span class="pill bad">Sick</span>') : '') + '</b><span class="pc-pos">' + esc(E.posOf(S, p).title) + ' · ' + esc(unit(p.dept).en) + '</span><span class="pc-note ' + nt.tone + '">' + esc(nt.text) + '</span></span>' +
          '<span class="pc-tags">' + traitPills(p, 3) + '</span><span class="pc-mood">' + (known ? '<span>Morale ' + meter(p.morale, h.moodCls(p.morale)) + '</span><span>Stress ' + meter(E.shownStress(S, p), h.stressCls(E.shownStress(S, p))) + '</span>' : '<span>Not known yet</span>') + '</span>' +
          '<span class="pc-pay"><span class="pill ' + (gap < -.06 ? 'bad' : gap < 0 ? 'mixed' : 'good') + '">' + sgn(gap) + ' pay</span></span></button>';
      }).join('') || '<div class="empty" style="padding:14px">Nobody matches.</div>') + '</div>';
    } else {
      main = '<div class="filters"><button class="btn small primary" data-act="addPosAsk">+ Add position</button></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Position</th><th>Team</th><th>Level</th><th>Holder</th><th>Reports to</th><th>Tasks, last result</th><th>Load</th></tr></thead><tbody>' +
        S.order.filter(function (id) { return id !== 'ceo'; }).map(function (id) {
          var q = S.pos[id], p = E.holder(S, id);
          return '<tr class="click" data-act="goOrg" data-id="' + id + '"><td><b>' + esc(q.title) + '</b><br><span class="th">' + esc(q.th || '') + '</span></td><td>' + esc(unit(q.dept).en) + '</td><td><span class="lv-chip">' + q.lvl + '</span></td><td>' + (p ? esc(p.name) : '<span class="vacant-tag">Vacant</span>') + '</td><td>' + esc(S.pos[q.mgr] ? S.pos[q.mgr].title : '') + '</td>' +
            '<td><span class="tiles">' + q.tasks.map(function (t) { var l = t.hist.length ? t.hist[t.hist.length - 1] : null; return '<i class="tile ' + (l == null ? '' : l === 0 ? 'fail' : l === 2 ? 'res' : 'ok') + '" title="' + esc(t.name) + '"></i>'; }).join('') + '</span></td><td>' + (p ? h.loadTagP(S, p) : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    var selP = UI.dirTab === 'people' && UI.dirSel && S.people[UI.dirSel] && S.people[UI.dirSel].status !== 'gone' ? S.people[UI.dirSel] : null;
    return '<div class="dir' + (selP ? ' with-sheet' : '') + '"><div class="dir-main" data-scroll="dir"><h1>Directory</h1>' + tabs + main + '</div>' +
      (selP ? '<aside class="sheet" data-scroll="sheet"><button class="icon-btn pane-x" data-act="dirSel" data-id="" aria-label="Close">' + h.X + '</button>' + profile(S, selP) + '</aside>' : '') + '</div>';
  };
  U.ACT.goOrg = function (d) { U.go('org'); UI.orgView = 'chart'; UI.orgMode = 'report'; UI.sel = d.id; UI.drawer = true; UI.fitted = false; UI.centerOn = d.id; UI.dlg = null; render(); };

  /* ---------- one task: what moves its odds, and who does it ---------- */
  U.CHG.cover = function (v, d) { E.setCover(U.state, d.task, v || null); save(); render(); };
  U.ACT.taskInfo = function (d) { UI.dlg = { type: 'task', id: d.id }; render(); };
  U.ACT.taskBack = function (d) { E.unassignTask(U.state, d.id); save(); render(); };
  U.dialogs.task = function (S, d) {
    var f = E.findTask(S, d.id); if (!f) return '';
    var q = f.pos, t = f.task, doer = E.doerOf(S, q, t), o = E.taskOdds(S, q, t, doer), req = need(S, t);
    var parts = o.parts.map(function (x, i) { return '<div class="part"><span>' + esc(x[0]) + '</span><span class="d ' + (i === 0 ? '' : x[1] < 0 ? 'bad-t' : 'good-t') + '">' + (i === 0 && x[1] >= 0 ? pc(x[1]) : sgn(x[1])) + '</span></div>'; }).join('');
        var qual = doer && !o.auto ? '<p class="small muted" style="margin-top:8px">When it lands, how much it is worth: effort ×' + E.effortMult(S, doer).toFixed(2) + ', team culture ×' + E.teamMult(S, q.dept, t.link).toFixed(2) + ', their manager ×' + E.mgrMult(S, doer).toFixed(2) + '.</p>' : '';
    var body = '<p>' + valueText(t) + '. ' + linkText(S, q, t) + '. About ' + t.hrs + ' hours a week' + (t.auto ? ', a routine task that systems can take over' : '') + '.</p>' +
      '<div class="sk-row"><span>Needs ' + skillName(t.skill) + ' level ' + req + (doer ? ', ' + esc(doer.name) + ' has level ' + E.sk(doer, t.skill) : '') + '</span>' + dots(doer ? E.sk(doer, t.skill) : 0, req) + '</div>' +
      '<div class="odds"><div class="odds-num"><span>Chance it lands this week' + (doer ? ', done by ' + esc(doer.name) : '') + '</span><b>' + (o.auto ? 'automatic' : pc(o.p)) + '</b></div><div class="odds-bar"><i style="left:' + Math.max(0, o.p * 100 - 1) + '%;width:2%"></i></div></div>' + parts + qual +
      '<h4>Who does it</h4><div class="chips">' + (E.sharers(S, q, t).map(function (id) { var x = S.people[id]; return x ? '<span class="pill ' + (E.working(x) ? '' : 'bad') + '">' + esc(x.name) + (id === q.holder ? ' · their seat' : '') + '</span>' : ''; }).join('') || '<span class="pill bad">Nobody</span>') + '</div>' + (t.hist.length ? '<h4>Recent weeks</h4>' + hist(t) : '');
    return dlg(t.name, esc(q.title) + ' · ' + esc(unit(q.dept).en), body, (t.cover || (t.also && t.also.length) ? '<button class="btn" data-act="taskBack" data-id="' + t.id + '">Give back to the seat</button>' : '') + '<button class="btn" data-act="assignT" data-id="' + t.id + '" data-ic="userplus">Assign to…</button><button class="btn primary" data-act="closeDlg">Done</button>');
  };

  /* ---------- Results ---------- */
  U.ACT.resTab = function (d) { UI.resTab = d.v; render(); };
  U.ACT.logFilter = function (d) { UI.logFilter = d.v; render(); };
  function chart(series, opt) {
    opt = opt || {}; var n = 0; series.forEach(function (s) { n = Math.max(n, s.v.length); });
    if (n < 2) return '<div class="empty">Run a couple of weeks to see this.</div>';
    var mn = opt.min != null ? opt.min : Infinity, mx = opt.max != null ? opt.max : -Infinity;
    series.forEach(function (s) { s.v.forEach(function (v) { if (opt.min == null && v < mn) mn = v; if (opt.max == null && v > mx) mx = v; }); });
    if (mx === mn) mx = mn + 1; var W = 600, H = 170, L = 46, B = 18, T = 8;
    var X = function (i) { return L + i / (n - 1) * (W - L - 6); }, Y = function (v) { return T + (1 - (v - mn) / (mx - mn)) * (H - T - B); };
    var out = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">';
    [0, .5, 1].forEach(function (f) { var v = mn + (mx - mn) * f; out += '<line class="ax" x1="' + L + '" x2="' + (W - 6) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (L - 5) + '" y="' + (Y(v) + 3) + '" text-anchor="end">' + (opt.fmt ? opt.fmt(v) : Math.round(v)) + '</text>'; });
    if (opt.zero && mn < 0 && mx > 0) out += '<line x1="' + L + '" x2="' + (W - 6) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="#B2432E" stroke-dasharray="3 3"/>';
    series.forEach(function (s) { out += '<polyline fill="none" stroke="' + s.c + '" stroke-width="1.8" vector-effect="non-scaling-stroke" points="' + s.v.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); }).join(' ') + '"/>'; });
    out += '<text x="' + L + '" y="' + (H - 4) + '">week ' + (opt.from || 1) + '</text><text x="' + (W - 6) + '" y="' + (H - 4) + '" text-anchor="end">week ' + ((opt.from || 1) + n - 1) + '</text></svg>';
    return out + '<div class="legend">' + series.map(function (s) { return '<span><i style="background:' + s.c + '"></i>' + s.n + '</span>'; }).join('') + '</div>';
  }
  U.chart = chart;
  U.views.results = function (S) {
    var H = S.history, tabs = '<div class="tabs-line">' + [['months', 'Month by month', 'chart'], ['score', 'Scorecard', 'target'], ['log', 'Activity log', 'list']].map(function (x) { return '<button data-act="resTab" data-v="' + x[0] + '" data-ic="' + x[2] + '" aria-selected="' + (UI.resTab === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>', body = '';
    function col(k) { return H.map(function (x) { return x[k]; }); }
    if (UI.resTab === 'months') {
      body = '<div class="grid g2"><div class="card"><h3>Cash</h3>' + chart([{ n: 'Cash', c: '#172629', v: col('cash') }], { fmt: baht, zero: true }) + '</div>' +
        '<div class="card"><h3>Revenue and costs, per week</h3>' + chart([{ n: 'Revenue', c: '#4F7942', v: col('rev') }, { n: 'Costs', c: '#B2432E', v: col('cost') }, { n: 'New deals signed', c: '#B4953F', v: col('sales') }], { fmt: baht, min: 0 }) + '</div>' +
        '<div class="card"><h3>People</h3>' + chart([{ n: 'Morale', c: '#4F7942', v: col('morale') }, { n: 'Stress', c: '#B2432E', v: col('stress') }, { n: 'Uncertainty', c: '#879899', v: col('unc') }], { min: 0, max: 100 }) + '</div>' +
        '<div class="card"><h3>Culture</h3>' + chart([{ n: 'Cohesion', c: '#2F6F8F', v: H.map(function (x) { return x.coh * 100; }) }, { n: 'Alignment', c: '#B4953F', v: col('align') }, { n: 'Client satisfaction', c: '#172629', v: col('sat') }], { min: 0, max: 100 }) + '</div></div>' +
        '<div class="card" style="margin-top:var(--gapx)"><h3>Months <span>4 weeks each</span></h3>' + (S.months.length ? '<div class="tbl-scroll"><table class="tbl"><thead><tr><th>Month</th><th class="num">Revenue</th><th class="num">Costs</th><th class="num">Profit</th><th class="num">Cash at close</th><th class="num">People</th><th class="num">Morale</th><th class="num">Alignment</th></tr></thead><tbody>' +
          S.months.map(function (m) { return '<tr><td>Month ' + m.m + '</td><td class="num">' + full(m.rev) + '</td><td class="num">' + full(m.cost) + '</td><td class="num ' + (m.profit >= 0 ? 'good-t' : 'bad-t') + '">' + full(m.profit) + '</td><td class="num">' + full(m.cash) + '</td><td class="num">' + m.head + '</td><td class="num">' + Math.round(m.morale) + '</td><td class="num">' + Math.round(m.align) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">The first month closes after week 4.</div>') + '</div>';
    } else if (UI.resTab === 'score') {
      var sc = E.score(S);
      body = '<p class="lede">' + (S.over ? 'Final result.' : 'If the year ended today.') + '</p>' + U.scoreHtml(S, sc) +
        '<div class="card" style="margin-top:var(--gapx)"><h3>People movement</h3><dl class="kv"><dt>Started with</dt><dd>' + S.startHead + ' people</dd><dt>Hired</dt><dd>' + S.hired + '</dd><dt>Left</dt><dd>' + S.left + '</dd><dt>Practices</dt><dd>' + D.SKILLS.filter(function (s) { return S.practices[s.id].tier === 2; }).length + ' trained, ' + D.SKILLS.filter(function (s) { return S.practices[s.id].tier === 3; }).length + ' embedded</dd></dl></div>';
    } else {
      var types = [['all', 'Everything', 'list'], ['bad', 'Problems', 'warn'], ['good', 'Wins', 'check'], ['insight', 'Learned', 'bulb'], ['people', 'People', 'people'], ['team', 'Managers', 'lines'], ['event', 'Events', 'flag'], ['money', 'Money', 'money']];
      var list = S.feed.filter(function (f) { return UI.logFilter === 'all' || f.t === UI.logFilter; }).slice(-250).reverse();
      body = '<div class="filters"><div class="seg">' + types.map(function (x) { return '<button data-act="logFilter" data-v="' + x[0] + '" data-ic="' + x[2] + '" aria-pressed="' + (UI.logFilter === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div></div><div class="card"><ul class="feed">' + (list.map(U.feedLi).join('') || '<li class="empty">Nothing yet.</li>') + '</ul></div>';
    }
    return '<div class="page" data-scroll="results"><h1>Results</h1>' + tabs + body + '</div>';
  };

  /* a select inside a clickable row must not open the row */
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('select')) e.stopPropagation(); }, true);
})();
