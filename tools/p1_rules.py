# v0.5 stage 1: rule patches in the existing engine files (N3-N11 hooks, policy dial, branch cities, focus list).
from patchlib import rep, after, before, done

# ---------------- data.js ----------------
rep('data.js', "blocks: 4, cost: 0, note: 'Free. Needs someone in the company who holds the skill. Builds trust with them.' }",
    "blocks: 6, cost: 0, note: 'Free, and the slowest. Needs someone in the company who holds the skill. Builds trust with them.' }", tag='learn peer')
rep('data.js', "note: 'No teacher needed. Slowest.'", "note: 'No teacher needed.'", tag='learn online')
rep('data.js', "plus: 'Less harmful gossip, fewer blow-ups.', minus: 'One more rule to keep up.' },",
    "plus: 'Less harmful gossip, fewer blow-ups.', minus: 'Tight: morale dips a little.',\n      set: { label: 'How strict', def: 1, opts: [{ v: 1, en: 'Loose' }, { v: 2, en: 'Tight' }] } },", tag='conduct')
rep('data.js', "plus: 'Hand-offs between teams fail less.', minus: 'One more rule to keep up.' },",
    "plus: 'Hand-offs between teams fail less.', minus: 'Tight: every hand-off takes a little longer.',\n      set: { label: 'How strict', def: 1, opts: [{ v: 1, en: 'Loose' }, { v: 2, en: 'Tight' }] } },", tag='handover')
rep('data.js', "set: { label: 'Limit', def: 1, opts: [{ v: 1, en: 'Moderate' }, { v: 2, en: 'Strict' }] } },",
    "set: { label: 'How strict', def: 1, opts: [{ v: 1, en: 'Loose' }, { v: 2, en: 'Tight' }] } },", tag='overtime')
rep('data.js', "set: { label: 'How strict', def: 1, opts: [{ v: 1, en: 'Light' }, { v: 2, en: 'Strict' }] } }",
    "set: { label: 'How strict', def: 1, opts: [{ v: 1, en: 'Loose' }, { v: 2, en: 'Tight' }] } }", tag='approvals')
rep('data.js', """    { id: 'revenue', en: 'Revenue' }, { id: 'costs', en: 'Costs' }, { id: 'sales', en: 'New deals' }, { id: 'delivery', en: 'Delivery capacity' },
    { id: 'productivity', en: 'Tasks landed' }, { id: 'workload', en: 'Workload' }, { id: 'vacancies', en: 'Vacancies' }, { id: 'morale', en: 'Morale' },
    { id: 'cohesion', en: 'Cohesion' }, { id: 'alignment', en: 'Alignment' }, { id: 'clients', en: 'Client satisfaction' }, { id: 'compliance', en: 'Compliance risk' },
    { id: 'cash', en: 'Cash' }, { id: 'objective', en: 'Objective' }""",
    """    { id: 'cash', en: 'Cash' }, { id: 'revenue', en: 'Profit' }, { id: 'costs', en: 'Costs' },
    { id: 'morale', en: 'Morale' }, { id: 'vacancies', en: 'People and vacancies' }, { id: 'cohesion', en: 'Cohesion' }, { id: 'alignment', en: 'Alignment' },
    { id: 'productivity', en: 'Tasks landed' }, { id: 'clients', en: 'Client satisfaction' }, { id: 'compliance', en: 'Compliance risk' },
    { id: 'objective', en: 'Objective' }""", tag='focus')
rep('data.js', "cities: [{ en: 'Chiang Mai', th: 'เชียงใหม่' }, { en: 'Khon Kaen', th: 'ขอนแก่น' }, { en: 'Hat Yai', th: 'หาดใหญ่' }],",
    """/* each city: its own cost and market, one perk and one drawback. Game values, invented. pay = what people there expect against head office, pool = candidates per search, far = harder to stay close to */
    cities: [
      { en: 'Chiang Mai', th: 'เชียงใหม่', setup: 650000, rent: 55000, market: 1.10, pay: 1.04, pool: 1, far: 0, perk: 'Deep talent pool: one more candidate in every search', drawback: 'Popular city: people there expect 4% more pay' },
      { en: 'Khon Kaen', th: 'ขอนแก่น', setup: 500000, rent: 40000, market: 1.06, pay: .92, pool: -1, far: 0, perk: 'Low cost: people there expect 8% less pay', drawback: 'Thin talent pool: one candidate fewer in every search' },
      { en: 'Hat Yai', th: 'หาดใหญ่', setup: 800000, rent: 65000, market: 1.18, pay: 1, pool: 0, far: 1, perk: 'Biggest new market: branch deals are worth 18% more', drawback: 'Far away: trust fades faster between your visits' }
    ],""", tag='cities')
after('data.js', """    { id: 'mgmt', name: 'Management meeting', skill: 'led', need: 1, meter: 'rhythm', why: 'Keeps department heads working with each other.', fx: 'hand-offs and back-and-forth tasks ±3% next week' }
  ];""", """
  /* own work past the need: one block over gives the buff, two or more over adds a risk */
  D.OWN_PLUS = {
    strategy: { buff: 'Alignment rises faster', risk: 'Direction keeps changing: uncertainty up' },
    clients: { buff: 'Chance of one extra deal', risk: 'Account managers feel bypassed: Sales morale down' },
    bank: { buff: 'Credit line up', risk: 'The bank asks questions: audit risk' },
    mgmt: { buff: 'Hand-offs fail less', risk: 'Managers lose working hours: their load up' }
  };""", tag='own plus')
rep('data.js', """  D.BLOCK_IC = { own: 'target', learn: 'book', train: 'book', one: 'one', walk: 'walk', recog: 'recog', coach: 'coach', review: 'review', promo: 'promo', probation: 'review',
    interview: 'userplus', pay: 'money', retain: 'door', mediate: 'swap', grieve: 'shield', union: 'flag', townhall: 'mega', embed: 'pen', prep: 'clock', coffee: 'coffee', diag: 'search',
    mand: 'lock', visit: 'pin', rollout: 'rocket', event: 'flag', relax: 'smile', fix: 'check', paycheck: 'stamp' };
  D.BLOCK_IC.train = 'promo';""",
    """  D.BLOCK_IC = { own: 'brief', learn: 'book', train: 'dumbbell', one: 'one', walk: 'walk', recog: 'recog', coach: 'coach', review: 'review', promo: 'promo', probation: 'hourglass',
    interview: 'mic', pay: 'money', retain: 'door', mediate: 'scale', grieve: 'shield', union: 'union', townhall: 'mega', embed: 'pen', prep: 'clock', coffee: 'coffee', diag: 'search',
    mand: 'lock', visit: 'pin', rollout: 'rocket', event: 'flag', relax: 'smile', fix: 'wrench', paycheck: 'stamp', heads: 'chat' };""", tag='block ic')
rep('data.js', "[/interview|candidate|joins as/i, 'userplus']", "[/interview/i, 'mic'], [/candidate|joins as/i, 'userplus']", tag='log rule interview')
rep('data.js', "[/conflict|friction|mediat|blew up/i, 'swap']", "[/conflict|friction|mediat|blew up/i, 'scale']", tag='log rule mediate')
rep('data.js', "[/strike|union/i, 'flag']", "[/strike|union/i, 'union']", tag='log rule union')
rep('data.js', "[/set to:|switched (on|off)/i, 'shield']", "[/set to:|switched (on|off)/i, 'doc']", tag='log rule pol1')
rep('data.js', "[/policy|policies/i, 'shield']", "[/policy|policies/i, 'doc']", tag='log rule pol2')
rep('data.js', "[/client|deal/i, 'target']", "[/client|deal/i, 'tag']", tag='log rule deal')
rep('data.js', "[/backing/i, 'recog']]", "[/backing|puts them forward|the record on/i, 'thumb'], [/heads-up|you will be seeing/i, 'chat'], [/Worn down|fewer next week/i, 'frown']]", tag='log rule backing')

# ---------------- engine-core.js ----------------
after('engine-core.js', "    var a = pol(S, l, 'approvals'), m = a === 2 ? 1.06 : a ? 1.03 : 1;\n",
      "    if (t.link === 'sequential' && pol(S, l, 'handover') === 2) m *= 1.04;\n", tag='handover hours')
rep('engine-core.js', "    if (E.extras) E.extras(S, p).forEach(function (x) { h += x.hrs; });\n    return h / 40;",
    "    if (E.extras) E.extras(S, p).forEach(function (x) { h += x.hrs; });\n    /* v0.5: too many management meetings, and the orders you hand to managers, cost their hours */\n    if (S.mgmtDrag === S.week) { var qd = posOf(S, p); if (qd && qd.isMgr) h += 2.5; }\n    if (E.orderHrs) h += E.orderHrs(S, p);\n    return h / 40;", tag='load')
rep('engine-core.js', "if (pol(S, l, 'handover')) add('Handover standard', .05);", "var hvr = pol(S, l, 'handover'); if (hvr) add('Handover standard', hvr === 2 ? .08 : .03);", tag='handover odds')
after('engine-core.js', "    if (ofx.mgmt && t.link !== 'pooled') add('Your management meeting last week', .03 * ofx.mgmt);\n",
      "    if (S.ownBuff && S.ownBuff.mgmt && t.link !== 'pooled') add('Extra management time last week', .02);\n", tag='mgmt buff')
rep('engine-core.js', "  function payGap(S, p) { return rewards(S, p) / (p.base * S.idx.pay * (1 + D.MARKET_BENEFITS)) - 1; }",
    "  /* what people expect differs by branch city */\n  function locPay(S, p) { return S.branch && S.branch.pay && locOf(S, p) !== 'hq' ? S.branch.pay : 1; }\n  function payGap(S, p) { return rewards(S, p) / (p.base * S.idx.pay * locPay(S, p) * (1 + D.MARKET_BENEFITS)) - 1; }", tag='payGap')
after('engine-core.js', "    q.candAt = S.week;\n",
      "    var awayC = S.branch && locOfUnit(S, q.dept) !== 'hq', brPay = awayC && S.branch.pay ? S.branch.pay : 1;\n    if (awayC && S.branch.pool) n = Math.max(1, n + S.branch.pool);\n", tag='cand pool')
rep('engine-core.js', "var ask = Math.round(D.POS[q.tpl].salary * S.idx.pay * (.9", "var ask = Math.round(D.POS[q.tpl].salary * S.idx.pay * brPay * (.9", tag='cand ask')
rep('engine-core.js', "      v: 4, seed: seed,", "      v: 5, usable: 20, usableNext: null, orders: [], ownBuff: {}, seed: seed,", tag='state v')
after('engine-core.js', "  E.taInSeat = taInSeat; E.genCandidates = genCandidates; E.newGame = newGame;", " E.locPay = locPay;", tag='export locPay')

# ---------------- engine-week.js ----------------
rep('engine-week.js', "var TEMPLATABLE = { own: 1, learn: 1, train: 1, one: 1, walk: 1, recog: 1, coach: 1, townhall: 1, embed: 1, coffee: 1, relax: 1 };",
    "/* v0.5: the standing week carries your own work only; conversations repeat through 1:1 series and policies */\n  var TEMPLATABLE = { own: 1 };", tag='templatable')
rep('engine-week.js', "  var WITH_PERSON = { one: 1,", "  var WITH_PERSON = { heads: 1, one: 1,", tag='with person week')
before('engine-week.js', "      case 'relax': return { type: 'self', label: 'Relax', sub: 'Lowers your stress' };",
       "      case 'heads': return { type: 'care', label: 'Heads-up to ' + n(b.pid), sub: 'Before you see their people' };\n", tag='describe heads')
rep('engine-week.js', "else S.bumped.push({ i: hd, b: hb, item: item.id }); }",
    "else { S.bumped.push({ i: hd, b: hb, item: item.id }); log(S, 'info', 'An event took the slot of: ' + E.describeBlock(S, hb).label + '. Book it again if you still want it.', { ic: 'swap' }); } }", tag='bumped log')
after('engine-week.js', "    S.day = 0; S.phase = 'plan'; S.pending = null;\n",
      "    /* v0.5: a worn-down week has fewer usable blocks. Plan freely first, then trim to the cap. */\n    var capN = S.usableNext == null ? 20 : S.usableNext; S.usable = 20; S.usableNext = null;\n", tag='plan cap start')
rep('engine-week.js', "    buildPairs(S);\n  };\n  E.refreshLoads", "    S.usable = capN; if (E.trimToCap) E.trimToCap(S);\n    buildPairs(S);\n  };\n  E.refreshLoads", tag='plan cap end')
after('engine-week.js', "    var m = mgrOf(S, p); if (m.id === 'ceo' || !working(m) || m.skipWeek === S.week) return '';\n",
      "    if (m.toldWeek === S.week) return '';\n", tag='skip told')
# 1:1 with the manager in the room
after('engine-week.js', "* (has(p, 'private') ? .85 : 1) * ceoFactor(S, 'int') / .9 * (remote ? .75 : 1);\n",
      "        var wm = b.skip === 'with' ? mgrOf(S, p) : null; if (wm && (wm.id === 'ceo' || !working(wm))) wm = null; if (wm) mult *= .6;\n", tag='one with mgr')
rep('engine-week.js', "        if (rnd(S) < (tierOf(S, 'int') >= 2 ? .85 : .6)) { out = reveal(S, p, 1); if (out.length) msg += ' You learn: ' + revealText(p, out) + '.'; }\n        if (has(p, 'krengjai') && p.trustCeo >= 55 && p.stress > 60) msg",
    "        if (rnd(S) < (tierOf(S, 'int') >= 2 ? .85 : .6) * (wm ? .25 : 1)) { out = reveal(S, p, 1); if (out.length) msg += ' You learn: ' + revealText(p, out) + '.'; }\n        if (!wm && has(p, 'krengjai') && p.trustCeo >= 55 && p.stress > 60) msg", tag='one reveal')
rep('engine-week.js', "        var su = skipUpset(S, p); if (su) msg += ' ' + su;\n        log(S, 'people', msg); E.talk(S, { p: p, via: 'your 1:1 with ' + p.name }); E.oneTopic(S, p, b.topic); break;",
    "        if (wm) { msg += ' ' + wm.name + ' sat in, so ' + p.name.split(' ')[0] + ' kept it safe.'; p.trustMgr = clamp(p.trustMgr + 1.5, 0, 100); }\n        else { var su = skipUpset(S, p); if (su) msg += ' ' + su; }\n        log(S, 'people', msg); if (!wm || rnd(S) < .3) E.talk(S, { p: p, via: 'your 1:1 with ' + p.name }); if (!wm || rnd(S) < .5) E.oneTopic(S, p, b.topic); break;", tag='one end')
rep('engine-week.js', "          if (rnd(S) < .35) { var ro = reveal(S, g, 1);", "          if (rnd(S) < (b.skip === 'with' ? .1 : .35)) { var ro = reveal(S, g, 1);", tag='coffee reveal')
rep('engine-week.js', "          var su2 = skipUpset(S, g); if (su2) ups.push(su2);", "          if (b.skip !== 'with') { var su2 = skipUpset(S, g); if (su2) ups.push(su2); }", tag='coffee upset')
rep('engine-week.js', "        E.talk(S, { group: grp, via: 'the coffee chat' }); break;", "        if (b.skip !== 'with' || rnd(S) < .3) E.talk(S, { group: grp, via: 'the coffee chat' }); break;", tag='coffee talk')
before('engine-week.js', "      case 'relax': S.wk.relax = (S.wk.relax || 0) + 1;", "      case 'heads': E.headsUp(S, b); break;\n", tag='apply heads')
before('engine-week.js', "    S.inbox.forEach(function (it) { if (!it.done && it.day === d) resolveEvent(S, it); });",
       "    /* v0.5: where your stress stands when the day ends: 0 green, 1 yellow, 2 red */\n    (S.wk.sd = S.wk.sd || [])[d] = c.stress >= 75 ? 2 : c.stress >= 58 ? 1 : 0;\n", tag='stress band')
after('engine-week.js', "      if (ok && n) addXp(S, c, ct.skill, 2);\n    });\n", "    E.ownExtra(S, ownRes);\n", tag='own extra')
before('engine-week.js', "    /* 9. backlog: overdue items cost you */", "    E.verifyWeek(S);\n", tag='verify week')
rep('engine-week.js', "\n    E.managerWeek(S);\n", "\n    E.runOrders(S);\n    E.managerWeek(S);\n", tag='run orders')
rep('engine-week.js', "    S.week++;\n    E.planWeek(S);\n  };", "    E.stressCut(S);\n    S.week++;\n    E.planWeek(S);\n  };", tag='stress cut')
rep('engine-week.js', "x -= .16 * (pol(S, locOf(S, p), 'conduct') ? .7 : 1);", "x -= .16 * [1, .85, .5][pol(S, locOf(S, p), 'conduct')];", tag='conduct blowup')
rep('engine-week.js', "if (pol(S, locOf(S, g), 'conduct')) act *= .6;", "var cdl = pol(S, locOf(S, g), 'conduct'); if (cdl) act *= cdl === 2 ? .45 : .75;", tag='conduct gossip')
rep('engine-week.js', "- (ap === 2 ? 2.5 : ap ? 1.5 : 0) + (upg(S, 'canteen', pl) ? 2 : 0)", "- (ap === 2 ? 2.5 : ap ? 1.5 : 0) - (pol(S, pl, 'conduct') === 2 ? 1 : 0) + (upg(S, 'canteen', pl) ? 2 : 0)", tag='conduct morale')
rep('engine-week.js', "var tr = tierOf(S, 'tal'), acc = tr === 1 ? .55 : tr === 2 ? .9 : .95, n = tr === 1 ? 1 : 2, cp = cand.person, got = [];",
    "var io = E.interviewOdds(S), tr = io.tier, acc = io.acc, n = io.n, cp = cand.person, got = [];", tag='interview odds')
rep('engine-week.js', "visited = S.branch && S.week - (S.branch.lastVisit || -9) <= 4;", "visited = S.branch && S.week - (S.branch.lastVisit || -9) <= (S.branch.far ? 3 : 4);", tag='visited far')
rep('engine-week.js', "if (S.branch && S.week - (S.branch.lastVisit || S.branch.opened) > 6) out.push(", "if (S.branch && S.week - (S.branch.lastVisit || S.branch.opened) > (S.branch.far ? 4 : 6)) out.push(", tag='visit alert far')
rep('engine-week.js', "(locOfUnit(S, q.dept) === 'hq' ? 1 : D.BRANCH.market)", "(locOfUnit(S, q.dept) === 'hq' ? 1 : (S.branch && S.branch.market) || D.BRANCH.market)", tag='branch market')

# ---------------- engine-hub.js ----------------
rep('engine-hub.js', "  var WITH_PERSON = { one: 1,", "  var WITH_PERSON = { heads: 1, one: 1,", tag='with person hub')
after('engine-hub.js', "  E.canPlace = function (S, b, i) {\n    if (!b) return { ok: true };\n",
      """    /* v0.5: worn down, you cannot fill every block. A move never adds one; events and policy blocks are never the ones lost. */
    if (S.usable != null && S.usable < 20 && !S._mv && !(E.CAP_FREE && E.CAP_FREE[b.t])) {
      var spC = E.spanOf(b), atC = spC === 2 ? i - (i % 2) : i, usedC = 0, addC = 0;
      for (var qC = 0; qC < 20; qC++) { if (S.cal[qC]) usedC++; else if (qC >= atC && qC < atC + spC) addC++; }
      if (addC && usedC + addC > S.usable) return { err: 'You are worn down: only ' + S.usable + ' of 20 blocks can be used this week' };
    }
""", tag='cap in canPlace')
rep('engine-hub.js', "    var c1 = E.canPlace(S, a, to); if (c1.err) return c1;\n    if (b) { var c2 = E.canPlace(S, b, from); if (c2.err) return c2; }",
    "    S._mv = 1; var c1 = E.canPlace(S, a, to), c2 = b ? E.canPlace(S, b, from) : null; delete S._mv;\n    if (c1.err) return c1; if (c2 && c2.err) return c2;", tag='move cap')
rep('engine-hub.js', "return l === 'hq' || !l ? o.rent : D.BRANCH.rent + Math.round(o.rent / 2); };", "return l === 'hq' || !l ? o.rent : ((S.branch && S.branch.rent) || D.BRANCH.rent) + Math.round(o.rent / 2); };", tag='branch rent')
rep('engine-hub.js', """  E.canOpenBranch = function (S) {
    if (S.branch) return { err: 'You already run a branch. One is enough for year one.' };
    if (S.cash < D.BRANCH.setup) return { err: 'Not enough cash: opening costs ' + money(D.BRANCH.setup) };
    return { ok: true };
  };
  E.openBranch = function (S, cityIdx) {
    var chk = E.canOpenBranch(S); if (chk.err) return chk;
    var c = D.BRANCH.cities[cityIdx] || D.BRANCH.cities[0];
    S.cash -= D.BRANCH.setup; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + D.BRANCH.setup;
    S.branch = { id: 'br1', city: c.en, en: c.en + ' branch', th: 'สาขา' + c.th, color: '#7A5C8E', tint: '#F2EDF5', opened: S.week, lastVisit: S.week };""",
    """  E.canOpenBranch = function (S, cityIdx) {
    if (S.branch) return { err: 'You already run a branch. One is enough for year one.' };
    var cheapest = Math.min.apply(null, D.BRANCH.cities.map(function (x) { return x.setup; })), cost = cityIdx == null ? cheapest : (D.BRANCH.cities[cityIdx] || D.BRANCH.cities[0]).setup;
    if (S.cash < cost) return { err: 'Not enough cash: opening costs ' + money(cost) };
    return { ok: true };
  };
  E.openBranch = function (S, cityIdx) {
    var chk = E.canOpenBranch(S, cityIdx || 0); if (chk.err) return chk;
    var c = D.BRANCH.cities[cityIdx] || D.BRANCH.cities[0];
    S.cash -= c.setup; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + c.setup;
    S.branch = { id: 'br1', city: c.en, en: c.en + ' branch', th: 'สาขา' + c.th, color: '#7A5C8E', tint: '#F2EDF5', opened: S.week, lastVisit: S.week,
      rent: c.rent, market: c.market, pay: c.pay, pool: c.pool, far: c.far, perk: c.perk, drawback: c.drawback };""", tag='open branch')
rep('engine-hub.js', "log(S, 'event', 'You open a branch in ' + c.en + ' (' + money(D.BRANCH.setup) + ', then ' + money(D.BRANCH.rent) + ' a month in rent).",
    "log(S, 'event', 'You open a branch in ' + c.en + ' (' + money(c.setup) + ', then ' + money(c.rent) + ' a month in rent).", tag='open branch log')

# ---------------- engine-insight.js ----------------
before('engine-insight.js', "    var m = S.people[x.pid], n = S.people[x.pid2]; S.backlog.splice(S.backlog.indexOf(x), 1);",
       "    if (yes === 2) return E.verifyAsk(S, x);\n", tag='decide verify')

# ---------------- engine-more.js ----------------
rep('engine-more.js', "    log(S, 'info', 'You turn down ' + c.person.name + (q ? ' for ' + q.title : '') + '.', { ic: 'ban' });\n    return { ok: true };",
    """    log(S, 'info', 'You turn down ' + c.person.name + (q ? ' for ' + q.title : '') + '.', { ic: 'ban' });
    /* v0.5: three turn-downs a week per opening are free; each one past that wears HR down */
    var rk = q ? E.openKey(S, q) : '-'; S.wk.rej = S.wk.rej || {}; S.wk.rej[rk] = (S.wk.rej[rk] || 0) + 1;
    if (S.wk.rej[rk] > 3) {
      E.deptMembers(S, 'hr').forEach(function (h) { if (working(h)) h.stress = clamp(h.stress + 2.5, 0, 100); });
      if (S.wk.rej[rk] === 4) log(S, 'bad', 'HR is worn down by the turn-downs' + (q ? ' for ' + q.title : '') + ': each one past three a week adds to their stress.', { ic: 'ban', nofix: 1 });
      return { ok: true, over: true };
    }
    return { ok: true };""", tag='reject')

done()
