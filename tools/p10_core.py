"""v0.5.1 core screens: scroll kept both ways, names in bold, the result card, the seat request card, the week report window."""
from patchlib import rep, after, before, region, done

# ---- N6: a redraw keeps where you were looking, down and across
rep('ui-core.js', "    document.querySelectorAll('[data-scroll]').forEach(function (el) { keep[el.getAttribute('data-scroll')] = el.scrollTop; });",
    "    document.querySelectorAll('[data-scroll]').forEach(function (el) { keep[el.getAttribute('data-scroll')] = [el.scrollTop, el.scrollLeft]; });", tag='keep scroll')
rep('ui-core.js', "    document.querySelectorAll('[data-scroll]').forEach(function (el) { var k = el.getAttribute('data-scroll'); if (keep[k]) el.scrollTop = keep[k]; });",
    "    document.querySelectorAll('[data-scroll]').forEach(function (el) { var k = keep[el.getAttribute('data-scroll')]; if (k) { if (k[0]) el.scrollTop = k[0]; if (k[1]) el.scrollLeft = k[1]; } });", tag='restore scroll')

# ---- N12: people, skills, practices, traits, teams, task names and amounts stand out in running text
after('ui-core.js', "  function sgn(x) { var v = Math.round(x * 100); return (v > 0 ? '+' : '') + v + '%'; }\n", r"""  /* v0.5.1: the names that matter in a sentence are bold: people, skills and practices, traits, teams, quoted task names, amounts */
  var richKey = null, richRx = null;
  function rich(text) {
    var S = U.state, s = esc(text); if (!S || !s) return s;
    var key = S.seq + ':' + S.week + ':' + S.cands.length;
    if (key !== richKey) {
      var terms = {};
      Object.keys(S.people).forEach(function (k) { var n = S.people[k].name; if (k !== 'ceo' && n) { terms[n] = 1; terms[n.split(' ')[0]] = 1; } });
      S.cands.forEach(function (c) { if (c.person && c.person.name) terms[c.person.name] = 1; });
      Object.keys(D.SKILL).forEach(function (k) { terms[D.SKILL[k].en] = 1; if (D.SKILL[k].practice) terms[D.SKILL[k].practice.en] = 1; });
      Object.keys(D.TRAIT).forEach(function (k) { terms[D.TRAIT[k].en] = 1; });
      E.unitOrder(S).forEach(function (d) { terms[E.unit(S, d).en] = 1; });
      var list = Object.keys(terms).filter(function (t) { return t.length > 2; }).sort(function (a, b) { return b.length - a.length; }).map(function (t) { return esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
      richRx = list.length ? new RegExp('(^|[^A-Za-z0-9;])(' + list.join('|') + ')(?![A-Za-z0-9])', 'g') : null; richKey = key;
    }
    if (richRx) s = s.replace(richRx, '$1<b>$2</b>');
    return s.replace(/&quot;([^&<]{2,70})&quot;/g, '&quot;<b>$1</b>&quot;').replace(/(^|[^>\w])(-?฿[\d,.]+[kM]?)/g, '$1<b>$2</b>');
  }
  U.rich = rich;
""", tag='rich')
rep('ui-core.js', "  U.h = { loadTagP: loadTagP, small: small, esc: esc,", "  U.h = { loadTagP: loadTagP, small: small, esc: esc, rich: rich,", tag='h.rich')

# ---- N13: the result card had the class of a grid row ("part"), which squeezed it into one column
rep('ui-core.js', """    var parts = r.parts.map(function (p) { return '<div class="part"><span>' + esc(p.name) + '</span><small>'""",
    """    var parts = r.parts.map(function (p) { return '<div class="part"><span><b>' + esc(p.name) + '</b></span><small>'""", tag='result names')
rep('ui-core.js', """    return '<div class="result ' + r.out + '"><h5>' + esc(r.title) + ': ' + esc(r.word) + '</h5>' + (r.fx ? '<p class="small">' + esc(r.fx) + '</p>' : '') +""",
    """    return '<div class="result o-' + r.out + '"><h5>' + esc(r.title) + ': ' + esc(r.word) + '</h5>' + (r.fx ? '<p class="small">' + rich(r.fx) + '</p>' : '') +""", tag='result class')
rep('style.css', ".result.win { border-color: #BCD8C9; background: #F3F8F4; } .result.lose, .result.skip { border-color: #E5B5AA; background: var(--gap-soft); } .result.part { border-color: #E4D3A0; background: var(--signal-soft); }",
    ".result.o-win { border-color: #BCD8C9; background: #F3F8F4; } .result.o-lose, .result.o-skip { border-color: #E5B5AA; background: var(--gap-soft); } .result.o-part { border-color: #E4D3A0; background: var(--signal-soft); }", tag='result css')

rep('ui-core.js', """'</span><span class="f-x">' + esc(f.x) + '</span>' + fx + '</li>';""", """'</span><span class="f-x">' + rich(f.x) + '</span>' + fx + '</li>';""", tag='feed rich')

# ---- N15: the card for a manager who asks for another seat
rep('ui-core.js', """    return S.backlog.filter(function (x) { return x.kind === 'support'; }).map(function (x) {
      var m = S.people[x.pid], n = S.people[x.pid2]; if (!m || !n) return '';""",
    """    return S.backlog.filter(function (x) { return x.kind === 'support'; }).map(function (x) {
      if (x.what === 'headcount') return headcountCard(S, x);
      var m = S.people[x.pid], n = S.people[x.pid2]; if (!m || !n) return '';""", tag='decisions branch')
rep('ui-core.js', """' ' + esc(E.backlogTitle(S, x)) + '</h4><p>' + cost + (x.verified || x.verify ? '' :""", """' ' + rich(E.backlogTitle(S, x)) + '</h4><p>' + cost + (x.verified || x.verify ? '' :""", tag='decision title')
before('ui-core.js', "  function decisionsHtml(S) {", r"""  /* v0.5.1: what you can see of the team's week decides how safe an answer is; "Verify first" brings the real numbers */
  function headcountCard(S, x) {
    var m = S.people[x.pid], T = D.POS[x.tpl], mq = S.pos[x.seat]; if (!m || !T || !mq) return '';
    var due = x.due <= S.week, team = E.reportsOf(S, mq.id).map(function (id) { return E.holder(S, id); }).filter(function (p) { return p && E.working(p); });
    var seen = team.filter(function (p) { var lv = E.loadView(S, p); return lv && lv.age <= 4; }), hot = seen.filter(function (p) { return E.loadView(S, p).L > 1.15; }).length, heavy = seen.filter(function (p) { return E.loadView(S, p).L > 1.02; }).length;
    var know = x.verified || x.verify ? '' : ' · ' + (seen.length ? 'you last saw ' + heavy + ' of ' + seen.length + ' with a heavy week' + (hot ? ', ' + hot + ' overloaded' : '') + (seen.length < team.length ? ', ' + (team.length - seen.length) + ' not seen' : '') : 'you have not seen this team\'s workload');
    var rec = x.verified ? '<span class="pill ' + (x.real ? 'bad' : 'good') + '" data-ic="gauge">Team at ' + pc(x.load) + ' · ' + x.heavy + ' of ' + x.n + ' heavy, ' + x.hot + ' overloaded</span>' : x.verify ? '<span class="pill mixed" data-ic="clock">Numbers due week ' + (x.verify + 1) + '</span>' : '';
    return '<div class="bl-card dec' + (due ? ' due' : '') + '" data-tip="A seat added when the team is stretched takes work off them. Added when they are not, other teams ask why it was not them."><h4>' + ico(IC.userplus, 15) + ' ' + rich(E.backlogTitle(S, x)) + '</h4><p>About ' + full(T.salary * S.idx.pay) + ' a month once hired' + know + '</p>' +
      '<div class="bl-act"><span class="pill ' + (due ? 'bad' : 'mixed') + '">' + (due ? 'Answer this week' : 'Answer by week ' + x.due) + '</span>' + rec + '<button class="btn small" data-act="seePerson" data-id="' + m.id + '">See ' + esc(m.name.split(' ')[0]) + '</button>' +
      (x.verify || x.verified ? '' : '<button class="btn small primary" data-act="decide" data-id="' + x.id + '" data-v="2" data-ic="search" data-tip="The manager comes back in two weeks with the team\'s real workload. No trust lost.">Verify first</button>') +
      '<button class="btn small" data-act="decide" data-id="' + x.id + '" data-v="0">Decline</button><button class="btn small' + (x.verified ? ' primary' : '') + '" data-act="decide" data-id="' + x.id + '" data-v="1">Approve</button></div></div>';
  }
""", tag='headcount card')
rep('ui-core.js', "if (r.err) toast(r.err); else toast(d.v === '2' ? 'Asked for the record. Back in two weeks.' :", "if (r.err) toast(r.err); else toast(r.msg ? r.msg : d.v === '2' ? 'Asked for the record. Back in two weeks.' :", tag='decide toast')

# ---- N11: the week ends in a window of its own
rep('ui-core.js', "      UI.running = false; UI.run = { week: S.report.week, done: true }; render(); return;", "      UI.running = false; UI.run = null; UI.bell = false; UI.dlg = { type: 'week', week: S.report.week }; render(); return;", tag='week window')

done()
