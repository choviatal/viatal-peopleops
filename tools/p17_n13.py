"""v0.6 note 13: a coffee chat takes up to 8; above four you learn less about each; "tell first" is greyed out when no block is free before the chat."""
from patchlib import rep, after, before, region, done

before('engine-v6.js', "  /*V6-RULES*/", r"""  /* ---------- Note 13: coffee chats up to 8; a heads-up needs a free block before the session ---------- */
  E.COFFEE_MAX = 8;
  /* above four people there is less of you for each of them: 1 at four, .6 at eight */
  E.coffeeShare = function (n) { return 1 - .1 * Math.max(0, n - 4); };
  E.coffeeReveal = function (n, withMgr) { return (withMgr ? .1 : .35) * (n > 4 ? (.35 - .0375 * (n - 4)) / .35 : 1); };
  E.freeBefore = function (S, i) { for (var j = E.minIndex(S); j < i; j++) if (!S.cal[j]) return true; return false; };

""", tag='n13 rules')

rep('engine-week.js', "        var cf = ceoFactor(S, 'int') / .9, learned = [], cdepts = {}, sore = [], ups = [];",
    "        var cf = ceoFactor(S, 'int') / .9, learned = [], cdepts = {}, sore = [], ups = [], share = E.coffeeShare ? E.coffeeShare(grp.length) : 1, revP = E.coffeeReveal ? E.coffeeReveal(grp.length, b.skip === 'with') : (b.skip === 'with' ? .1 : .35);", tag='coffee share')
rep('engine-week.js', "          g.trustCeo = clamp(g.trustCeo + 3 * cf, 0, 100); g.morale = clamp(g.morale + 1.5, 0, 100); g.k = clamp(g.k + .08, 0, 1); g.observed = true; E.sawLoad(S, g); signal(S, g.dept); cdepts[g.dept] = 1;\n          if (rnd(S) < (b.skip === 'with' ? .1 : .35)) {",
    "          g.trustCeo = clamp(g.trustCeo + 3 * cf * share, 0, 100); g.morale = clamp(g.morale + 1.5, 0, 100); g.k = clamp(g.k + .08 * share, 0, 1); g.observed = true; E.sawLoad(S, g); signal(S, g.dept); cdepts[g.dept] = 1;\n          if (rnd(S) < revP) {", tag='coffee effects')

rep('ui-cal.js', "{ k: 'coffee', label: 'Coffee chat', sub: '2 to 4 people', ic: 'coffee' }", "{ k: 'coffee', label: 'Coffee chat', sub: '2 to 8 people', ic: 'coffee' }", tag='coffee sub')
rep('ui-cal.js', "else if (P.pids.length < 4) P.pids.push(d.id); else toast('Four people at most'); render(); return; }", "else if (P.pids.length < E.COFFEE_MAX) P.pids.push(d.id); else toast('Eight people at most'); render(); return; }", tag='coffee max')
rep('ui-cal.js', """'</div><p class="small muted" style="margin-top:8px">2 to 4 people, any team (' + P.pids.length + ' picked). Teammates left out may mind.</p><div>';""",
    """'</div><p class="small muted coffee-n" style="margin-top:8px">2 to 8 people, any team (<b>' + P.pids.length + '</b> picked). ' + (P.pids.length > 4 ? '<span class="warn-t">Above four you learn less about each person.</span> ' : 'Above four you learn less about each person. ') + 'Teammates left out may mind.</p><div>';""", tag='coffee note')

region('ui-cal.js', "  function skipChoice(S, P, pids) {", "  function sendMgr(S, P) {", r"""  function skipChoice(S, P, pids) {
    var ms = E.skipMgrs(S, pids); if (!ms.length) return '';
    var names = ms.map(function (id) { return S.people[id].name.split(' ')[0]; }).join(' and ');
    var canSend = pids.every(function (id) { return isSkip(S, id); });
    /* v0.6: the heads-up takes one block before the session. With the time already set, it has to exist. */
    var noTell = P.i == null ? '' : P.i <= E.minIndex(S) ? 'Too early in the week: there is no block before this one.' : !E.freeBefore(S, P.i) ? 'No free block before this time.' : '';
    if (noTell && P.skip === 'tell') P.skip = 'alone';
    var cur = P.skip || 'alone';
    var opts = [['alone', 'user', 'Go alone', '1 block. ' + names + ' may notice.'], ['tell', 'chat', 'Tell ' + names + ' first', P.i == null ? '2 blocks: one before the session. Pick a time with a free block before it.' : '2 blocks: one before the session. No surprise, and you learn everything.'],
      ['with', 'people', 'Bring ' + names, '1 block. No upset, but you learn far less.'], ['send', 'send', 'Send ' + names, 'No block. You get only what comes back.']];
    return '<h4>Below your direct reports</h4><div class="skip-grid">' + opts.map(function (o) {
      var why = o[0] === 'send' && !canSend ? 'Only when everyone picked sits below a manager.' : o[0] === 'tell' && noTell ? noTell : '';
      return '<button class="skipc' + (cur === o[0] ? ' on' : '') + '" data-act="pickSet" data-f="skip" data-v="' + o[0] + '"' + (why ? ' disabled' : '') + '>' + ico(IC[o[1]], 18) + '<b>' + esc(o[2]) + '</b><small>' + esc(why || o[3]) + '</small></button>';
    }).join('') + '</div>';
  }
""", tag='skipChoice')

before('ui-v6.js', "  /*V6-UI*/", r"""  /* ---------- Note 13: a session that comes with a heads-up cannot go where no block is free before it ---------- */
  var slot13 = U.ACT.slot;
  U.ACT.slot = function (d) {
    var S = U.state, P = UI.place, i = +d.i;
    if (P && P.from == null && P.then && P.then.heads && P.then.heads.length && i >= E.minIndex(S) && !S.cal[i] && !E.freeBefore(S, i)) { toast('The heads-up needs a free block before the session. Pick a later time.'); return; }
    slot13(d);
  };

""", tag='n13 ui')
done()
