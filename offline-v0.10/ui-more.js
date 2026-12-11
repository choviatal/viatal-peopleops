/* People Ops v0.4 - screens, part 5: Recruitment, the payroll review, putting problems right, handing tasks to people. */
(function () {
  'use strict';
  var D = window.PO_DATA, E = window.PO, U = window.PO_UI, UI = U.UI, h = U.h, IC = U.IC;
  var esc = h.esc, baht = h.baht, full = h.full, pc = h.pc, sgn = h.sgn, unit = h.unit, dots = h.dots, dlg = h.dlg, ico = h.ico, toast = h.toast, save = h.save, skillName = h.skillName, traitPills = h.traitPills;
  function render() { U.render(); }
  function pl(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  /* ---------- Recruitment: one tab per opening; seats of the same kind in the same place share a tab ---------- */
  U.ACT.recTab = function (d) { UI.recTab = d.v; render(); };
  U.CHG.recSeat = function (v, d) { UI.recSeat[d.k] = v; render(); };
  U.ACT.reject = function (d) { var r = E.rejectCand(U.state, d.cid); if (r.err) toast(r.err); else if (r.over) toast('More than three turn-downs this week: HR is feeling it.'); save(); render(); };
  U.ACT.moreCands = function (d) { var r = E.requestMore(U.state, d.k); toast(r.err || 'Asked. They arrive next week.'); save(); render(); };
  U.ACT.hire = function (d) {
    var S = U.state, c = S.cands.filter(function (x) { return x.id === d.cid; })[0]; if (!c) return;
    var q0 = S.pos[c.forPos], key = q0 ? E.openKey(S, q0) : null, r = E.hire(S, d.cid, key ? UI.recSeat[key] : null);
    if (r.err) toast(r.err); else { toast(S.people[r.pid].name + ' joins as ' + E.posOf(S, S.people[r.pid]).title); UI.fitted = false; if (key) delete UI.recSeat[key]; }
    save(); render();
  };
  function ib(act, attrs, icon, label, tip, cls) { return '<button class="ib ' + (cls || '') + '" data-act="' + act + '" ' + attrs + ' data-tip="' + esc(tip || label) + '" aria-label="' + esc(tip || label) + '">' + ico(IC[icon], 17) + '<small>' + label + '</small></button>'; }
  function candCard(S, g, c, fullUp) {
    var p = c.person, q = S.pos[g.seats[0]], mk = D.POS[g.tpl].salary * S.idx.pay * (g.loc !== 'hq' && S.branch && S.branch.pay ? S.branch.pay : 1), at = -1, ratio = c.ask / mk;
    S.cal.forEach(function (b, i) { if (b && b.t === 'interview' && b.cid === c.id && i >= E.minIndex(S)) at = i; });
    var need = {}; (q.tasks.length ? q.tasks : q.reliefTasks || []).forEach(function (t) { need[t.skill] = Math.max(need[t.skill] || 0, t.req); });
    var ids = Object.keys(need).sort(function (a, b) { return need[b] - need[a]; }).concat(Object.keys(c.claimed).filter(function (k) { return !need[k]; }));
    var skills = ids.map(function (k) { var has = c.claimed[k] || 0, nd = need[k] || 0, low = nd && has < nd; return '<div class="sk-row' + (nd ? ' req' : ' extra') + (low ? ' low' : '') + '" data-tip="' + esc(D.SKILL[k].en) + ': level ' + has + (nd ? ', the seat needs ' + nd + (low ? '. Too low.' : '') : '. Not needed for this seat.') + '"><span>' + skillName(k) + '</span>' + h.dots(has, nd) + '</div>'; }).join('');
    var pos = Math.max(0, Math.min(1, (ratio - .8) / .4)) * 100, tone = ratio > 1.05 ? 'bad' : ratio > 1 ? 'warn' : 'good';
    return '<div class="card cand' + (c.interviewed ? ' seen' : '') + '"><div class="cand-flag ' + (c.interviewed ? 'yes' : 'no') + '">' + ico(c.interviewed ? IC.check : IC.help, 14) + '<b>' + (c.interviewed ? 'Interviewed' : 'Not interviewed yet') + '</b>' + (at >= 0 ? '<span>' + ico(IC.mic, 12) + (c.interviewed ? 'again ' : '') + h.slotName(at) + '</span>' : '') + '</div><div class="cand-h">' + h.avatar(p) + '<div class="cand-n"><b>' + esc(p.name) + '</b>' +
      '<div class="ask tap-tip" data-tip="Asks ' + full(c.ask) + ' a month. The market pays ' + full(mk) + ' for this seat. The mark in the middle is the market."><span class="ask-v">' + baht(c.ask) + '</span><span class="ask-bar"><i class="mkt"></i><i class="dot ' + tone + '" style="left:' + pos.toFixed(0) + '%"></i></span><span class="ask-d ' + tone + '">' + sgn(ratio - 1) + '</span></div></div>' +
      '<button class="icon-btn" data-act="reject" data-cid="' + c.id + '" data-tip="Turn down. Past three a week, HR pays for it." aria-label="Reject ' + esc(p.name) + '">' + ico(IC.ban, 16) + '</button></div>' +
      '<h3>Skills <span>' + (c.verified ? 'verified' : 'as claimed') + '</span></h3><div class="sk-list">' + skills + '</div>' +
      '<div class="chips" style="margin-top:8px">' + (c.interviewed ? traitPills(p) : '<span class="pill unk">Traits unknown</span>') + '</div>' +
      '<div class="acts">' + (at >= 0 ? '<span class="pill good" data-ic="mic">' + h.slotName(at) + '</span>' : '<button class="btn small' + (c.interviewed ? '' : ' primary') + '" data-act="book" data-t="interview" data-cid="' + c.id + '" data-ic="mic">' + (c.interviewed ? 'Again' : 'Interview') + '</button>') +
      '<button class="btn small' + (c.interviewed ? ' primary' : '') + '" data-act="hire" data-cid="' + c.id + '"' + (c.interviewed && !fullUp ? '' : ' disabled') + ' data-ic="userplus" data-tip="' + (c.interviewed ? 'Hire. Hiring cost ' + baht(E.hireFee(S, c)) : 'Interview them first') + '">Hire' + (c.interviewed ? ' · ' + baht(E.hireFee(S, c)) : '') + '</button></div></div>';
  }
  U.views.recruit = function (S) {
    var ops = E.openings(S), nOpen = S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder; }).length;
    var head = '<div class="rec-top"><h1>Recruitment' + (nOpen ? ' <span class="bubble" data-tip="' + pl(nOpen, 'open seat') + '">' + nOpen + '</span>' : '') + '</h1><span class="top-gap"></span>' + ib('addPosAsk', '', 'seat', 'Add', 'Add a position') + '</div>';
    if (!ops.length) return '<div class="page" data-scroll="recruit">' + head + '<div class="card"><div class="empty">No open seats.</div></div></div>';
    var g = ops.filter(function (x) { return x.key === UI.recTab; })[0] || ops[0]; UI.recTab = g.key;
    var tabs = '<div class="tabs-line rec-tabs">' + ops.map(function (x) {
      return '<button data-act="recTab" data-v="' + x.key + '" aria-selected="' + (x.key === g.key) + '">' + esc(x.title) + (S.branch ? ' <span class="th">' + esc(E.locName(S, x.loc)) + '</span>' : '') + (x.seats.length > 1 ? '<span class="pill mixed x2" data-tip="' + x.seats.length + ' open seats of this kind share these candidates">×' + x.seats.length + '</span>' : '') + '<span class="count">' + x.cands.length + '</span></button>';
    }).join('') + '</div>';
    var seat = g.seats.indexOf(UI.recSeat[g.key]) >= 0 ? UI.recSeat[g.key] : g.seats[0], fullUp = E.headAt(S, g.loc) >= E.officeCap(S, g.loc) + 2, io = E.interviewOdds(S);
    function seatLine(id) { var q = S.pos[id], m = S.pos[q.mgr], open = q.tasks.filter(function (t) { return !E.doerOf(S, q, t); }).length; return 'under ' + (m ? m.title : '') + ' · open since week ' + q.openSince + ' · ' + (open ? pl(open, 'task') + ' uncovered' : 'tasks covered'); }
    var seats = g.seats.length > 1
      ? '<div class="note"><b>' + g.seats.length + ' positions.</b> They share one pool of candidates.</div><div class="field">Hire into<select data-chg="recSeat" data-k="' + g.key + '">' + g.seats.map(function (id) { return '<option value="' + id + '"' + (id === seat ? ' selected' : '') + '>' + esc(seatLine(id)) + '</option>'; }).join('') + '</select></div>'
      : '<p class="small muted">' + esc(seatLine(seat)) + '</p>';
    var calc = 'How well an interview reads a candidate. Practice level ' + D.TIERS[io.tier].en + ': ' + pc(io.base) + '. Your own Interpersonal (level ' + io.int + ') and Analytical Thinking (level ' + io.ana + '): +' + Math.round(io.bonus * 100) + '%. Together: each read is right ' + pc(io.acc) + ' of the time, ' + io.n + ' trait' + (io.n > 1 ? 's' : '') + ' per interview.' + (io.tier === 1 ? ' CV skills may be inflated until you learn the practice.' : ' CV skills are corrected.');
    var bar = '<div class="ib-row">' + (g.more ? '<span class="pill mixed" data-ic="clock">More next week</span>' : ib('moreCands', 'data-k="' + g.key + '"', 'inbox', 'More', 'Request more candidates. They arrive next week and cost HR about three hours.', 'primary')) +
      ib('assignAsk', 'data-pos="' + seat + '"', 'move', 'Move', 'Move someone into this seat') + ib('moveAsk', 'data-pos="' + seat + '"', 'lines', 'Manager', 'Change who this seat reports to') + ib('goOrg', 'data-id="' + seat + '"', 'org', 'Chart', 'See this seat on the chart') + ib('closePos', 'data-pos="' + seat + '"', 'trash', 'Close', 'Close this position') +
      '<span class="top-gap"></span><span class="pill" data-ic="mic">' + esc(D.TIERS[io.tier].en) + ' · ' + pc(io.acc) + '</span><span class="info-btn tap-tip" tabindex="0" role="note" aria-label="' + esc(calc) + '" data-tip="' + esc(calc) + '">' + ico(IC.info, 14) + '</span></div>';
    var cards = g.cands.map(function (c) { return candCard(S, g, c, fullUp); }).join('') || '<div class="empty">No candidates. Request more.</div>';
    return '<div class="page" data-scroll="recruit">' + head + tabs + '<div class="card rec-head"><h3><b>' + esc(g.title) + ' <span class="th">' + esc(g.th || '') + '</span></b><span>' + esc(unit(g.dept).en) + '</span></h3>' + seats + bar + (fullUp ? '<div class="note bad">' + esc(E.locName(S, g.loc)) + ' is full. Move to a bigger office before you hire here.</div>' : '') + '</div>' +
      '<div class="cand-grid">' + cards + '</div></div>';
  };

  /* ---------- payroll review ---------- */
  U.ACT.payOpen = function () { UI.dlg = { type: 'payroll' }; render(); };
  U.ACT.payApprove = function () { var r = E.payApprove(U.state); toast(r.err || (r.fixed ? 'Approved. Finance fixes ' + pl(r.fixed, 'gap') + ' first.' : 'Approved.')); UI.dlg = null; save(); render(); };
  U.ACT.payCheck = function () { UI.dlg = null; U.book({ t: 'paycheck' }, { then: { pay: 1 } }); };
  U.payCard = function (S) {
    var pr = S.payrun; if (!pr || pr.approved) return '';
    return '<div class="bl-card dec" style="margin-top:10px"><h4>' + ico(IC.stamp, 15) + ' Payroll for month ' + pr.month + '</h4><p>Due this week.</p><div class="bl-act"><button class="btn small primary" data-act="payOpen">Review</button></div></div>';
  };
  U.dialogs.payroll = function (S) {
    var pr = S.payrun;
    if (!pr) return dlg('Payroll', '', '<div class="empty">Nothing to review right now.</div>', '<button class="btn primary" data-act="closeDlg">Close</button>');
    var fl = pr.issues.filter(function (i) { return i.flagged; }), diff = pr.prev ? pr.total - pr.prev : null, booked = S.cal.some(function (b) { return b && b.t === 'paycheck'; });
    var tiles = '<div class="grid g3" style="margin-bottom:12px"><div class="card"><div class="tile-k"><span>People paid</span></div><div class="tile-v">' + pr.head + '</div></div><div class="card"><div class="tile-k"><span>Total</span></div><div class="tile-v">' + baht(pr.total) + '</div></div>' +
      '<div class="card"><div class="tile-k"><span>Against last month</span></div><div class="tile-v">' + (diff == null ? '-' : (diff >= 0 ? '+' : '-') + baht(Math.abs(diff))) + '</div></div></div>';
    var gaps = fl.length ? '<div class="rows">' + fl.map(function (i) { return '<div class="row static"><span class="f-ic f-bad">' + ico(IC.warn, 15) + '</span><span class="row-m"><b>' + esc(i.text) + '</b></span><span class="row-r"><span class="pill ' + (i.byYou ? 'info' : '') + '">' + (i.byYou ? 'found by you' : 'found by Finance') + '</span></span></div>'; }).join('') + '</div>' : '<div class="empty">No gaps found.</div>';
    var sure = pr.checked ? ['good', 'You checked every line.'] : pr.sure >= .75 ? ['good', 'Finance is confident nothing else is missing.'] : pr.sure >= .5 ? ['warn', 'Finance thinks it is complete, but is not sure.'] : ['bad', 'Finance has not checked it closely.'];
    var body = tiles + '<h4>Missing or wrong <span class="wk-counts"><i class="' + (fl.length ? 'c-bad' : 'c-good') + '">' + fl.length + '</i></span></h4>' + gaps +
      '<div class="blurb ' + sure[0] + '" style="margin-top:10px">' + ico(IC.bulb, 14) + '<span>' + sure[1] + '</span></div>' +
      (fl.length ? '<p class="small muted" style="margin-top:8px">Finance fixes these before paying: about ' + fl.length * 2 + ' hours of their week.</p>' : '') +
      (pr.approved ? '' : '<p class="small muted">A gap nobody catches goes out wrong: someone is paid late or short, or cash leaks.</p>');
    var foot = pr.approved ? '<span class="pill good">Approved</span><span class="top-gap"></span><button class="btn primary" data-act="closeDlg">Close</button>'
      : '<button class="btn" data-act="payCheck"' + (pr.checked || booked ? ' disabled' : '') + ' data-tip="One block of your time. It finds whatever Finance missed, and the block stays on your calendar.">Check line by line</button><button class="btn primary" data-act="payApprove">Approve</button>';
    return dlg('Payroll for month ' + pr.month, pr.approved ? 'Approved' : 'Due this week', body, foot);
  };

  /* ---------- a problem in the log: hand it to someone, or fix it yourself ---------- */
  U.ACT.fixAsk = function (d) { UI.dlg = { type: 'fixAsk', n: +d.n }; render(); };
  U.ACT.fixMine = function (d) { var S = U.state, e = E.entry(S, +d.n); if (!E.fixable(S, e)) { toast('That one is closed or already in hand'); return; } UI.dlg = null; U.book({ t: 'fix', n: +d.n }, { place: true }); };
  U.ACT.fixAssign = function (d) { var S = U.state, r = E.fixAssign(S, +d.n, d.pid); toast(r.err || S.people[d.pid].name + ' takes it on. About four hours of their week.'); UI.dlg = null; save(); render(); };
  U.dialogs.fixAsk = function (S, d) {
    var e = E.entry(S, d.n); if (!e) return '';
    function word(a) { return a >= .7 ? ['good', 'Likely'] : a >= .5 ? ['mixed', 'Fair chance'] : ['bad', 'Long shot']; }
    var me = word(E.fixOdds(S, S.people.ceo, e)), kind = { people: 'a people problem', work: 'a problem in the work', money: 'a money problem' }[E.fixKind(e)];
    var list = E.people(S).filter(function (p) { return E.working(p) && p.status === 'active'; }).sort(function (a, b) { return E.fixOdds(S, b, e) - E.fixOdds(S, a, e); }).slice(0, 8);
    var rows = list.map(function (p) { var w = word(E.fixOdds(S, p, e)); return '<button class="row" data-act="fixAssign" data-n="' + e.n + '" data-pid="' + p.id + '">' + h.avatar(p) + '<span class="row-m"><b>' + esc(p.name) + '</b><small>' + esc(E.posOf(S, p).title) + '</small></span><span class="row-r"><span class="pill ' + w[0] + '">' + w[1] + '</span>' + h.loadTagP(S, p) + '</span></button>'; }).join('');
    return dlg('Who puts this right?', esc(E.short(e.x)), '<p class="small muted">It is ' + kind + '. It adds about four hours to their week. You: <b>' + me[1] + '</b>, with one block.</p><div class="rows">' + rows + '</div>',
      '<button class="btn" data-act="closeDlg">Cancel</button><button class="btn primary" data-act="fixMine" data-n="' + e.n + '" data-ic="calplus">Fix it myself</button>', true);
  };

  /* ---------- hand one or several tasks to one or several people ---------- */
  U.ACT.assignT = function (d) { var ids = d.id ? [d.id] : UI.tsel.slice(); if (!ids.length) return; var f = E.findTask(U.state, ids[0]); UI.dlg = { type: 'assignT', tasks: ids, pids: [], grp: f ? f.pos.dept : 'all' }; render(); };
  U.ACT.assignTWho = function (d) { var P = UI.dlg, i = P.pids.indexOf(d.id); if (i >= 0) P.pids.splice(i, 1); else if (P.pids.length < 4) P.pids.push(d.id); else toast('Four people at most'); render(); };
  U.ACT.assignTGrp = function (d) { UI.dlg.grp = d.v; render(); };
  U.ACT.assignTDo = function () {
    var S = U.state, P = UI.dlg, r = E.assignTasks(S, P.tasks, P.pids);
    if (r.err) { toast(r.err); return; }
    toast('Handed over.' + (r.notes.length ? ' ' + r.notes.join(' ') : '')); UI.dlg = null; UI.tsel = []; save(); render();
  };
  U.dialogs.assignT = function (S, d) {
    var fs = d.tasks.map(function (id) { return E.findTask(S, id); }).filter(Boolean); if (!fs.length) return '';
    var t0 = fs[0].task, q0 = fs[0].pos, req = E.fitFor(S, t0.id, S.people.ceo).req, grp = d.grp;
    var seg = '<div class="seg small" style="margin:8px 0">' + [['all', 'Everyone']].concat(h.units().map(function (u) { return [u, unit(u).en]; })).map(function (x) { return '<button data-act="assignTGrp" data-v="' + x[0] + '" aria-pressed="' + (grp === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>';
    var first = d.pids[0] ? S.people[d.pids[0]] : null;
    var list = E.people(S).filter(function (p) { return E.working(p) && p.status === 'active' && (grp === 'all' || p.dept === grp); }).sort(function (a, b) { return E.sk(b, t0.skill) - E.sk(a, t0.skill) || E.loadOf(S, a) - E.loadOf(S, b); });
    var rows = list.map(function (p) {
      var on = d.pids.indexOf(p.id) >= 0, own = fs.every(function (f) { return f.pos.holder === p.id; }), tv = first && first.id !== p.id ? E.tie(S, first.id, p.id) : 0;
      var right = dots(E.sk(p, t0.skill), req) + h.loadTagP(S, p) + (Math.abs(tv) >= 12 ? '<span class="pill ' + (tv > 0 ? 'good' : 'bad') + '">' + (tv > 0 ? 'gets on with ' : 'friction with ') + esc(first.name.split(' ')[0]) + '</span>' : '') + '<span class="chk' + (on ? ' on' : '') + '">' + (on ? '✓' : '') + '</span>';
      return '<button class="row' + (on ? ' sel' : '') + '" data-act="assignTWho" data-id="' + p.id + '">' + h.avatar(p) + '<span class="row-m"><b>' + esc(p.name) + '</b><small>' + esc(E.posOf(S, p).title) + (own ? ' · their own seat' : p.dept !== q0.dept ? ' · another team' : '') + '</small></span><span class="row-r">' + right + '</span></button>';
    }).join('') || '<div class="empty">Nobody here.</div>';
    var what = fs.length === 1 ? esc(t0.name) + ' <span class="th">' + esc(q0.title) + '</span>' : fs.length + ' tasks: ' + esc(fs.map(function (f) { return f.task.name; }).join(', '));
    return dlg('Assign to…', '', '<p><b>' + what + '</b></p><p class="small muted">Dots: ' + esc(D.SKILL[t0.skill].en) + ', has against needs' + (fs.length > 1 ? ' (first task)' : '') + '. Pick one person, or up to four to share it.</p>' + seg + '<div class="rows">' + rows + '</div>',
      '<button class="btn" data-act="closeDlg">Cancel</button><button class="btn primary" data-act="assignTDo"' + (d.pids.length ? '' : ' disabled') + '>Assign to ' + d.pids.length + '</button>', true);
  };
})();
