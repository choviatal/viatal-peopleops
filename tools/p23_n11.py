"""v0.6 note 11: about 30 big events a year, two or more in one week about one week in four; four kinds can be postponed, at a cost."""
from patchlib import rep, after, before, region, done

rep('engine-week.js', "  E.addXpTo = addXp; E.pushBacklog = pushBacklog; E.stopRun = stop;", "  E.addXpTo = addXp; E.pushBacklog = pushBacklog; E.stopRun = stop; E.chooseEvent = chooseEvent; E.newItem = newItem; E.placeEvent = placeEvent;", tag='export event helpers')

before('engine-v6.js', "  /*V6-RULES*/", r"""  /* ---------- Note 11: more big events, sometimes two in a week; four kinds can be postponed ---------- */
  /* shorter rests between events of one kind (weeks) */
  var V6_COOL = { big_deal: 5, rfp: 7, panel: 10, client_visit: 11, bank_review: 14, gov_labour: 14, gov_tax: 16 };
  Object.keys(V6_COOL).forEach(function (k) { if (D.EVENT[k]) D.EVENT[k].cool = V6_COOL[k]; });
  E.EXTRA_EVENT = .42;
  /* what putting it off costs */
  E.POSTPONE = {
    client_visit: 'The client agrees to a later date, not happily: client satisfaction drops a little.',
    panel: 'The organisers may not hold the seat for you.',
    bank_review: 'The bank notes it: their confidence slips a little.',
    big_deal: 'The deal may cool, and it may get smaller.'
  };
  function evAt(S, ev, day, slot) { for (var k = 0; k < ev.blocks; k++) { var c = S.cal[day * 4 + slot + k]; if (slot + k > 3 || (c && (c.t === 'event' || c.t === 'mand'))) return false; } return true; }
  /* a time that clashes with no other event: Tuesday to Friday, morning or afternoon */
  function freeEventTime(S, ev, prefer) {
    var opts = []; for (var d = 1; d <= 4; d++) [0, 2].forEach(function (s) { if (d * 4 + s >= E.minIndex(S) && evAt(S, ev, d, s)) opts.push([d, s]); });
    if (!opts.length) return null;
    if (prefer) { var hit = opts.filter(function (o) { return o[0] === prefer[0] && o[1] === prefer[1]; })[0]; if (hit) return hit; }
    return opts[Math.floor(rnd(S) * opts.length)];
  }
  E.addEventThisWeek = function (S, ev, why, extra) {
    var at = freeEventTime(S, ev); if (!at) return null;
    var item = E.newItem(S, ev, at[0], at[1]); if (extra) for (var k in extra) item[k] = extra[k];
    S.inbox.push(item); E.placeEvent(S, item); E.stopRun(S, 'event');
    log(S, 'event', (why || 'On your calendar: ') + ev.title + ' (' + D.DAYS[item.day] + ' ' + D.SLOTS[item.slot] + ', ' + ev.blocks + ' block' + (ev.blocks > 1 ? 's' : '') + ').');
    return item;
  };
  /* before repeats book themselves: events put off from an earlier week, then a second roll */
  var planMore11 = E.planMore;
  E.planMore = function (S) {
    S.later = (S.later || []).filter(function (l) {
      if (l.week > S.week) return true;
      var ev = D.EVENT[l.ev]; if (!ev) return false;
      var it = E.addEventThisWeek(S, ev, 'Back on your calendar, as agreed: ', { post: true, def: l.def || null });
      if (!it) { log(S, 'bad', ev.title + ': no free time this week for the date you put off. It goes ahead without you.', { ic: 'flag' }); E.applyFx(S, ev.optional ? {} : ev.lose); }
      return false;
    });
    if (S.week >= 2 && rnd(S) < E.EXTRA_EVENT) {
      var have = {}; S.inbox.forEach(function (x) { have[x.ev] = 1; });
      var ev2 = E.chooseEvent(S, false);
      if (ev2 && !have[ev2.id] && E.addEventThisWeek(S, ev2)) S.cool[ev2.id] = S.week + ev2.cool;
    }
    planMore11(S);
  };
  E.canPostpone = function (S, it) {
    if (!it || it.done || it.post || !E.POSTPONE[it.ev]) return false;
    return E.minIndex(S) <= it.day * 4 + it.slot - (S.phase === 'run' ? 1 : 0);
  };
  E.postponeEvent = function (S, id) {
    var it = S.inbox.filter(function (x) { return x.id === id; })[0];
    if (!E.canPostpone(S, it)) return { err: it && it.post ? 'It was put off once already' : 'This one cannot be put off' };
    var ev = D.EVENT[it.ev];
    for (var i = 0; i < 20; i++) { var c = S.cal[i]; if (c && (c.t === 'event' || c.t === 'prep') && c.item === id) S.cal[i] = null; }
    (S.bumped || []).filter(function (b) { return b.item === id; }).forEach(function (b) { if (!S.cal[b.i] && b.i >= E.minIndex(S)) E.rawSet(S, b.i, b.b); });
    S.bumped = (S.bumped || []).filter(function (b) { return b.item !== id; });
    S.inbox.splice(S.inbox.indexOf(it), 1);
    var wk = S.week + 1 + (rnd(S) < .5 ? 1 : 0), later = { ev: it.ev, week: wk }, msg = '';
    if (it.ev === 'client_visit') { S.meters.sat = clamp(S.meters.sat - 3, 0, 100); msg = 'The client agrees to week ' + wk + ', not happily.'; }
    else if (it.ev === 'bank_review') { S.meters.bank = clamp(S.meters.bank - 4, 0, 100); msg = 'The bank moves it to week ' + wk + ' and notes that you did.'; }
    else if (it.ev === 'panel') { if (rnd(S) < .5) { later = null; S.cool.panel = S.week + 26; msg = 'The organisers give your seat to someone else.'; } else msg = 'The organisers hold your seat until week ' + wk + '.'; }
    else if (it.ev === 'big_deal') {
      if (rnd(S) < .2) { later = null; deptMembers(S, 'sales').forEach(function (m) { if (working(m)) bump(m, 'morale', -2); }); msg = 'The client signs with someone else.'; }
      else { var d2 = copy(ev); ['win', 'part'].forEach(function (k) { if (d2[k] && d2[k].backlog) d2[k].backlog = Math.round(d2[k].backlog * .75); }); later.def = d2; msg = 'The client agrees to week ' + wk + ', and the deal shrinks by a quarter.'; }
    }
    if (later) S.later = (S.later || []).concat([later]);
    log(S, later ? 'info' : 'bad', 'You put off ' + ev.title + '. ' + msg, { ic: 'flag' });
    return { ok: true, msg: msg, week: later ? later.week : null };
  };

""", tag='n11 rules')

rep('engine-week.js', "    if (S.week >= 2 && rnd(S) < .5) {\n      var ev = chooseEvent(S, false);", "    if (S.week >= 2 && rnd(S) < .6) {\n      var ev = chooseEvent(S, false);", tag='first roll .6')

# the card: a Postpone button with what it costs, and a sign on one already put off
rep('ui-v5.js', """      return '<div class="ev-card"><h4>' + ico(IC.flag, 15) + ' ' + esc(ev.title) + '</h4><p class="small">' + h.rich(ev.desc) + '</p><p><b>' + D.DAYS[it.day] + ' ' + D.SLOTS[it.slot] + '</b> · ' + ev.blocks + ' block' + (ev.blocks > 1 ? 's' : '') + (ev.optional ? ' · optional' : '') + '</p>' +""",
    """      return '<div class="ev-card' + (it.post ? ' post' : '') + '"><h4>' + ico(IC.flag, 15) + ' ' + esc(ev.title) + '</h4><p class="small">' + h.rich(ev.desc) + '</p><p><b>' + D.DAYS[it.day] + ' ' + D.SLOTS[it.slot] + '</b> · ' + ev.blocks + ' block' + (ev.blocks > 1 ? 's' : '') + (ev.optional ? ' · optional' : '') + (it.post ? ' · <span class="warn-t">put off once</span>' : '') + (E.canPostpone(S, it) ? '<button class="btn tiny ev-post" data-act="evPostpone" data-item="' + it.id + '" data-tip="' + esc('Move it one or two weeks. ' + E.POSTPONE[it.ev]) + '">Postpone</button>' : '') + '</p>' +""", tag='ev card postpone')

before('ui-v6.js', "  /*V6-UI*/", r"""  /* ---------- Note 11: put an event off ---------- */
  U.ACT.evPostpone = function (d) { var r = E.postponeEvent(U.state, d.item); toast(r.err || ('Put off. ' + r.msg)); save(); render(); };

""", tag='n11 ui')
done()
# follow-up tuning applied by /tmp/f11.py: first roll back to .5; E.EXTRA_EVENT .62, only in a week that already has a scheduled event
# re-tuned by /tmp/f11b.py: first roll .42 (engine-week), E.EXTRA_EVENT .85
# final tuning: first roll .4 (engine-week), E.EXTRA_EVENT .95: 28.9 a year, 23% of weeks have two or more (40 sensible-bot years)
