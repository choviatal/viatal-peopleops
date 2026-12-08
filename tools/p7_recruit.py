# v0.5 stage 5: Recruitment. Signs instead of words, pay against market as a bar, the skills the seat needs highlighted.
from patchlib import rep, after, before, region, done

rep('ui-more.js', "U.ACT.reject = function (d) { var r = E.rejectCand(U.state, d.cid); if (r.err) toast(r.err); save(); render(); };",
    "U.ACT.reject = function (d) { var r = E.rejectCand(U.state, d.cid); if (r.err) toast(r.err); else if (r.over) toast('More than three turn-downs this week: HR is feeling it.'); save(); render(); };", tag='reject toast')
region('ui-more.js', "  function candCard(S, g, c, fullUp) {", "  /* ---------- payroll review ---------- */", """  function ib(act, attrs, icon, label, tip, cls) { return '<button class="ib ' + (cls || '') + '" data-act="' + act + '" ' + attrs + ' data-tip="' + esc(tip || label) + '" aria-label="' + esc(tip || label) + '">' + ico(IC[icon], 17) + '<small>' + label + '</small></button>'; }
  function candCard(S, g, c, fullUp) {
    var p = c.person, q = S.pos[g.seats[0]], mk = D.POS[g.tpl].salary * S.idx.pay * (g.loc !== 'hq' && S.branch && S.branch.pay ? S.branch.pay : 1), at = -1, ratio = c.ask / mk;
    S.cal.forEach(function (b, i) { if (b && b.t === 'interview' && b.cid === c.id && i >= E.minIndex(S)) at = i; });
    var need = {}; q.tasks.forEach(function (t) { need[t.skill] = Math.max(need[t.skill] || 0, t.req); });
    var ids = Object.keys(need).sort(function (a, b) { return need[b] - need[a]; }).concat(Object.keys(c.claimed).filter(function (k) { return !need[k]; }));
    var skills = ids.map(function (k) { var has = c.claimed[k] || 0, nd = need[k] || 0, low = nd && has < nd; return '<div class="sk-row' + (nd ? ' req' : ' extra') + (low ? ' low' : '') + '" data-tip="' + esc(D.SKILL[k].en) + ': level ' + has + (nd ? ', the seat needs ' + nd + (low ? '. Too low.' : '') : '. Not needed for this seat.') + '"><span>' + skillName(k) + '</span>' + h.dots(has, nd) + '</div>'; }).join('');
    var pos = Math.max(0, Math.min(1, (ratio - .8) / .4)) * 100, tone = ratio > 1.05 ? 'bad' : ratio > 1 ? 'warn' : 'good';
    return '<div class="card cand' + (c.interviewed ? ' seen' : '') + '"><div class="cand-h">' + h.avatar(p) + '<div class="cand-n"><b>' + esc(p.name) + '</b>' +
      '<div class="ask tap-tip" data-tip="Asks ' + full(c.ask) + ' a month. The market pays ' + full(mk) + ' for this seat. The mark in the middle is the market."><span class="ask-v">' + baht(c.ask) + '</span><span class="ask-bar"><i class="mk"></i><i class="dot ' + tone + '" style="left:' + pos.toFixed(0) + '%"></i></span><span class="ask-d ' + tone + '">' + sgn(ratio - 1) + '</span></div></div>' +
      '<button class="icon-btn" data-act="reject" data-cid="' + c.id + '" data-tip="Turn down. Past three a week, HR pays for it." aria-label="Reject ' + esc(p.name) + '">' + ico(IC.ban, 16) + '</button></div>' +
      '<h3>Skills <span>' + (c.verified ? 'verified' : 'as claimed') + '</span></h3><div class="sk-list">' + skills + '</div>' +
      '<div class="chips" style="margin-top:8px">' + (c.interviewed ? traitPills(p) : '<span class="pill unk">Not interviewed</span>') + '</div>' +
      '<div class="acts">' + (at >= 0 ? '<span class="pill good" data-ic="mic">' + h.slotName(at) + '</span>' : '<button class="btn small' + (c.interviewed ? '' : ' primary') + '" data-act="book" data-t="interview" data-cid="' + c.id + '" data-ic="mic">' + (c.interviewed ? 'Again' : 'Interview') + '</button>') +
      '<button class="btn small' + (c.interviewed ? ' primary' : '') + '" data-act="hire" data-cid="' + c.id + '"' + (c.interviewed && !fullUp ? '' : ' disabled') + ' data-ic="userplus" data-tip="' + (c.interviewed ? 'Hire. Hiring cost ' + baht(E.hireFee(S, c)) : 'Interview them first') + '">Hire' + (c.interviewed ? ' · ' + baht(E.hireFee(S, c)) : '') + '</button></div></div>';
  }
  U.views.recruit = function (S) {
    var ops = E.openings(S), nOpen = S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder; }).length;
    var head = '<div class="rec-top"><h1>Recruitment' + (nOpen ? ' <span class="bubble" data-tip="' + pl(nOpen, 'open seat') + '">' + nOpen + '</span>' : '') + '</h1><span class="top-gap"></span>' + ib('addPosAsk', '', 'plus', 'Add', 'Add a position') + '</div>';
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
      ib('assignAsk', 'data-pos="' + seat + '"', 'move', 'Move in', 'Move someone into this seat') + ib('moveAsk', 'data-pos="' + seat + '"', 'lines', 'Manager', 'Change who this seat reports to') + ib('goOrg', 'data-id="' + seat + '"', 'org', 'Chart', 'See this seat on the chart') + ib('closePos', 'data-pos="' + seat + '"', 'trash', 'Close', 'Close this position') +
      '<span class="top-gap"></span><span class="pill" data-ic="mic">' + esc(D.TIERS[io.tier].en) + ' · ' + pc(io.acc) + '</span><span class="info-btn tap-tip" tabindex="0" role="note" aria-label="' + esc(calc) + '" data-tip="' + esc(calc) + '">' + ico(IC.info, 14) + '</span></div>';
    var cards = g.cands.map(function (c) { return candCard(S, g, c, fullUp); }).join('') || '<div class="empty">No candidates. Request more.</div>';
    return '<div class="page" data-scroll="recruit">' + head + tabs + '<div class="card rec-head"><h3><b>' + esc(g.title) + ' <span class="th">' + esc(g.th || '') + '</span></b><span>' + esc(unit(g.dept).en) + '</span></h3>' + seats + bar + (fullUp ? '<div class="note bad">' + esc(E.locName(S, g.loc)) + ' is full. Move to a bigger office before you hire here.</div>' : '') + '</div>' +
      '<div class="cand-grid">' + cards + '</div></div>';
  };

""", tag='recruit')
done()
