"""v0.6 note 10: big events show their chance in words and arrows, never as a percentage."""
from patchlib import rep, after, before, region, done

before('engine-v6.js', "  /*V6-RULES*/", r"""  /* ---------- Note 10: the chance of a big event, in words ---------- */
  var ODDS_WORDS = [[.3, 'Long shot', 'bad'], [.45, 'Uncertain', 'warn'], [.6, 'Even', 'warn'], [.78, 'Good chance', 'good'], [2, 'Strong', 'good']];
  E.oddsWord = function (p) { for (var i = 0; i < ODDS_WORDS.length; i++) if (p < ODDS_WORDS[i][0]) return { n: i + 1, word: ODDS_WORDS[i][1], cls: ODDS_WORDS[i][2] }; return { n: 5, word: 'Strong', cls: 'good' }; };
  /* what you can see: one word, or two when you do not know the people well enough to tell */
  E.oddsSeen = function (o) { var a = E.oddsWord(o.lo), b = E.oddsWord(o.hi); return { lo: a, hi: b, text: a.n === b.n ? a.word : a.word + ' to ' + b.word.toLowerCase() }; };
  /* how much one person or one circumstance moves it: -2 .. 2 */
  E.oddsArrow = function (d) { return d > .08 ? 2 : d > .02 ? 1 : d < -.08 ? -2 : d < -.02 ? -1 : 0; };

""", tag='n10 rules')

rep('engine-week.js', "      case 'prep': return { type: 'event', label: 'Prepare for event', sub: '+6% odds' };", "      case 'prep': return { type: 'event', label: 'Prepare for event', sub: 'Better odds' };", tag='prep sub')
rep('ui-cal.js', "<small>+6% odds</small>", "<small>Better odds</small>", tag='prep pick sub')

region('ui-core.js', "  function oddsHtml(o, label) {", "  U.oddsHtml = oddsHtml; U.typeLine = typeLine;", r"""  /* v0.6: no percentages on big events. A word for the chance, arrows for who moves it. */
  var ARROW = { '2': ['▲▲', 'good-t', 'helps a lot'], '1': ['▲', 'good-t', 'helps'], '0': ['·', 'muted', 'makes no difference'], '-1': ['▼', 'bad-t', 'hurts'], '-2': ['▼▼', 'bad-t', 'hurts a lot'] };
  function arrow(d) { var a = ARROW[String(E.oddsArrow(d))]; return '<span class="d arw ' + a[1] + '" aria-label="' + a[2] + '" data-tip="' + a[2].charAt(0).toUpperCase() + a[2].slice(1) + '">' + a[0] + '</span>'; }
  function pips(lo, hi) { var s = ''; for (var i = 1; i <= 5; i++) s += '<i class="' + (i <= lo.n ? 'on ' + lo.cls : i <= hi.n ? 'may' : '') + '"></i>'; return '<span class="odds-pips">' + s + '</span>'; }
  function oddsHtml(o, label) {
    var seen = E.oddsSeen(o);
    var parts = o.parts.map(function (p) { return '<div class="part"><span><b>' + esc(p.name) + '</b></span><small>' + esc(p.role) + (p.vacant ? ' · nobody in the seat' : ' · <b>' + esc(D.SKILL[o.skill].en) + '</b> level ' + p.lvl) + '</small>' + arrow(p.delta) + '</div>'; }).join('');
    var notes = o.notes.map(function (n) { return '<div class="part"><span class="muted">' + esc(n[0]) + '</span>' + arrow(n[1]) + '</div>'; }).join('');
    return '<div class="odds words"><div class="odds-num"><span>' + esc(label || 'Chance of success') + '</span><b class="' + seen.lo.cls + '-t">' + esc(seen.text) + '</b></div>' + pips(seen.lo, seen.hi) + '</div>' +
      '<div class="small muted" style="margin:6px 0 2px">Who moves it (against a merely capable person in the same seat)</div>' + parts + notes;
  }
""", tag='oddsHtml')
rep('ui-core.js', """</small><span class="d ' + (p.delta < -.02 ? 'bad-t' : p.delta > .02 ? 'good-t' : '') + '">' + sgn(p.delta) + '</span></div>'; }).join('');
    return '<div class="result o-'""", """</small>' + (U.oddsArrow ? U.oddsArrow(p.delta) : '') + '</div>'; }).join('');
    return '<div class="result o-'""", tag='result parts')
rep('ui-core.js', """(r.odds != null ? '<p class="small muted">True odds were ' + pc(r.odds) + ' (you saw ' + pc(r.lo) + ' to ' + pc(r.hi) + ').</p>' + parts : '') + '</div>';""",
    """(r.odds != null ? '<p class="small muted">In truth the chance was: ' + E.oddsWord(r.odds).word.toLowerCase() + '. You saw: ' + E.oddsSeen(r).text.toLowerCase() + '.</p>' + parts : '') + '</div>';""", tag='result odds')
rep('ui-core.js', "  U.oddsHtml = oddsHtml; U.typeLine = typeLine;", "  U.oddsHtml = oddsHtml; U.typeLine = typeLine; U.oddsArrow = arrow;", tag='export arrow')
done()
