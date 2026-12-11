/* People Ops v0.7 - screens, part 8: lead through others. Loaded last. */
(function () {
  'use strict';
  var D = window.PO_DATA, E = window.PO, U = window.PO_UI, UI = U.UI, IC = U.IC, h = U.h;
  var esc = h.esc, baht = h.baht, full = h.full, pc = h.pc, ico = h.ico, meter = h.meter, dlg = h.dlg, toast = h.toast, save = h.save, rich = h.rich;
  function render() { U.render(); }
  function first(n) { return String(n).split(' ')[0]; }

  /* ---------- Item 1: a click picks a booked block (Ctrl+C copies it); a double click or double tap opens it ---------- */
  var slot71 = U.ACT.slot;
  U.ACT.slot = function (d, el, e) {
    var S = U.state, i = +d.i;
    if (UI.place || i < E.minIndex(S)) return slot71(d, el, e);
    var hd = E.headOf(S, i), b = S.cal[hd];
    if (!b || b.t === 'event') return slot71(d, el, e);
    var now = Date.now(), dbl = UI.tap7 && UI.tap7.i === hd && now - UI.tap7.t < 450;
    UI.tap7 = dbl ? null : { i: hd, t: now };
    if (dbl) return slot71(d, el, e);
    UI.calSel = hd; render();
  };
  U.ACT.blockOpen = function (d) { UI.tap7 = null; var hd = E.headOf(U.state, +d.i); UI.tap7 = { i: hd, t: Date.now() }; U.ACT.slot({ i: String(hd) }); };

  /* ---------- Item 2: a name in the weekly results and the log carries the person's position ---------- */
  var posKey = null, posMap = null;
  function withPos(html) {
    var S = U.state; if (!S || !html || html.indexOf('<b>') < 0) return html;
    var key = S.seq + ':' + S.week;
    if (key !== posKey) { posMap = {}; Object.keys(S.people).forEach(function (k) { var p = S.people[k], t = E.titleOf(S, p); if (k !== 'ceo' && p.name && t && p.status !== 'gone') posMap[esc(p.name)] = t; }); posKey = key; }
    var done = {};
    return html.replace(/<b>([^<]{3,60})<\/b>/g, function (m, nm) {
      var t = posMap[nm]; if (!t || done[nm] || html.indexOf('<b>' + esc(t) + '</b>') >= 0) return m;
      done[nm] = 1; return m + '<small class="who-pos">' + esc(t) + '</small>';
    });
  }
  U.withPos = withPos;
  var rich72 = U.h.rich; U.h.rich = function (t) { return withPos(rich72(t)); };
  var feedLi72 = U.feedLi; U.feedLi = function (f) { return withPos(feedLi72(f)); };

  /* ---------- Item 3: one save point you can go back to (the game also keeps your latest progress by itself) ---------- */
  var SAVE7 = 'people-ops-v010-save';
  function sk7() { return U.UI && U.UI.me10 ? SAVE7 + '-' + U.UI.me10.code : SAVE7; }   /* one save point per tester code */
  function readSave() { try { var t = localStorage.getItem(sk7()); if (!t) return null; var o = JSON.parse(t); return o && o.state && o.state.v === 10 ? o : null; } catch (e) { return null; } }
  U.readSave = readSave;
  function when(at) { var t = new Date(at), two = function (n) { return (n < 10 ? '0' : '') + n; }; return t.getDate() + '/' + (t.getMonth() + 1) + ' ' + two(t.getHours()) + ':' + two(t.getMinutes()); }
  IC.save = IC.save || '<path d="M5 3h11l3 3v13a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/>';
  function saveBox(S) {
    var sv = readSave(), busy = UI.running;
    return '<div class="save-box"><div class="save-h">' + ico(IC.save, 14) + '<b>Save point</b><span>' + (sv ? 'Week ' + sv.week + ', saved ' + when(sv.at) : 'None yet') + '</span></div>' +
      '<div class="save-b"><button class="btn small" data-act="saveGame"' + (busy || S.over ? ' disabled' : '') + '>' + (sv ? 'Save over it' : 'Save game') + '</button>' +
      '<button class="btn small" data-act="saveLoadAsk"' + (sv && !busy ? '' : ' disabled') + '>Load save</button>' +
      '<button class="btn small" data-act="saveDelAsk"' + (sv ? '' : ' disabled') + '>Delete save</button></div>' +
      '<p class="small muted">One save point. Your latest progress is also kept on its own in this browser.</p></div>';
  }
  U.saveBox = saveBox;
  U.dialogs.saveMenu = function (S) { return dlg('Save point', '', saveBox(S), ''); };
  U.ACT.saveMenu = function () { UI.dlg = { type: 'saveMenu' }; render(); };
  var more73 = U.dialogs.more;
  U.dialogs.more = function (S, d) {
    var out = more73(S, d), rows = saveBox(S);
    return out.indexOf('more-list') >= 0 ? out.replace(/(<div class="more-list">[\s\S]*?<\/div>)/, function (m) { return m + rows; }) : out;
  };
  U.ACT.saveGame = function () {
    var S = U.state; if (UI.running || S.over) return;
    try { localStorage.setItem(sk7(), JSON.stringify({ at: Date.now(), week: S.week, state: S })); toast('Saved: week ' + S.week + '.'); }
    catch (e) { toast('Saving is not available in this view.'); }
    render();
  };
  U.ACT.saveLoadAsk = function () { UI.dlg = { type: 'saveLoad' }; render(); };
  U.ACT.saveDelAsk = function () { UI.dlg = { type: 'saveDel' }; render(); };
  U.dialogs.saveLoad = function (S) { var sv = readSave(); return dlg('Go back to your save?', '', sv ? '<p>Your game goes back to <b>week ' + sv.week + '</b>, saved ' + when(sv.at) + '. Everything since then is lost. The save point stays.</p>' : '<p>There is no save.</p>', '<button class="btn" data-act="closeDlg">Keep playing</button>' + (sv ? '<button class="btn primary" data-act="saveLoad">Go back to week ' + sv.week + '</button>' : '')); };
  U.dialogs.saveDel = function () { return dlg('Delete your save?', '', '<p>The save point is gone for good. The game you are playing now is not touched.</p>', '<button class="btn" data-act="closeDlg">Keep it</button><button class="btn danger" data-act="saveDel">Delete save</button>'); };
  U.ACT.saveLoad = function () {
    var sv = readSave(); if (!sv) { UI.dlg = null; render(); return; }
    UI.running = false; clearTimeout(UI.timer); U.state = sv.state; UI.run = null; UI.dlg = null; UI.sel = null; UI.dirSel = null; UI.place = null; UI.calSel = null; UI.fitted = false; UI.hubLoc = 'hq';
    save(); toast('Back to week ' + sv.week + '.'); render();
  };
  U.ACT.saveDel = function () { try { localStorage.removeItem(sk7()); } catch (e) { /* nothing to remove */ } UI.dlg = null; toast('Save deleted.'); render(); };

  /* ---------- Item 5: temporary seats: choose the contract when you open a seat or on Recruitment; the contract cards ---------- */
  function termName(m) { return m ? m + '-month contract' : 'Permanent'; }
  var addPos75 = U.dialogs.addPos;
  U.dialogs.addPos = function (S, d) {
    var out = addPos75(S, d), t = d.term ? +d.term : 0;
    var f = '<div class="field">Contract<select data-chg="dlgSet" data-f="term"><option value=""' + (!t ? ' selected' : '') + '>Permanent</option>' + E.TERMS.map(function (m) { return '<option value="' + m + '"' + (t === m ? ' selected' : '') + '>Temporary: ' + m + ' months</option>'; }).join('') + '</select></div>' +
      (t ? '<div class="note">A contract job draws fewer and weaker candidates, and carries no benefits cost. It ends on its date unless someone acts: a good HR person reminds you a month before.</div>' : '');
    return out.replace('<h4>Tasks this position comes with</h4>', f + '<h4>Tasks this position comes with</h4>');
  };
  U.ACT.addPosDo = function () { var S = U.state, r = E.addPosition(S, UI.dlg.tpl, UI.dlg.mgr, UI.dlg.term ? +UI.dlg.term : null); if (r.err) { toast(r.err); return; } UI.sel = r.id; UI.dlg = null; UI.fitted = false; U.go('org'); save(); render(); };
  var recruit75 = U.views.recruit;
  U.views.recruit = function (S) {
    var out = recruit75(S), ops = E.openings(S); if (!ops.length) return out;
    var g = ops.filter(function (x) { return x.key === UI.recTab; })[0] || ops[0], seat = g.seats.indexOf((UI.recSeat || {})[g.key]) >= 0 ? UI.recSeat[g.key] : g.seats[0], q = S.pos[seat], t = q ? q.term || 0 : 0;
    var bar = '<div class="rec-term"><span class="small">Contract</span><div class="seg small" role="group" aria-label="Contract">' + [0].concat(E.TERMS).map(function (m) { return '<button data-act="recTerm" data-pos="' + seat + '" data-v="' + m + '" aria-pressed="' + (t === m) + '"' + (S.over ? ' disabled' : '') + ' data-tip="' + esc(m ? 'Temporary, ' + m + ' months: fewer and weaker candidates, no benefits cost' : 'Permanent: the usual pool') + '">' + (m ? m + ' months' : 'Permanent') + '</button>'; }).join('') + '</div><span class="small muted">' + (t ? 'Fewer, weaker candidates. No benefits.' : '') + '</span></div>';
    return out.replace('<div class="cand-grid">', bar + '<div class="cand-grid">');
  };
  U.ACT.recTerm = function (d) { var S = U.state, r = E.setTerm(S, d.pos, +d.v || null); if (r.err) { toast(r.err); return; } if (!r.same) toast((+d.v ? d.v + '-month contract' : 'Permanent') + ': the advert changes. Candidates you interviewed stay.'); save(); render(); };
  U.contractCard = function (S, x) {
    var p = S.people[x.pid]; if (!p) return '';
    var due = x.due <= S.week, owedAtEnd;
    if (x.step === 'remind') {
      var c = p.contract; if (!c) return '';
      var days = (c.end - c.start) * 7; owedAtEnd = days < 120 ? 0 : days < 365 ? p.salary : p.salary * 3;
      var ch = [['renew', 'Renew', 'Another ' + c.term + ' months, to week ' + (c.end + E.termWeeks(c.term)) + '.'], ['perm', 'Make permanent', 'They stay; benefits start. They are glad.'],
        ['endPay', 'End it, pay severance', owedAtEnd ? E.money(owedAtEnd) + ' under the law.' : 'Under 120 days: nothing is due. Paying half a month is a thank-you.'],
        ['endNo', 'End it, no severance', owedAtEnd ? 'The law says ' + E.money(owedAtEnd) + ' is due: they may complain to the labour office.' : 'Nothing is due.']];
      return '<div class="bl-card dec contract' + (due ? ' due' : '') + '"><h4>' + ico(IC.brief, 15) + ' ' + rich(E.backlogTitle(S, x)) + '</h4><p>' + rich(p.name + ' is on a ' + c.term + '-month contract. HR flagged it a month ahead.') + '</p>' +
        '<div class="case-ch two">' + ch.map(function (y) { return '<button class="btn small" data-act="contractDo" data-id="' + x.id + '" data-c="' + y[0] + '"><b>' + esc(y[1]) + '</b><small>' + esc(y[2]) + '</small></button>'; }).join('') + '</div>' +
        '<div class="bl-act"><span class="pill mixed">Ends week ' + c.end + '</span><button class="btn small" data-act="seePerson" data-id="' + p.id + '">See ' + esc(first(p.name)) + '</button></div></div>';
    }
    var owed = x.owed || 0;
    var ch2 = owed ? [['pay', 'Pay ' + E.money(owed), 'What the law says is due.'], ['nopay', 'Do not pay', 'Saves the money now. They may complain to the labour office; the team talks.']]
      : [['pay', 'Pay a thank-you', 'Half a month, ' + E.money(Math.round(p.salary * .5)) + '. Nothing is due; the team notices.'], ['nopay', 'Nothing', 'Nothing is due under the law.']];
    return '<div class="bl-card dec contract' + (due ? ' due' : '') + '"><h4>' + ico(IC.door || IC.brief, 15) + ' ' + rich(E.backlogTitle(S, x)) + '</h4><p>' + rich(p.name + '\'s contract ended in week ' + (p.contract ? p.contract.ended || p.contract.end : S.week) + (owed ? '. Under the law ' + E.money(owed) + ' of severance is due.' : '. They worked under 120 days: no severance is due.')) + '</p>' +
      '<div class="case-ch two">' + ch2.map(function (y) { return '<button class="btn small" data-act="contractDo" data-id="' + x.id + '" data-c="' + y[0] + '"><b>' + esc(y[1]) + '</b><small>' + esc(y[2]) + '</small></button>'; }).join('') + '</div>' +
      '<div class="bl-act"><span class="pill ' + (due ? 'bad' : 'mixed') + '">' + (due ? 'Answer this week' : 'Answer by week ' + x.due) + '</span><span class="small muted">No answer counts as not paid.</span></div></div>';
  };
  U.ACT.contractDo = function (d) { var r = E.decideContract(U.state, d.id, d.c); toast(r.err || r.msg || 'Done.'); save(); render(); };

  /* ---------- Item 6: presets and the schedule board come with a Secretary ---------- */
  IC.cal = IC.cal || IC.refresh;
  var presets76 = U.presetsHtml;
  U.presetsHtml = function (S) {
    var sec = E.secretary(S);
    if (!sec) return '<h4>Presets</h4><div class="sec-lock">' + ico(IC.secretary || IC.cal, 16) + '<span>Presets and a standing weekly schedule come with a <b>Secretary</b>. They book your week and move blocks when an event lands.</span><button class="btn small" data-act="secHire">Open the seat</button></div>';
    return presets76(S).replace('<h4>Presets</h4>', '<h4>Presets <button class="btn tiny" data-act="boardOpen" data-ic="cal">Schedule board</button></h4>');
  };
  U.ACT.secHire = function () { UI.pick = null; UI.dlg = { type: 'addPos', tpl: 'secretary', mgr: 'ceo' }; render(); };
  U.ACT.boardOpen = function () { UI.pick = null; UI.dlg = { type: 'board' }; render(); };
  function seg(row, f, opts, cur) { return '<div class="seg small">' + opts.map(function (o) { return '<button data-act="boardSet" data-row="' + row + '" data-f="' + f + '" data-v="' + o[0] + '" aria-pressed="' + (String(cur) === String(o[0])) + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
  U.dialogs.board = function (S) {
    var sec = E.secretary(S); if (!sec) return dlg('Schedule board', '', '<p>You need a Secretary for this.</p>', '<button class="btn" data-act="closeDlg">Close</button>');
    var B = E.boardOf(S), L = Math.max(1, E.sk(sec, 'pln')), dr = E.directReports(S);
    var people = dr.map(function (p) {
      var t = B.ones.topics[p.id], v = t ? t.v : '';
      return '<div class="bd-p"><span><b>' + esc(p.name) + '</b><small>' + esc(E.titleOf(S, p)) + '</small></span><select data-chg="boardTopic" data-pid="' + p.id + '"><option value="">Open talk</option>' +
        D.TOPICS.map(function (f) { return '<option value="' + f.id + '"' + (v === f.id ? ' selected' : '') + '>' + esc(f.en) + '</option>'; }).join('') + '<option value="grow"' + (v === 'grow' ? ' selected' : '') + '>Develop yourself</option></select></div>';
    }).join('');
    var on = [['true', 'On'], ['false', 'Off']], ev = [[1, 'Every week'], [2, 'Every 2 weeks']];
    var body = '<p class="small muted">' + esc(sec.name) + ' (Secretary, Planning &amp; Organising level ' + L + ') books these every Monday around what is already there, and finds a new time when an event takes a slot.' + (L < 3 ? ' At this level some bookings slip.' : '') + '</p>' +
      '<div class="bd-row"><div class="bd-h"><b>1:1 with each direct report</b>' + seg('ones', 'on', on, B.ones.on) + (B.ones.on ? seg('ones', 'every', ev, B.ones.every) : '') + '</div>' + (B.ones.on ? '<div class="bd-ps">' + people + '</div>' : '') + '</div>' +
      '<div class="bd-row"><div class="bd-h"><b>Walk the floor in every team</b>' + seg('walks', 'on', on, B.walks.on) + (B.walks.on ? seg('walks', 'every', ev, B.walks.every) : '') + '</div></div>' +
      '<div class="bd-row"><div class="bd-h"><b>Your own work at its minimum</b>' + seg('own', 'on', on, B.own.on) + '</div></div>';
    return dlg('Schedule board', 'Your standing week, run by your Secretary', body, '<button class="btn primary" data-act="closeDlg">Done</button>', true);
  };
  U.ACT.boardSet = function (d) { var S = U.state, v = d.f === 'on' ? d.v === 'true' : +d.v, p = {}; p[d.f] = v; var r = E.setBoard(S, d.row, p); if (r.err) toast(r.err); else if (d.f === 'on' && v) toast('From next Monday.'); save(); render(); };
  U.CHG.boardTopic = function (v, d) { var S = U.state, f = D.TOPICS.filter(function (x) { return x.id === v; })[0]; E.setBoard(S, 'ones', { topic: { pid: d.pid, k: v === 'grow' ? 'grow' : 'dash', v: v, label: v === 'grow' ? 'Develop yourself' : f ? f.en : '' } }); save(); render(); };

  /* ---------- Items 7 and 8: the Results page plots what you were told, not what you could not see ---------- */
  U.kAt = function (S, key, wk) { var h = (S.kh || {})[key] || [], v = null; h.forEach(function (x) { if (x.w <= wk) v = x.v; }); return v == null ? '?' : Math.round(v); };
  U.knownChart = function (S) {
    var H = S.history || [], hm = (S.kh || {}).morale || [], hs = (S.kh || {}).stress || [], first = Math.min(hm.length ? hm[0].w : 1e9, hs.length ? hs[0].w : 1e9), last = H.length ? H[H.length - 1].w : S.week;
    if (first > last) return '<div class="empty">Morale and stress show here once your HR head reports them in the management meeting, or once you see them yourself.</div>';
    function carry(h) { var out = [], v = h.length ? h[0].v : 0, j = 0; for (var w = first; w <= last; w++) { while (j < h.length && h[j].w <= w) { v = h[j].v; j++; } out.push(v); } return out; }
    var al = H.filter(function (x) { return x.w >= first; }).map(function (x) { return x.align; });
    return '<p class="small muted">As reported to you, from week ' + first + '.</p>' + U.chart([{ n: 'Morale', c: '#4F7942', v: carry(hm) }, { n: 'Stress', c: '#B2432E', v: carry(hs) }, { n: 'Alignment', c: '#B4953F', v: al }], { min: 0, max: 100, from: first });
  };

  /* ---------- Item 9: what a head passed up to you says so ---------- */
  var feedLi79 = U.feedLi;
  U.feedLi = function (f) { var out = feedLi79(f), h = f.esc ? U.state.people[f.esc] : null; return h && !f.fixed ? out.replace('</li>', '<span class="pill mixed esc-tag">' + ico(IC.passup || IC.send, 11) + ' Passed up by ' + esc(first(h.name)) + '</span></li>') : out; };

  /*V7-UI*/
})();
