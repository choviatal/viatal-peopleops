/* People Ops v0.13 (Build 9) - screens for what people now ask for and what the player can now do about it:
   news to tell the team, complaints, days off, the reason given with a decision, targets and promises in a 1:1,
   asking the team before a policy change, orders that take weeks. No theory name appears on any screen. */
(function () {
  'use strict';
  var D = window.PO_DATA, E = window.PO, U = window.PO_UI, UI = U.UI, h = U.h, IC = U.IC;
  var esc = h.esc, baht = h.baht, full = h.full, dlg = h.dlg, toast = h.toast, save = h.save, ico = h.ico, rich = h.rich;
  function render() { U.render(); }
  function first(n) { return String(n || '').split(' ')[0]; }
  function pill(due, by, verb) { return '<span class="pill ' + (due ? 'bad' : 'mixed') + '">' + (due ? verb + ' this week' : verb + ' by week ' + by) + '</span>'; }
  function whyBtn(S, id) {
    var on = E.reasonOn13(S, id);
    return '<button class="btn small why13' + (on ? ' on' : '') + '" data-act="reason13" data-id="' + id + '" aria-pressed="' + on + '" data-ic="chat" data-tip="Say why you decide the way you do. An answer that differs from the last one like it costs nothing when the reason is given.">' + (on ? 'Reason given' : 'Give the reason') + '</button>';
  }

  /* ---------- cards: one per request, answered on the card ---------- */
  function newsCard(S, x) {
    var n = E.newsOf13(S, x.news); if (!n) return ''; var due = x.due13 <= S.week;
    function b(v, label, tip, primary) { return '<button class="btn small' + (primary ? ' primary' : '') + '" data-act="deliver13" data-id="' + x.id + '" data-v="' + v + '" data-tip="' + esc(tip) + '">' + label + '</button>'; }
    return '<div class="bl-card dec ask13' + (due ? ' due' : '') + '" data-tip="How people hear it matters as much as what they hear. Say nothing and they hear it in the corridor."><h4>' + ico(IC.mega, 15) + ' ' + rich(E.backlogTitle(S, x)) + '</h4>' +
      (n.more ? '<p>' + n.more.map(esc).join(' ') + '</p>' : '') +
      '<div class="bl-act">' + pill(due, x.due13, 'Tell them') + b('explain', 'Explain why, take questions', 'A town hall: 2 blocks, in your first free slot.', true) + b('short', 'Short announcement', '1 block, in your first free slot. Details later.') + b('message', 'Message only', 'No meeting. It takes none of your time.') + '</div></div>';
  }
  function complaintCard(S, x) {
    var p = S.people[x.pid]; if (!p) return ''; var due = x.due13 <= S.week, tried = x.tried || {};
    var fixes = Object.keys(E.FIX13).map(function (k) {
      var F = E.FIX13[k], cost = F.cost ? ' · ' + baht(F.cost) : k === 'pay' ? ' · ' + baht(p.salary * .05) + '/mo' : '';
      return '<button class="btn small" data-act="answer13" data-id="' + x.id + '" data-v="' + k + '"' + (tried[k] || S.cash < F.cost ? ' disabled' : '') + '>' + esc(F.en) + cost + '</button>';
    }).join('');
    return '<div class="bl-card dec ask13' + (due ? ' due' : '') + '" data-tip="The answer works when it fits what the complaint is about. Anything else is kind, and changes nothing."><h4>' + ico(IC.complain13, 15) + ' ' + rich(E.backlogTitle(S, x)) + '</h4>' +
      (x.tries ? '<p>You answered. It is still on their mind.</p>' : '') +
      '<div class="bl-act">' + pill(due, x.due13, 'Answer') + '<button class="btn small" data-act="seePerson" data-id="' + p.id + '">See ' + esc(first(p.name)) + '</button></div><div class="bl-act fix13">' + fixes + '</div></div>';
  }
  function dayoffCard(S, x) {
    var p = S.people[x.pid]; if (!p) return ''; var due = x.due13 <= S.week;
    function b(v, label, primary) { return '<button class="btn small' + (primary ? ' primary' : '') + '" data-act="dayoff13" data-id="' + x.id + '" data-v="' + v + '">' + label + '</button>'; }
    return '<div class="bl-card dec ask13' + (due ? ' due' : '') + '" data-tip="A day off costs a fifth of their week. People remember how the last request like this was answered."><h4>' + ico(IC.leave || IC.clock, 15) + ' ' + rich(E.backlogTitle(S, x)) + '</h4>' +
      '<div class="bl-act">' + pill(due, x.due13, 'Answer') + '<button class="btn small" data-act="seePerson" data-id="' + p.id + '">See ' + esc(first(p.name)) + '</button>' + whyBtn(S, x.id) + b('no', 'Decline') + b('later', 'Not now: promise one within 3 weeks') + b('give', 'Give the day off', true) + '</div></div>';
  }
  var decisions0 = U.decisionsHtml;
  U.decisionsHtml = function (S) {
    var mine = (S.backlog || []).filter(function (x) { return E.ASK13[x.kind]; }).sort(function (a, b) { return a.due13 - b.due13; }).map(function (x) { return x.kind === 'news13' ? newsCard(S, x) : x.kind === 'complain13' ? complaintCard(S, x) : dayoffCard(S, x); }).join('');
    /* the older request cards get the same "give the reason" switch, beside their Decline button */
    var old = decisions0.apply(this, arguments).replace(/<button class="btn small" data-act="(decide|decideTrain)" data-id="(b\d+)" data-v="(0|no)">/g, function (m, act, id) { return whyBtn(S, id) + m; });
    return mine + old;
  };
  U.ACT.reason13 = function (d) { var S = U.state; E.reason13(S, d.id, !E.reasonOn13(S, d.id)); render(); };
  U.ACT.deliver13 = function (d) {
    var r = E.deliver13(U.state, d.id, d.v); if (r.err) { toast(r.err); return; }
    toast(d.v === 'message' ? 'Message sent. No meeting.' : r.at != null && r.at >= 0 ? 'Booked: ' + E.slotName13(r.at) + '.' : 'No free slot this week: booked for next week.'); save(); render();
  };
  U.ACT.answer13 = function (d) { var r = E.answer13(U.state, d.id, d.v); if (r.err) { toast(r.err); return; } toast(r.match ? 'That was what it was about.' : 'They thank you. It is still on their mind.'); save(); render(); };
  U.ACT.dayoff13 = function (d) { var r = E.dayoffAns13(U.state, d.id, d.v); if (r.err) { toast(r.err); return; } save(); render(); };
  U.ACT.giveDayOff13 = function (d) { var r = E.giveDayOff13(U.state, d.pid); if (r.err) { toast(r.err); return; } toast('Day off next week.'); save(); render(); };
  U.ACT.promiseNo13 = function (d) { var r = E.promiseNo13(U.state, d.pid, d.v); if (r.err) { toast(r.err); return; } toast('You told them no, and why. The promise is kept.'); save(); render(); };
  U.ACT.promiseDone13 = function (d) { var r = E.promiseDone13(U.state, d.pid, d.v); if (r.err) { toast(r.err); return; } toast('Course booked. The promise is kept.'); save(); render(); };

  /* ---------- the 1:1 window (v0.13.1) ----------
     How often; Talk about (nothing special, develop yourself, agree a target, a figure from the dashboard); A recent event; Their team; About the person.
     One talking point per 1:1. A promise is a tick box on the row it is about: a problem, their ask, or one of their figures. */
  U.one13 = function (S, P, p, tp, often) {
    var cur = P.topic, off = E.promiseOffers13(S, p), due = (cur && cur.pr && cur.pr.due) || P.due13 || 3, mkk = D.MARKET_KEYS || [], nm = esc(first(p.name));
    function on(k, v) { return !!cur && cur.k === k && String(cur.v) === String(v); }
    function tick(k, v, label, o) {
      if (!o) return ''; var t = on(k, v) && !!cur.pr && cur.pr.what === o.what;
      return '<button class="tick13' + (t ? ' on' : '') + '" role="checkbox" aria-checked="' + t + '" data-act="pickPromise13" data-k="' + k + '" data-v="' + v + '" data-label="' + esc(label) + '" data-what="' + o.what + '"' + (o.ref != null ? ' data-ref="' + o.ref + '"' : '') + ' data-tip="They will count on it. You name the week."><i aria-hidden="true"></i><span>' + esc(o.say) + '</span></button>';
    }
    function dueSeg() { return '<div class="due13"><span class="small muted">Keep it</span><div class="seg small" role="group" aria-label="Promise due">' + [1, 2, 3, 4].map(function (w) { return '<button data-act="due13" data-v="' + w + '" aria-pressed="' + (due === w) + '">' + (w === 1 ? 'in 1 week' : 'in ' + w + ' weeks') + '</button>'; }).join('') + '</div></div>'; }
    function row(k, v, label, small, icon, tone, o) {
      var sel = on(k, v);
      return '<div class="row13' + (o ? ' can' : '') + '"><button class="row' + (sel ? ' sel' : '') + '" data-act="pickTopic" data-k="' + k + '" data-v="' + v + '" data-label="' + esc(label) + '"><span class="f-ic f-' + (tone || 'info') + '">' + ico(IC[icon] || IC.info, 15) + '</span><span class="row-m"><b>' + esc(label) + '</b>' + (small ? '<small>' + esc(small) + '</small>' : '') + '</span></button>' + tick(k, v, label, o) + (sel && cur.pr ? dueSeg() : '') + '</div>';
    }
    var TG = { steady: 'the job as it is today', stretch: 'a little more than today', extreme: 'a lot more than today: it lands only if their skills and their week have room for it' }, tsel = cur && cur.k === 'target13' ? cur.v : null;
    var figs = tp.dash, own = figs.filter(function (x) { return mkk.indexOf(x.v) < 0; }), mkt = figs.filter(function (x) { return mkk.indexOf(x.v) >= 0; }), dsel = cur && cur.k === 'dash' ? cur.v : '';
    function opt(x) { return '<option value="' + x.v + '"' + (dsel === x.v ? ' selected' : '') + '>' + esc(x.label) + '</option>'; }
    function chip(x) { return '<button class="chip' + (dsel === x.v ? ' on' : '') + '" data-act="pickTopic" data-k="dash" data-v="' + x.v + '" data-label="' + esc(x.label) + '">' + esc(x.label) + '</button>'; }
    var talk = '<h4>Talk about</h4><div class="rows">' +
      '<button class="row' + (!cur ? ' sel' : '') + '" data-act="pickTopic" data-k=""><span class="f-ic">' + ico(IC.one, 15) + '</span><span class="row-m"><b>Nothing special</b><small>Trust, and you learn who they are</small></span></button>' +
      '<button class="row' + (on('grow', 'grow') ? ' sel' : '') + '" data-act="pickTopic" data-k="grow" data-v="grow" data-label="Develop yourself"><span class="f-ic">' + ico(IC.review, 15) + '</span><span class="row-m"><b>Develop yourself</b><small>Ask them to take their own growth in hand. They may, or may not.</small></span></button>' +
      '<div class="row line13' + (tsel ? ' sel' : '') + '"><span class="f-ic">' + ico(IC.target13, 15) + '</span><span class="row-m"><b>Agree a target</b><small>' + (tsel ? esc(E.TARGET13[tsel]) + ': ' + TG[tsel] + '.' : 'Now ' + esc((E.TARGET13[p.target] || 'Steady').toLowerCase()) + '. Flip the switch to agree a new one.') + '</small></span>' +
        '<div class="seg small sw13" role="group" aria-label="Target">' + Object.keys(E.TARGET13).map(function (k) { return '<button data-act="pickTopic" data-k="target13" data-v="' + k + '" data-label="' + E.TARGET13[k] + ' target" aria-pressed="' + (tsel === k) + '">' + E.TARGET13[k] + '</button>'; }).join('') + '</div></div>' +
      '<div class="row line13 dash13' + (dsel ? ' sel' : '') + '"><span class="f-ic">' + ico(IC.results || IC.info, 15) + '</span><span class="row-m"><b>A figure from the dashboard</b><small>What they know about it, in their own words</small></span>' +
        '<select class="dash13-sel" data-chg="pickDash13" aria-label="A figure from the dashboard"><option value="">Pick a figure</option><optgroup label="The company">' + own.map(opt).join('') + '</optgroup><optgroup label="The market, outside your control">' + mkt.map(opt).join('') + '</optgroup></select>' +
        '<div class="dash13-list"><div class="chips topic-chips">' + own.map(chip).join('') + '</div><div class="chips topic-chips mkt13"><span class="small muted">The market:</span>' + mkt.map(chip).join('') + '</div></div></div>' +
      (dsel && off.dash[dsel] ? '<div class="row13 can under13">' + tick('dash', dsel, cur.label, off.dash[dsel]) + (cur.pr ? dueSeg() : '') + '</div>' : '') +
      '</div>';
    var evs = tp.events.length ? '<h4>A recent event</h4><div class="rows">' + tp.events.map(function (x) { return row(x.k, x.v, x.label, '', 'flag'); }).join('') + '</div>' : '';
    var team = tp.team.length ? '<h4>Their team</h4><div class="rows">' + tp.team.map(function (x) { return row(x.k, x.v, x.label, '', x.tone === 'bad' ? 'warn' : 'people', x.tone, off.log[x.v]); }).join('') + '</div>' : '';
    var about = tp.own.map(function (x) { return row(x.k, x.v, x.label, '', x.tone === 'bad' ? 'warn' : 'check', x.tone, off.log[x.v]); })
      .concat(off.asks.map(function (a) { return row('ask13', a.id, a.label, 'Their ask', 'complain13', 'bad', a); }))
      .concat(off.stats.map(function (t) { return row('stat13', t.v, t.label, '', t.v === 'load' ? 'clock' : t.v === 'pay' ? 'money' : 'review', 'bad', t); }));
    var abt = about.length ? '<h4>About ' + nm + '</h4><div class="rows">' + about.join('') + '</div>' : '';
    var acts = P.edit && P.i != null ? '<div class="blkacts13"><span class="small muted">This 1:1</span><button class="btn small" data-act="edit13" data-v="move" data-i="' + P.i + '" data-ic="move">Move</button><button class="btn small" data-act="edit13" data-v="copy" data-i="' + P.i + '" data-ic="copy">Copy</button><button class="btn small danger" data-act="edit13" data-v="remove" data-i="' + P.i + '" data-ic="trash">Remove</button></div>' : '';
    return often + talk + evs + team + abt + acts;
  };
  U.ACT.pickPromise13 = function (d) {
    var P = UI.pick; if (!P) return;
    var same = P.topic && P.topic.k === d.k && String(P.topic.v) === String(d.v) && P.topic.pr && P.topic.pr.what === d.what;
    P.topic = { k: d.k, v: d.k === 'log' ? +d.v : d.v, label: d.label };
    if (!same) P.topic.pr = { what: d.what, ref: d.ref == null || d.ref === '' ? null : (isNaN(+d.ref) ? d.ref : +d.ref), due: P.due13 || 3 };
    render();
  };
  U.ACT.due13 = function (d) { var P = UI.pick; if (!P) return; P.due13 = +d.v; if (P.topic && P.topic.pr) P.topic.pr.due = +d.v; render(); };
  U.CHG.pickDash13 = function (v) { var P = UI.pick; if (!P) return; var f = D.TOPICS.filter(function (x) { return x.id === v; })[0]; P.topic = f ? { k: 'dash', v: f.id, label: f.en } : null; render(); };
  U.ACT.edit13 = function (d) { UI.pick = null; UI.dlg = null; (d.v === 'move' ? U.ACT.moveFrom : d.v === 'copy' ? U.ACT.blockCopy : U.ACT.blockRemove)({ i: d.i }); };
  /* a double click or double tap on a 1:1 opens this window straight away, not the small block window */
  var slot13 = U.ACT.slot;
  U.ACT.slot = function (d, el, e) {
    var r = slot13.apply(this, arguments), S = U.state, q = UI.dlg;
    if (q && q.type === 'block' && S.cal[q.i] && S.cal[q.i].t === 'one' && !(E.fixedAt && E.fixedAt(S, q.i))) { UI.dlg = null; U.ACT.blockEdit({ i: String(q.i) }); }
    return r;
  };

  /* ---------- the profile: target, promises, what you have noticed, a day off ---------- */
  U.profile13 = function (S, p) {
    if (E.isMe(S, p) || p.target == null) return '';
    var open = E.openPromises13(S, p.id), done = (p.promises || []).filter(function (x) { return x.state !== 'open'; }), kept = done.filter(function (x) { return x.state === 'kept'; }).length;
    function act(pr) {
      if (pr.what === 'dayoff') return ' · <button class="link-btn" data-act="giveDayOff13" data-pid="' + p.id + '">give the day off</button>';
      if (pr.what === 'train') return ' · <button class="link-btn" data-act="promiseDone13" data-pid="' + p.id + '" data-v="train">book the course · ' + baht(15000) + '</button>';
      if (pr.what === 'raise' || pr.what === 'promo') return ' · <button class="link-btn" data-act="promiseNo13" data-pid="' + p.id + '" data-v="' + pr.what + '">say no, and why</button>';
      return '';
    }
    var prom = open.length ? open.map(function (pr) { return '<span class="prom13' + (pr.dueWeek <= S.week ? ' due' : '') + '">' + esc(E.PROMISE13[pr.what]) + ' by week ' + pr.dueWeek + act(pr) + '</span>'; }).join('<br>') : 'none open';
    var off = p.off13 === S.week + 1 ? 'next week' : p.off13 === S.week ? 'this week' : '';
    return '<dl class="kv kv13"><dt>Target</dt><dd>' + esc(E.TARGET13[p.target] || 'Steady') + (p.targetW13 ? ' · agreed week ' + p.targetW13 : '') + '</dd>' +
      '<dt>Your promises</dt><dd>' + prom + (done.length ? '<br><span class="muted small">kept ' + kept + ' · broken ' + (done.length - kept) + '</span>' : '') + '</dd>' +
      '<dt>What you have noticed</dt><dd>' + (p.motiveSeen ? esc(first(p.name)) + ' ' + esc(E.hintText13(S, p)) + '.' : '<span class="muted">Nothing yet. A 1:1, a coffee or a walk round the floor can show it.</span>') + '</dd>' +
      '<dt>Day off</dt><dd>' + (off ? off : (E.working(p) && p.status === 'active' ? '<button class="link-btn" data-act="giveDayOff13" data-pid="' + p.id + '">give a day off next week</button>' : 'none')) + '</dd></dl>';
  };

  /* ---------- Company Hub: ask the team first, or change now ---------- */
  var ASK = {
    policy: function (d) { return ['togglePolicy', d.id, UI.hubLoc]; }, polSet: function (d) { return ['setPolicy', d.id, +d.v, UI.hubLoc]; }, polLevel: function (d) { return ['policyLevel', d.id, +d.v, UI.hubLoc]; },
    polFollow: function (d) { return ['followHq', UI.hubLoc, d.id]; }, copyPol: function () { return ['copyPolicies', 'hq', 'br1']; }, benefit: function (d) { return ['setBenefit', d.id, +d.v]; }
  }, act0 = {};
  Object.keys(ASK).forEach(function (name) {
    act0[name] = U.ACT[name]; if (!act0[name]) return;
    U.ACT[name] = function (d) {
      if (name === 'benefit' && +d.v === E.ben(U.state, d.id)) return;
      var P = D.POLICY[d.id], B = D.BENEFIT && D.BENEFIT[d.id];
      UI.dlg = { type: 'ask13', name: name, d: { id: d.id, v: d.v }, label: name === 'copyPol' ? 'the branch policies' : P ? P.en : B ? B.en : 'this' }; render();
    };
  });
  U.dialogs.ask13 = function (S, d) {
    return dlg('Change ' + d.label + '?', 'Before a change to how people work', '<p>Ask the team first: one block, booked in your first free slot. The change is made once you have asked.</p><p>Change now: it takes effect at once, and the team hears about it afterwards.</p>',
      '<button class="btn" data-act="closeDlg">Cancel</button><button class="btn" data-act="ask13Do" data-v="now">Change now</button><button class="btn primary" data-act="ask13Do" data-v="ask" data-ic="ask13">Ask the team first</button>');
  };
  U.ACT.ask13Do = function (d) {
    var q = UI.dlg, S = U.state; if (!q || q.type !== 'ask13') return; UI.dlg = null;
    if (d.v === 'now') { act0[q.name](q.d); return; }
    var r = E.consult13.apply(null, [S].concat(ASK[q.name](q.d))); if (r.err) toast(r.err); else toast(r.at >= 0 ? 'Booked: ' + E.slotName13(r.at) + '. The change is made then.' : 'No free slot this week: you ask next week.');
    save(); render();
  };

  /* ---------- orders: paid now, ready later ---------- */
  U.ACT.buy = function (d) { var r = E.buyUpgrade(U.state, d.id, UI.hubLoc); if (r.err) toast(r.err); else if (r.ready) toast('Ordered. Ready in week ' + r.ready + '.'); save(); render(); };
  U.ACT.office = function () { var r = E.upgradeOffice(U.state, UI.hubLoc); if (r.err) toast(r.err); else if (r.ready) toast('Signed. The move is in week ' + r.ready + '.'); else UI.fitted = false; save(); render(); };
  U.ACT.branchDo = function () {
    var r = E.openBranch(U.state, UI.dlg.city); if (r.err) { toast(r.err); return; } UI.dlg = null;
    if (r.ready) toast('Set-up started. The branch opens in week ' + r.ready + '.'); else { UI.hubLoc = 'br1'; UI.fitted = false; toast('Branch opened. Six seats to fill.'); }
    save(); render();
  };
})();
