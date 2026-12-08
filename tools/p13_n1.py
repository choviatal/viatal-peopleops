"""v0.6 note 1: a prepare block counts from the moment it is booked; two is the cap; it has to sit before the event."""
from patchlib import rep, after, before, region, done

before('engine-v6.js', "  /*V6-RULES*/", r"""  /* ---------- Note 1: a prepare block counts from the moment you book it ---------- */
  E.prepPlanned = function (S, it) { var n = 0; for (var i = E.minIndex(S); i < 20; i++) { var b = S.cal[i]; if (b && b.t === 'prep' && b.item === it.id) n++; } return n; };
  E.prepCount = function (S, it) { return (it.prep || 0) + E.prepPlanned(S, it); };
  /* the odds you plan with include the preparation already on the calendar */
  E.eventOddsPlan = function (S, it) { var c = {}; for (var k in it) c[k] = it[k]; c.prep = Math.min(2, E.prepCount(S, it)); return E.eventOdds(S, c); };
  E.prepWhyNot = function (S, b) {
    var it = S.inbox.filter(function (x) { return x.id === b.item; })[0];
    if (!it || it.done) return 'That event is over';
    if (E.prepCount(S, it) >= 2) return 'Two preparation blocks is the most that helps';
    return 'No free block before the event';
  };
  var canPlace0 = E.canPlace, addBlock0 = E.addBlock;
  E.canPlace = function (S, b, i) {
    if (b && b.t === 'prep') {
      var it = S.inbox.filter(function (x) { return x.id === b.item; })[0];
      if (!it || it.done) return { err: 'That event is over' };
      if (i >= it.day * 4 + it.slot) return { err: 'Preparation has to come before the event' };
      if (!S._mv && E.prepCount(S, it) >= 2) return { err: 'Two preparation blocks is the most that helps' };
    }
    return canPlace0(S, b, i);
  };
  E.addBlock = function (S, b) {
    if (b && b.t === 'prep') { for (var i = E.minIndex(S); i < 20; i++) { if (S.cal[i] || E.canPlace(S, b, i).err) continue; if (E.setBlock(S, i, b)) return i; } return -1; }
    return addBlock0(S, b);
  };

""", tag='n1 rules')

rep('ui-cal.js', "toast(at.length ? 'Booked: ' + E.describeBlock(S, b).label + ' (' + at.join(', ') + ')' : 'No free block left this week');",
    "toast(at.length ? 'Booked: ' + E.describeBlock(S, b).label + ' (' + at.join(', ') + ')' : b.t === 'prep' ? E.prepWhyNot(S, b) : 'No free block left this week');", tag='book toast')
rep('ui-cal.js', "var evs = S.inbox.filter(function (x) { return !x.done && x.mode !== 'skip' && (x.prep || 0) < 2; })", "var evs = S.inbox.filter(function (x) { return !x.done && x.mode !== 'skip' && E.prepCount(S, x) < 2; })", tag='pick prep filter')
rep('ui-v5.js', """data-item="' + it.id + '"' + ((it.prep || 0) >= 2 ? ' disabled' : '') + '>+ Prepare block</button><span class="small muted">' + (it.prep || 0) + ' of 2</span></div>'""",
    """data-item="' + it.id + '"' + (E.prepCount(S, it) >= 2 ? ' disabled' : '') + '>+ Prepare block</button><span class="small muted prep-n">' + Math.min(2, E.prepCount(S, it)) + ' of 2</span></div>'""", tag='prep counter v5')
rep('ui-cal.js', """data-item="' + it.id + '"' + ((it.prep || 0) >= 2 ? ' disabled' : '') + '>+ Prepare block</button><span class="small muted">' + (it.prep || 0) + ' of 2 used so far this week</span></div>'""",
    """data-item="' + it.id + '"' + (E.prepCount(S, it) >= 2 ? ' disabled' : '') + '>+ Prepare block</button><span class="small muted prep-n">' + Math.min(2, E.prepCount(S, it)) + ' of 2</span></div>'""", tag='prep counter cal')
rep('ui-v5.js', "var ev = D.EVENT[it.ev], o = it.mode === 'skip' ? null : E.eventOdds(S, it), cur = it.mode === 'attend' && it.bundle ? 'bundle' : it.mode,",
    "var ev = D.EVENT[it.ev], o = it.mode === 'skip' ? null : E.eventOddsPlan(S, it), cur = it.mode === 'attend' && it.bundle ? 'bundle' : it.mode,", tag='plan odds')
done()
