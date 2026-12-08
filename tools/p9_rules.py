"""v0.5.1 rules: learning from our own people takes 8 blocks, the market as focus and topic,
a manager can ask for another seat on the team, and a seat added that way relieves the team."""
from patchlib import rep, after, before, region, done

# ---- N14: learning from our own people: 8 blocks
rep('data.js', "blocks: 6, cost: 0, note: 'Free, and the slowest.", "blocks: 8, cost: 0, note: 'Free, and the slowest.", tag='peer blocks')

# ---- N4 / N5: more tiles can be a focus; the market is a focus and a topic
region('data.js', "  D.FOCUS = [", "  D.FOCUS_NAME = {}; D.FOCUS_OK = {};", """  D.FOCUS = [
    { id: 'cash', en: 'Cash' }, { id: 'revenue', en: 'Profit' }, { id: 'costs', en: 'Costs' },
    { id: 'morale', en: 'Morale' }, { id: 'vacancies', en: 'People and vacancies' }, { id: 'cohesion', en: 'Cohesion' }, { id: 'alignment', en: 'Alignment' },
    { id: 'productivity', en: 'Tasks landed' }, { id: 'sales', en: 'New deals' }, { id: 'delivery', en: 'Delivery capacity' }, { id: 'clients', en: 'Client satisfaction' }, { id: 'compliance', en: 'Compliance risk' },
    { id: 'demand', en: 'Demand' }, { id: 'prices', en: 'Client prices' }, { id: 'marketpay', en: 'Market pay' }, { id: 'uncertainty', en: 'Uncertainty' },
    { id: 'objective', en: 'Objective' }
  ];
  /* the outside world: you cannot change these, but you can ask about them */
  D.MARKET_KEYS = ['demand', 'prices', 'marketpay', 'uncertainty'];
  /* a 1:1 can also be about figures that have no tile of their own */
  D.TOPICS = D.FOCUS.concat([{ id: 'workload', en: 'Workload' }]);
""", tag='focus list')

rep('engine-insight.js', "compliance: 'tasks', morale: 'people', cohesion: 'people', alignment: 'people' };",
    "compliance: 'tasks', morale: 'people', cohesion: 'people', alignment: 'people', demand: 'revenue', prices: 'revenue', marketpay: 'people', uncertainty: 'people' };", tag='REL')

before('engine-insight.js', "      case 'compliance': w = worstTask(S, qs, function (t) { return t.target === 'compliance'; });", """      case 'demand':
        var dmN = E.demandNow(S), fN = 1 + .09 * Math.sin(2 * Math.PI * (S.week + S.phase0) / 36), f4 = 1 + .09 * Math.sin(2 * Math.PI * (S.week + 4 + S.phase0) / 36), shk = S.shocks.slice().sort(function (a, b) { return b.weeks - a.weeks; })[0];
        var sellers = ps.some(function (p) { var pq = posOf(S, p); return !!pq && pq.tasks.some(function (t) { return t.kind === 'sell'; }); });
        return 'Demand is at ' + pct(dmN) + ' of normal' + (shk ? (shk.amt < 0 ? ', held down by a slowdown with about ' : ', lifted for about ') + shk.weeks + ' more week' + (shk.weeks === 1 ? '' : 's') + (shk.amt < 0 ? ' to run' : '') : '') + '. ' +
          (sellers ? 'The people who sell expect it to ' + (f4 > fN + .012 ? 'pick up' : f4 < fN - .012 ? 'soften' : 'hold where it is') + ' over the next month.' : 'Nobody here sells, so nobody can say where it is heading. Ask Sales.');
      case 'prices':
        return 'Clients pay ' + pct(S.idx.price) + ' of what they paid when the year began. Prices slip a little every month and you cannot hold them. ' +
          (S.meters.sat < 60 ? 'Client satisfaction at ' + Math.round(S.meters.sat) + ' cuts the value of deals further, and that part is yours.' : 'Client satisfaction at ' + Math.round(S.meters.sat) + ' is protecting the value of your deals.');
      case 'marketpay':
        var beh = ps.slice().sort(function (a, b) { return E.payGap(S, a) - E.payGap(S, b); })[0], bg = E.payGap(S, beh);
        return 'Market pay is at ' + pct(S.idx.pay) + ' of where the year began, and it keeps rising. ' + (bg < -.03 ? beh.name + ' is furthest behind it here: ' + pct(-bg) + ' under.' : 'Nobody here is more than 3% behind it.');
      case 'uncertainty':
        var sinceTH = S.week - (S.lastTownhall || 0);
        return 'Uncertainty is at ' + Math.round(S.meters.uncertainty) + ' of 100. ' + (S.shocks.some(function (s2) { return s2.amt < 0; }) ? 'The slowdown is on people\\'s minds. ' : '') +
          (sinceTH > 8 ? (S.lastTownhall ? 'The last town hall was ' + sinceTH + ' weeks ago' : 'There has been no town hall yet') + ': past eight weeks it climbs faster.' : 'It rises on its own every week. Town halls and clear messages bring it down.');
""", tag='market insights')

# history keeps the two market figures that had no record
rep('engine-week.js', "leak: Math.round(acc.leak), demand: dem };", "leak: Math.round(acc.leak), demand: dem, price: S.idx.price, mpay: S.idx.pay };", tag='history')

# ---- N15: a seat a manager asked for
rep('engine-core.js', "    if (E.orderHrs) h += E.orderHrs(S, p);\n", "    if (E.orderHrs) h += E.orderHrs(S, p);\n    /* v0.5.1: a relief seat takes overflow off its team */\n    if (S.relief && S.relief[p.id]) h += S.relief[p.id];\n", tag='loadOf relief')

rep('engine-week.js', "      case 'support': return n(x.pid) + ' asks you to back '",
    "      case 'support': if (x.what === 'headcount') return n(x.pid) + ' asks for another ' + (D.POS[x.tpl] ? D.POS[x.tpl].title : 'seat') + ' on the team';\n        return n(x.pid) + ' asks you to back '", tag='backlog title')

rep('engine-v5.js', "    log(S, 'team', 'You ask ' + (m ? m.name : 'the manager') + ' to bring the record on ' + (n ? n.name : 'their nominee') + ' before you decide.', { ic: 'thumb' });",
    "    log(S, 'team', x.what === 'headcount' ? 'You ask ' + (m ? m.name : 'the manager') + ' to bring the numbers on the team\\'s workload before you decide.' : 'You ask ' + (m ? m.name : 'the manager') + ' to bring the record on ' + (n ? n.name : 'their nominee') + ' before you decide.', { ic: 'thumb' });", tag='verifyAsk')
rep('engine-v5.js', "      if (x.kind !== 'support' || !x.verify || x.verified || x.verify > S.week) return;\n",
    "      if (x.kind !== 'support' || !x.verify || x.verified || x.verify > S.week) return;\n      if (x.what === 'headcount') { E.headcountRecord(S, x); return; }\n", tag='verifyWeek')

before('engine-v5.js', "  if (typeof module !== 'undefined' && module.exports) module.exports = E;", r"""  /* ---------- v0.5.1: a manager asks for another seat on the team ---------- */
  var holder = E.holder;
  function pct(x) { return Math.round(x * 100) + '%'; }
  /* how full the weeks of a manager's direct team are. "real" = stretched, with no vacancy to fill first. */
  E.teamLoad = function (S, seatId) {
    var ids = E.reportsOf(S, seatId), team = ids.map(function (id) { return holder(S, id); }).filter(working), sum = 0, hot = 0, top = null;
    team.forEach(function (p) { var L = E.loadOf(S, p); sum += L; if (L > 1.15) hot++; if (!top || L > top.L) top = { p: p, L: L }; });
    var vac = ids.filter(function (id) { return !S.pos[id].holder; }).length, avg = team.length ? sum / team.length : 0;
    return { n: team.length, avg: avg, hot: hot, vac: vac, top: top, real: team.length >= 2 && !vac && (avg >= 1.06 || hot >= 2) };
  };
  /* once a week: a stretched team's manager asks; a manager who likes a bigger team may ask anyway */
  E.headcountWeek = function (S) {
    if (S.week < 4 || S.backlog.some(function (x) { return x.kind === 'support' && x.what === 'headcount'; })) return;
    var asked = false;
    people(S).forEach(function (m) {
      var q = posOf(S, m); if (asked || !q || !q.isMgr || !working(m) || m.status !== 'active') return;
      var tl = E.teamLoad(S, q.id); if (tl.n < 2) return;
      m.hotWk = tl.real ? (m.hotWk || 0) + 1 : 0;
      if (S.week - (m.hcWeek || -99) < 12 || S.backlog.some(function (x) { return x.kind === 'support' && x.pid === m.id; })) return;
      var shade = has(m, 'ego') || has(m, 'politician') || has(m, 'gogetter');
      var chance = tl.real ? (m.hotWk >= 2 ? .4 : 0) : (shade ? .03 : .006) + (tl.avg >= 1 && !tl.vac ? .01 : 0);
      if (rnd(S) >= chance) return;
      var tq = posOf(S, tl.top.p), tpl = tq ? tq.tpl : null;
      if (!D.POS[tpl] || D.POS[tpl].mgr) { var alt = E.reportsOf(S, q.id).map(function (id) { return S.pos[id]; }).filter(function (x) { return !x.isMgr; })[0]; if (!alt) return; tpl = alt.tpl; }
      var item = { kind: 'support', what: 'headcount', pid: m.id, tpl: tpl, seat: q.id, due: S.week + 2 };
      m.hcWeek = S.week; m.askWeek = S.week; asked = true; E.pushBacklog(S, item);
      log(S, 'people', E.backlogTitle(S, item) + ': ' + first(m.name) + ' says the team cannot keep up.', { ic: 'userplus', pid: m.id });
    });
  };
  /* the seat: no work exists until someone is hired into it; then it carries the core of the role and picks up overflow */
  E.addRelief = function (S, tpl, seatId, by) {
    var key = 'x' + (++S.seq), q = E.makePosition(S, key, tpl, seatId);
    if (seatId !== 'ceo') q.dept = S.pos[seatId].dept;
    q.reliefTasks = q.tasks.filter(function (t, i) { return i % 2 === 0; }); q.tasks = [];
    q.relief = 1; q.askedBy = by || null;
    E.genCandidates(S, key);
    return q;
  };
  /* hours a filled relief seat takes off teammates who are over a full week */
  E.reliefCalc = function (S) {
    S.relief = {};
    var out = {};
    S.order.forEach(function (id) {
      var q = S.pos[id]; if (!q || !q.relief) return;
      q.reliefNow = null;
      var hp = q.holder ? S.people[q.holder] : null; if (!hp) return;
      if (q.reliefTasks) { q.tasks = q.reliefTasks; delete q.reliefTasks; }
      if (!working(hp)) return;
      var spare = Math.max(0, 38 - E.loadOf(S, hp) * 40) * (hp.ramp > 0 ? .5 : 1), given = 0, names = [];
      E.reportsOf(S, q.mgr).filter(function (x) { return x !== id; }).map(function (x) { return holder(S, x); }).filter(working)
        .map(function (p) { return { p: p, over: E.loadOf(S, p) * 40 + (out[p.id] || 0) - 38 }; }).filter(function (x) { return x.over > .5; }).sort(function (a, b) { return b.over - a.over; })
        .forEach(function (x) { var g = Math.min(x.over, spare - given); if (g <= .5) return; out[x.p.id] = (out[x.p.id] || 0) - g; given += g; names.push(x.p.name); });
      if (given > 0) { out[hp.id] = (out[hp.id] || 0) + given; q.reliefNow = { hrs: Math.round(given), names: names }; }
    });
    S.relief = out;
  };
  /* the reasons another team has to mind a seat that was not needed: each one is about themselves */
  E.sorePoints = function (S, dept, tl) {
    var out = [];
    E.unitOrder(S).forEach(function (d) {
      if (d === dept) return;
      var mem = deptMembers(S, d).filter(working); if (!mem.length) return;
      var vac = null, sum = 0, gap = 0;
      S.order.forEach(function (id) { var q = S.pos[id]; if (id !== 'ceo' && q.dept === d && !q.holder && !q.relief && S.week - q.openSince >= 2 && (!vac || q.openSince < vac.openSince)) vac = q; });
      mem.forEach(function (p) { sum += E.loadOf(S, p); gap += E.payGap(S, p); }); sum /= mem.length; gap /= mem.length;
      if (vac) out.push({ dept: d, why: 'their own ' + vac.title + ' seat has been open for ' + (S.week - vac.openSince) + ' weeks' });
      else if (sum >= tl.avg + .04 && sum >= 1) out.push({ dept: d, why: 'they carry more than the team that got it, ' + pct(sum) + ' of a full week against ' + pct(tl.avg) });
      else if (gap < -.05) out.push({ dept: d, why: 'they are paid ' + pct(-gap) + ' under the market while money goes to a new seat' });
    });
    return out;
  };
  E.headcountRecord = function (S, x) {
    var m = S.people[x.pid], mq = S.pos[x.seat]; if (!working(m) || !mq || !D.POS[x.tpl]) return;
    var tl = E.teamLoad(S, mq.id), shade = has(m, 'politician') || has(m, 'ego');
    E.reportsOf(S, mq.id).forEach(function (id) { var p = holder(S, id); if (working(p)) E.sawLoad(S, p); });
    x.load = tl.avg; x.hot = tl.hot; x.n = tl.n;
    if (!tl.real && !shade) {
      S.backlog.splice(S.backlog.indexOf(x), 1); bump(m, 'trustCeo', 1);
      log(S, 'team', m.name + ' went through the team\'s week and withdraws the request for another ' + D.POS[x.tpl].title + ': the team is at ' + pct(tl.avg) + ' of a full week.', { ic: 'thumb', pid: m.id }); return;
    }
    x.verified = true; x.verify = 0; x.due = S.week + 3;
    log(S, 'team', m.name + ' is back with the numbers: the team is at ' + pct(tl.avg) + ' of a full week, ' + tl.hot + ' of ' + tl.n + ' overloaded.' + (tl.real ? '' : ' ' + first(m.name) + ' still wants the seat.'), { ic: 'thumb', pid: m.id });
  };
  var decide0 = E.decide;
  E.decide = function (S, id, yes) {
    var x = S.backlog.filter(function (y) { return y.id === id; })[0];
    if (!x || x.kind !== 'support' || x.what !== 'headcount') return decide0(S, id, yes);
    if (yes === 2) return E.verifyAsk(S, x);
    var m = S.people[x.pid], mq = S.pos[x.seat]; S.backlog.splice(S.backlog.indexOf(x), 1);
    if (!working(m) || !mq || !D.POS[x.tpl]) return { ok: true };
    var tl = E.teamLoad(S, mq.id), team = E.reportsOf(S, mq.id).map(function (i) { return holder(S, i); }).filter(working), un = E.unit(S, mq.dept).en, title = D.POS[x.tpl].title, meta = { ic: 'userplus', pid: m.id };
    if (!yes) {
      bump(m, 'trustCeo', -((has(m, 'ego') ? 6 : 3) + (tl.real ? 1 : -1)));
      if (tl.real) team.forEach(function (p) { bump(p, 'morale', -1.5); bump(p, 'stress', 2); });
      log(S, tl.real ? 'bad' : 'people', 'You turn down ' + m.name + '\'s request for another ' + title + '.' + (tl.real ? ' The team hears that no help is coming.' : ''), tl.real ? { ic: 'userplus', pid: m.id, nofix: 1 } : meta);
      return { ok: true, yes: false, right: !tl.real, msg: tl.real ? 'Declined. The team was counting on it.' : 'Declined.' };
    }
    var q = E.addRelief(S, x.tpl, mq.id, m.id); bump(m, 'trustCeo', 3);
    if (tl.real) {
      team.forEach(function (p) { bump(p, 'morale', 1.5); bump(p, 'stress', -2); });
      log(S, 'good', 'You approve another ' + title + ' for ' + m.name + '. The team hears that help is coming. The seat is open in Recruitment.', meta);
      return { ok: true, yes: true, right: true, pos: q.id, msg: 'Approved. The seat is open in Recruitment.' };
    }
    var sore = E.sorePoints(S, mq.dept, tl);
    sore.forEach(function (s) {
      deptMembers(S, s.dept).forEach(function (p) { if (working(p)) bump(p, 'morale', -(has(p, 'envious') ? 3.5 : 2)); });
      var hp = E.headPos(S, s.dept), hh = hp ? holder(S, hp.id) : null; if (working(hh)) bump(hh, 'trustCeo', -3);
      if (S.depts[s.dept]) S.depts[s.dept].align = clamp(S.depts[s.dept].align - 1.5, 0, 100);
      log(S, 'bad', E.unit(S, s.dept).en + ' are upset about the new ' + title + ' seat in ' + un + ': ' + s.why + '.', { ic: 'userplus', nofix: 1 });
    });
    if (!sore.length) addUnc(S, 1);
    log(S, 'people', 'You approve another ' + title + ' for ' + m.name + ', though the team was not stretched: ' + pct(tl.avg) + ' of a full week.' + (sore.length ? '' : ' Nobody objects, but people wonder why.'), meta);
    return { ok: true, yes: true, right: false, pos: q.id, sore: sore.length, msg: sore.length ? 'Approved. ' + (sore.length === 1 ? 'Another team is' : 'Other teams are') + ' not happy.' : 'Approved.' };
  };
  var managerWeek0 = E.managerWeek, refresh0 = E.refreshLoads, endWeek0 = E.endWeek;
  E.managerWeek = function (S) {
    managerWeek0(S); E.headcountWeek(S); E.reliefCalc(S);
    S.order.forEach(function (id) {
      var q = S.pos[id]; if (!q || !q.relief || !q.reliefNow || q.reliefSaid) return;
      q.reliefSaid = S.week; log(S, 'good', S.people[q.holder].name + ' now takes about ' + q.reliefNow.hrs + ' hours a week off ' + q.reliefNow.names.join(', ') + '.', { ic: 'userplus', pid: q.holder });
    });
  };
  E.refreshLoads = function (S) { E.reliefCalc(S); refresh0(S); };
  E.endWeek = function (S) { E.reliefCalc(S); return endWeek0(S); };

""", tag='headcount rules')

done()
