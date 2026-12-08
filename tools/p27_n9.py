"""v0.6 note 9: a journal of the player's decisions. Every decision is recorded with the game time it came up and was
made, the real clock time, and how many real seconds it took from the moment it showed on screen. No score.
Shown on the Results page, by kind, with a CSV download."""
from patchlib import rep, after, before, done

before('engine-v6.js', "  /*V6-RULES*/", r"""  /* ---------- Note 9: a journal of your decisions (game time, real time, no score) ---------- */
  var jd = 0; /* depth: only the outermost call is a decision; what it sets off inside is not */
  E.JKINDS = ['People', 'Hiring', 'Teams & clients', 'Events', 'Pay', 'Company', 'Focus', 'Your week'];
  function jOpen(S) {
    var k = [];
    (S.backlog || []).forEach(function (x) { k.push(['b:' + x.id, x.created]); });
    (S.inbox || []).forEach(function (x) { if (!x.done) k.push(['i:' + x.id, null]); });
    (S.cands || []).forEach(function (c) { k.push(['c:' + c.id, c.since]); });
    if (S.payrun && !S.payrun.approved) k.push(['pay:' + S.payrun.month, null]);
    return k;
  }
  /* when each open decision first came up: game time from the engine, real time once a screen showed it */
  E.jStamp = function (S, now) {
    var seen = S.jSeen || {}, next = {};
    jOpen(S).forEach(function (x) {
      var s = seen[x[0]];
      if (!s) { var old = x[1] != null && x[1] < S.week; s = { w: old ? x[1] : S.week, d: old ? 0 : Math.min(S.day, 4), t: null }; }
      if (now && !s.t) s.t = now;
      next[x[0]] = s;
    });
    S.jSeen = next;
  };
  E.jot = function (S, kind, text, key, came) {
    var J = S.journal || (S.journal = []), now = E.clock ? E.clock() : null, s = came || (key && S.jSeen ? S.jSeen[key] : null);
    J.push({ n: (S.nJ = (S.nJ || 0) + 1), w: S.week, d: Math.min(S.day, 4), k: kind, x: String(text), cw: s ? s.w : null, cd: s ? s.d : null, at: now, tk: now && s && s.t ? Math.max(0, Math.round((now - s.t) / 1000)) : null });
    if (J.length > 2000) J.splice(0, J.length - 2000);
  };
  E.jWait = function (j) { return j.cw == null ? null : Math.max(0, (j.w * 5 + j.d) - (j.cw * 5 + j.cd)); };
  function jwrap(name, kind, opt) {
    var f0 = E[name]; opt = opt || {}; if (!f0) return;
    E[name] = function (S) {
      if (jd || !S || !S.feed) return f0.apply(this, arguments);
      var a = arguments, n0 = S.nLog || 0, key = opt.key ? opt.key.apply(null, a) : null;
      var came = key && S.jSeen && S.jSeen[key] ? S.jSeen[key] : opt.came ? opt.came.apply(null, a) : null, pre = opt.pre ? opt.pre.apply(null, a) : null, r;
      jd++; try { r = f0.apply(this, a); } finally { jd--; }
      if (r === false || r === undefined && opt.needR || (r && r.err) || (opt.skip && opt.skip(r, a, pre))) return r;
      var lines = S.feed.filter(function (e) { return e.n > n0 && e.t !== 'money'; }).map(function (e) { return e.x; });
      var text = (opt.text ? opt.text(S, r, a, pre, lines) : null) || lines[0] || opt.dflt;
      if (text) E.jot(S, kind, text, key, came);
      return r;
    };
  }
  function pName(S, id) { return S.people[id] ? S.people[id].name : 'someone'; }
  function candOf(S, cid) { return (S.cands || []).filter(function (c) { return c.id === cid; })[0]; }
  function itemOf(S, id) { return (S.inbox || []).filter(function (x) { return x.id === id; })[0]; }
  var MODE9 = { attend: 'went yourself', delegate: 'sent someone', bundle: 'took someone with you', skip: 'nobody went' };
  /* people */
  jwrap('decide', 'People', { key: function (S, id) { return 'b:' + id; }, pre: function (S, id) { return S.backlog.filter(function (x) { return x.id === id; })[0]; },
    skip: function (r, a, pre) { return !pre; }, text: function (S, r, a, pre, lines) { return (a[2] === 2 ? 'Second option on: ' : a[2] ? 'Yes to: ' : 'No to: ') + E.backlogTitle(S, pre) + (lines[0] ? '. ' + lines[0] : ''); } });
  jwrap('decideCase', 'People', { key: function (S, id) { return 'b:' + id; }, pre: function (S, id) { return S.backlog.filter(function (x) { return x.id === id; })[0]; },
    skip: function (r, a, pre) { return !pre; }, text: function (S, r, a, pre, lines) { var c = E.CASES[pre.ev], ch = c && c.ch.filter(function (y) { return y.id === a[2]; })[0]; return E.caseTitle(S, pre) + ': ' + (ch ? ch.label : a[2]) + (lines[0] ? '. ' + lines[0] : ''); } });
  jwrap('decideTrain', 'People', { key: function (S, id) { return 'b:' + id; }, pre: function (S, id) { return S.backlog.filter(function (x) { return x.id === id; })[0]; },
    skip: function (r, a, pre) { return !pre; }, text: function (S, r, a, pre, lines) { return E.trainTitle(S, pre) + ': ' + ({ approve: 'approved', coach: 'coaching instead', decline: 'declined' }[a[2]] || a[2]) + '.'; } });
  jwrap('raise', 'People', { skip: function (r, a) { return a[3]; }, dflt: 'Gave a raise' });
  jwrap('fire', 'People', { dflt: 'Let someone go' });
  jwrap('order', 'People', { text: function (S, r, a, pre, lines) { return lines[0] || 'Order to ' + pName(S, a[2]) + ': ' + a[1]; } });
  jwrap('cancelOrder', 'People', { dflt: 'Called off an order' });
  jwrap('fixAssign', 'Teams & clients', { came: function (S, n) { var e = E.entry(S, n); return e ? { w: e.w, d: e.d, t: null } : null; }, text: function (S, r, a, pre, lines) { var e = E.entry(S, a[1]); return 'Handed to ' + pName(S, a[2]) + ': ' + (e ? e.x : 'a problem'); } });
  /* hiring */
  jwrap('hire', 'Hiring', { key: function (S, cid) { return 'c:' + cid; } });
  jwrap('rejectCand', 'Hiring', { key: function (S, cid) { return 'c:' + cid; }, pre: function (S, cid) { return candOf(S, cid); }, text: function (S, r, a, pre, lines) { return lines[0] || (pre ? 'Turned down ' + pre.person.name : 'Turned down a candidate'); } });
  jwrap('addPosition', 'Hiring', { dflt: 'Opened a new seat' });
  jwrap('closePosition', 'Hiring', { dflt: 'Closed a seat' });
  jwrap('requestMore', 'Hiring', { dflt: 'Asked for more candidates' });
  function bookText(S, b) {
    if (b.t === 'interview') { var c = candOf(S, b.cid), q = c ? S.pos[c.forPos] : null, wk = c ? S.week - c.since : 0;
      return 'Booked an interview with ' + (c ? c.person.name : 'a candidate') + (q ? ' for ' + q.title : '') + ', ' + (wk <= 0 ? 'the week they applied' : wk + (wk === 1 ? ' week' : ' weeks') + ' after they applied') + '.'; }
    if (b.t === 'paycheck') return 'Booked the line-by-line payroll check.';
    return null;
  }
  function bookKind(b) { return b && b.t === 'paycheck' ? 'Pay' : 'Hiring'; }
  ['setBlock', 'addBlock'].forEach(function (nm) {
    var f0 = E[nm];
    E[nm] = function (S, x, y) {
      var b = nm === 'setBlock' ? y : x;
      if (jd || !S || !S.feed || !b || (b.t !== 'interview' && b.t !== 'paycheck')) { jd++; try { return f0.apply(this, arguments); } finally { jd--; } }
      var key = b.t === 'interview' ? 'c:' + b.cid : S.payrun ? 'pay:' + S.payrun.month : null, came = key && S.jSeen ? S.jSeen[key] : null, r;
      jd++; try { r = f0.apply(this, arguments); } finally { jd--; }
      if (nm === 'setBlock' ? !r : r < 0) return r;
      var t = bookText(S, b); if (t) E.jot(S, bookKind(b), t, key, came);
      return r;
    };
  });
  /* teams and clients */
  jwrap('setDir', 'Teams & clients', {});
  jwrap('assignTasks', 'Teams & clients', { dflt: 'Moved tasks between people' });
  jwrap('assign', 'Teams & clients', { dflt: 'Moved someone to a new seat' });
  jwrap('unassignTask', 'Teams & clients', { dflt: 'Took a task off someone' });
  jwrap('setManager', 'Teams & clients', { dflt: 'Changed who reports to whom' });
  jwrap('setCover', 'Teams & clients', { dflt: 'Asked someone to cover a task' });
  /* events */
  jwrap('respondEvent', 'Events', { key: function (S, id) { return 'i:' + id; }, pre: function (S, id) { var it = itemOf(S, id); return it && !it.done ? it : null; }, skip: function (r, a, pre) { return !pre; },
    text: function (S, r, a, pre) { var ev = D.EVENT[pre.ev]; return (ev ? ev.title : 'Event') + ': ' + (a[2] === 'delegate' && a[3] ? 'sent ' + pName(S, a[3]) : a[2] === 'bundle' && a[3] ? 'went with ' + pName(S, a[3]) : MODE9[a[2]] || a[2]) + '.'; } });
  jwrap('postponeEvent', 'Events', { key: function (S, id) { return 'i:' + id; } });
  /* pay */
  jwrap('payApprove', 'Pay', { key: function (S) { return S.payrun ? 'pay:' + S.payrun.month : null; }, pre: function (S) { return S.payrun ? S.payrun.month : null; }, text: function (S, r, a, pre, lines) { return 'Approved payroll for month ' + pre + (S.payrun && S.payrun.checked ? ', after your check' : ', without a check') + '.'; } });
  jwrap('setBenefit', 'Pay', { dflt: 'Changed a benefit' });
  /* company */
  ['togglePolicy', 'setPolicy', 'followHq', 'copyPolicies'].forEach(function (nm) { jwrap(nm, 'Company', { dflt: 'Changed a policy' }); });
  jwrap('buyUpgrade', 'Company', { dflt: 'Bought an upgrade' });
  jwrap('upgradeOffice', 'Company', { dflt: 'Upgraded an office' });
  jwrap('openBranch', 'Company', { dflt: 'Opened a branch' });
  /* focus */
  jwrap('toggleFocus', 'Focus', { needR: false, text: function (S, r, a) { var nm = D.FOCUS_NAME[a[1]] || a[1]; return (S.focus.indexOf(a[1]) >= 0 ? 'Focus on ' : 'Dropped focus on ') + nm + '.'; } });
  jwrap('setObjective', 'Focus', {});
  jwrap('applyPreset', 'Your week', { dflt: 'Booked a preset' });
  /* the week as you planned it: where your blocks went, and your focus */
  E.weekLine = function (S) {
    var by = {}, own = {}, free = 0, n = 0;
    S.cal.forEach(function (b, i) {
      if (i >= 20) return;
      if (!b) { free++; return; }
      if (b.t === 'cont') b = S.cal[b.of]; if (!b) return;
      var t = E.describeBlock(S, b).type, nmT = D.BLOCK_TYPES[t] ? D.BLOCK_TYPES[t].en : 'Other'; by[nmT] = (by[nmT] || 0) + 1; n++;
      if (b.t === 'own' && b.task) { var ct = D.CEO_TASKS.filter(function (y) { return y.id === b.task; })[0]; if (ct) own[ct.name] = (own[ct.name] || 0) + 1; }
    });
    var parts = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).map(function (k) { return k + ' ' + by[k] + (k === 'Own work' && Object.keys(own).length ? ' (' + Object.keys(own).map(function (o) { return o + ' ' + own[o]; }).join(', ') + ')' : ''); });
    return (parts.length ? parts.join(', ') : 'Nothing booked') + ', ' + free + ' free' + (S.focus && S.focus.length ? '. Focus: ' + S.focus.map(function (f) { return D.FOCUS_NAME[f] || f; }).join(', ') : '') + '.';
  };
  var endWeek9 = E.endWeek;
  E.endWeek = function (S) { if (S.feed) E.jot(S, 'Your week', E.weekLine(S)); jd++; try { return endWeek9(S); } finally { jd--; } };
  var runDay9 = E.runDay;
  E.runDay = function (S) { var r; jd++; try { r = runDay9(S); } finally { jd--; } E.jStamp(S, null); return r; };
  var newGame9 = E.newGame;
  E.newGame = function (seed) { var S; jd++; try { S = newGame9(seed); } finally { jd--; } S.journal = []; S.nJ = 0; S.jSeen = {}; E.jStamp(S, null); return S; };

""")

before('ui-v6.js', "  /*V6-UI*/", r"""  /* ---------- Note 9: your decisions, on the Results page, with a CSV download ---------- */
  E.clock = function () { return Date.now(); };
  var ar9 = U.afterRender;
  U.afterRender = function () { if (ar9) ar9(); var S = U.state; if (S && S.feed && !S.over) E.jStamp(S, Date.now()); };
  function jWaitTxt(g) { return g == null ? '' : g === 0 ? 'same day' : g < 5 ? g + (g === 1 ? ' day' : ' days') : Math.floor(g / 5) + ' wk' + (g % 5 ? ' ' + g % 5 + (g % 5 === 1 ? ' day' : ' days') : ''); }
  function jTookTxt(s) { return s == null ? '' : s < 60 ? s + ' s' : s < 3600 ? Math.round(s / 60) + ' min' : Math.floor(s / 3600) + ' h ' + Math.round(s % 3600 / 60) + ' min'; }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function jClock(at, full2) { if (!at) return ''; var t = new Date(at); return (full2 ? t.getFullYear() + '-' + two(t.getMonth() + 1) + '-' + two(t.getDate()) + ' ' : '') + two(t.getHours()) + ':' + two(t.getMinutes()) + (full2 ? ':' + two(t.getSeconds()) : ''); }
  function median(a) { if (!a.length) return null; a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor(a.length / 2)]; }
  U.journalCsv = function (S) {
    var q = function (v) { v = v == null ? '' : String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var rows = [['entry', 'game_week', 'game_day', 'kind', 'decision', 'came_up_week', 'came_up_day', 'game_days_waited', 'decided_at', 'seconds_to_decide']];
    (S.journal || []).forEach(function (j) { rows.push([j.n, j.w, D.DAYS[j.d], j.k, j.x, j.cw, j.cw == null ? '' : D.DAYS[j.cd], E.jWait(j), jClock(j.at, true), j.tk]); });
    return '﻿' + rows.map(function (r) { return r.map(q).join(','); }).join('\r\n') + '\r\n';
  };
  function journalCard(S) {
    var J = S.journal || [], k = UI.jk && E.JKINDS.indexOf(UI.jk) >= 0 ? UI.jk : null, list = J.filter(function (j) { return !k || j.k === k; }).slice().reverse(), lim = UI.jn || 40;
    var chips = '<button class="chip' + (!k ? ' on' : '') + '" data-act="jrKind" data-v="">All ' + J.length + '</button>' + E.JKINDS.map(function (kk) {
      var js = J.filter(function (j) { return j.k === kk; }); if (!js.length) return '';
      var mt = median(js.filter(function (j) { return j.tk != null; }).map(function (j) { return j.tk; })), mg = median(js.map(E.jWait).filter(function (g) { return g != null; }));
      return '<button class="chip' + (k === kk ? ' on' : '') + '" data-act="jrKind" data-v="' + esc(kk) + '" data-tip="' + esc((mt != null ? 'Typical time to decide: ' + jTookTxt(mt) + '. ' : '') + (mg != null ? 'Typical wait in the game: ' + jWaitTxt(mg) + '.' : '')) + '">' + esc(kk) + ' ' + js.length + '</button>';
    }).join('');
    var rows = list.slice(0, lim).map(function (j) {
      var meta = [j.cw != null && kOf(j) ? 'waited ' + jWaitTxt(E.jWait(j)) : '', j.tk != null ? 'took ' + jTookTxt(j.tk) : '', jClock(j.at)].filter(Boolean).join(' · ');
      return '<div class="jr-row"><span class="jr-w">Wk ' + j.w + ' ' + D.DAYS[j.d] + '</span><span class="jr-k">' + esc(j.k) + '</span><span class="jr-x">' + esc(j.x) + '</span><span class="jr-t">' + meta + '</span></div>';
    }).join('');
    function kOf(j) { return j.k !== 'Your week' && j.k !== 'Focus'; }
    return '<div class="card jr-card" id="the-journal" style="margin-top:var(--gapx)"><h3>' + ico(IC.list, 15) + ' Your decisions <span>' + J.length + ' so far</span></h3>' +
      '<p class="small muted">Every decision you made: when it came up, when you decided (game time and your clock), and how long it was on your screen first. No score.</p>' +
      '<div class="jr-bar"><div class="chips">' + chips + '</div><div class="jr-dl"><button class="btn small" data-act="jrCsv"' + (J.length ? '' : ' disabled') + '>Download CSV</button><button class="btn small" data-act="jrView"' + (J.length ? '' : ' disabled') + ' data-tip="If the download does not start, copy it from here">As text</button></div></div>' +
      (rows ? '<div class="jr-list">' + rows + '</div>' : '<div class="empty">No decisions yet.</div>') +
      (list.length > lim ? '<button class="btn small" data-act="jrMore">Show ' + Math.min(80, list.length - lim) + ' more of ' + (list.length - lim) + '</button>' : '') + '</div>';
  }
  U.journalCard = journalCard;
  var res9 = U.views.results;
  U.views.results = function (S) { var out = res9(S), at = out.indexOf('<div class="card log-card"'); var jc = journalCard(S); return at >= 0 ? out.slice(0, at) + jc + out.slice(at) : out.replace(/<\/div>$/, jc + '</div>'); };
  U.ACT.jrKind = function (d) { UI.jk = d.v || null; UI.jn = 40; render(); };
  U.ACT.jrMore = function () { UI.jn = (UI.jn || 40) + 80; render(); };
  U.ACT.jrCsv = function () {
    var S = U.state, name = 'people-ops-decisions-week-' + S.week + '.csv';
    try {
      var url = URL.createObjectURL(new Blob([U.journalCsv(S)], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000); toast('Downloaded ' + name);
    } catch (e) { UI.dlg = { type: 'jrText' }; render(); }
  };
  U.ACT.jrView = function () { UI.dlg = { type: 'jrText' }; render(); };
  U.ACT.jrSelect = function () { var t = document.querySelector('.dlg textarea.jr-csv'); if (t) { t.focus(); t.select(); } };
  U.dialogs.jrText = function (S) { return dlg('Your decisions as CSV', 'Select all and copy it into a spreadsheet', '<textarea class="jr-csv" readonly>' + esc(U.journalCsv(S).replace(/^﻿/, '')) + '</textarea>', '<button class="btn" data-act="jrSelect">Select all</button><button class="btn primary" data-act="closeDlg">Done</button>'); };
  /* the event you planned ahead (go, bring, send, pass) is a decision too */
  var evMode9 = U.ACT.evMode;
  U.ACT.evMode = function (d) {
    var S = U.state, it = (S.inbox || []).filter(function (x) { return x.id === d.item; })[0], was = it ? (it.mode === 'attend' && it.bundle ? 'bundle' : it.mode) : null;
    evMode9(d);
    if (it && d.mode !== was && D.EVENT[it.ev]) E.jot(S, 'Events', 'Planned for ' + D.EVENT[it.ev].title + ': ' + ({ attend: 'go yourself', bundle: 'bring someone', delegate: 'send someone', skip: 'nobody goes' }[d.mode] || d.mode) + '.', 'i:' + it.id);
  };

""")
done()
