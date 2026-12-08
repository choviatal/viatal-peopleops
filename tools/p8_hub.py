# v0.5 stage 6: Company Hub. Branch policies as exceptions, the four-policy dial, signs and drawings instead of paragraphs.
from patchlib import rep, after, before, region, done

# ---------- engine: the branch follows head office; what it sets differently is an exception ----------
rep('engine-core.js', "  function pol(S, l, id) { var L = loc(S, l); if (!L.pol[id]) return 0; var P = D.POLICY[id]; return P.set ? (L.set[id] || P.set.def) : 1; }",
    "  function pol(S, l, id) {\n    var L = loc(S, l);\n    /* v0.5: a branch follows head office unless it holds an exception for this policy */\n    if (l && l !== 'hq' && S.locs && S.locs.hq && !(L.exc && L.exc[id])) L = S.locs.hq;\n    if (!L.pol[id]) return 0; var P = D.POLICY[id]; return P.set ? (L.set[id] || P.set.def) : 1;\n  }", tag='pol')
region('engine-week.js', "  E.policyCount = function (S, l) {", "  E.canBuy = function", """  E.policyCount = function (S, l) { var n = 0; D.POLICIES.forEach(function (P) { if (pol(S, l || 'hq', P.id)) n++; }); return n; };
  E.isException = function (S, l, id) { var L = loc(S, l); return !!l && l !== 'hq' && !!(L.exc && L.exc[id]); };
  /* an exception that says the same as head office is no exception */
  function settlePol(S, l, id) {
    if (l === 'hq') return; var L = loc(S, l), H = loc(S, 'hq'), P = D.POLICY[id];
    var same = !!L.pol[id] === !!H.pol[id] && (!P.set || !L.pol[id] || (L.set[id] || P.set.def) === (H.set[id] || P.set.def));
    if (same && L.exc) { delete L.exc[id]; delete L.pol[id]; delete L.set[id]; }
  }
  function ownPol(S, l, id) { if (l === 'hq') return; var L = loc(S, l), H = loc(S, 'hq'); L.exc = L.exc || {}; if (!L.exc[id]) { L.pol[id] = !!H.pol[id]; if (H.set[id] != null) L.set[id] = H.set[id]; } L.exc[id] = true; }
  E.togglePolicy = function (S, id, l, to) {
    l = l || 'hq'; var L = loc(S, l), P = D.POLICY[id], on = to == null ? !pol(S, l, id) : !!to;
    ownPol(S, l, id);
    L.pol[id] = on; if (on && P.set && L.set[id] == null) L.set[id] = P.set.def;
    settlePol(S, l, id);
    addUnc(S, 2);
    log(S, 'info', 'Policy ' + (on ? 'switched on' : 'switched off') + (l === 'hq' ? '' : ' at ' + E.locName(S, l)) + ': ' + P.en + '.');
    E.refreshLoads(S); E.placeMand(S);
  };
  E.setPolicy = function (S, id, v, l) {
    l = l || 'hq'; var L = loc(S, l), P = D.POLICY[id]; if (!P.set || (pol(S, l, id) === v && (l === 'hq' ? L.set[id] === v : true))) return;
    ownPol(S, l, id);
    L.set[id] = v; settlePol(S, l, id); addUnc(S, 1);
    var o = P.set.opts.filter(function (x) { return x.v === v; })[0];
    log(S, 'info', P.en + (l === 'hq' ? '' : ' at ' + E.locName(S, l)) + ' set to: ' + (o ? o.en : v) + '.');
    E.refreshLoads(S); E.placeMand(S);
  };
  /* off, or on at a level, in one move: the Off / Loose / Tight control */
  E.policyLevel = function (S, id, lvl, l) {
    l = l || 'hq'; var cur = pol(S, l, id); if (cur === lvl) return;
    if (!lvl) { E.togglePolicy(S, id, l, false); return; }
    if (!cur) E.togglePolicy(S, id, l, true);
    if (pol(S, l, id) !== lvl) E.setPolicy(S, id, lvl, l);
  };
  E.followHq = function (S, l, id) {
    var L = loc(S, l); if (l === 'hq' || !(L.exc && L.exc[id])) return;
    delete L.exc[id]; delete L.pol[id]; delete L.set[id]; addUnc(S, 1);
    log(S, 'info', E.locName(S, l) + ' follows head office again on: ' + D.POLICY[id].en + '.');
    E.refreshLoads(S); E.placeMand(S);
  };
  E.copyPolicies = function (S, from, to) {
    var B = loc(S, to); B.exc = {}; B.pol = {}; B.set = {};
    addUnc(S, 2); log(S, 'info', E.locName(S, to) + ' follows head office policies again, with no exceptions.'); E.refreshLoads(S); E.placeMand(S);
  };
""", tag='policy engine')
rep('engine-hub.js', """    E.locIds(S).forEach(function (l) {
      if (pol(S, l, 'comms')) out.push({ id: 'comms', loc: l, n: 1 });""", """    E.locIds(S).forEach(function (l) {
      /* a branch adds a fixed block of its own only where it holds an exception: what it shares with head office is one block, not two */
      if (l !== 'hq' && !['comms', 'opendoor', 'townhallm', 'checkins'].some(function (k) { return E.isException(S, l, k); })) return;
      if (pol(S, l, 'comms') && (l === 'hq' || E.isException(S, l, 'comms'))) out.push({ id: 'comms', loc: l, n: 1 });""", tag='mandList branch')
rep('engine-hub.js', "      if (pol(S, l, 'opendoor')) out.push({ id: 'opendoor', loc: l, n: 1 });", "      if (pol(S, l, 'opendoor') && (l === 'hq' || E.isException(S, l, 'opendoor'))) out.push({ id: 'opendoor', loc: l, n: 1 });", tag='mand opendoor')
rep('engine-hub.js', "      if (pol(S, l, 'townhallm') && S.week % 4 === 2) out.push(", "      if (pol(S, l, 'townhallm') && (l === 'hq' || E.isException(S, l, 'townhallm')) && S.week % 4 === 2) out.push(", tag='mand townhall')
rep('engine-hub.js', "      if (pol(S, l, 'checkins') && E.windows(S, l)", "      if (pol(S, l, 'checkins') && (l === 'hq' || E.isException(S, l, 'checkins')) && E.windows(S, l)", tag='mand checkins')
rep('engine-hub.js', "Six seats to fill, its own policies to set, and your practices to roll out there.');", "Six seats to fill, and your practices to roll out there. It follows head office policies unless you set an exception.');", tag='open branch text')

# ---------- screens ----------
rep('ui-hub.js', "handover: 'swap', flex: 'clock', hybrid: 'home', overtime: 'clock', approvals: 'stamp' }", "handover: 'send', flex: 'smile', hybrid: 'home', overtime: 'clock', approvals: 'check' }", tag='pol icons')
rep('ui-hub.js', "U.ACT.copyPol = function () { E.copyPolicies(U.state, 'hq', 'br1'); toast('The branch now follows head office policies.'); save(); render(); };",
    "U.ACT.copyPol = function () { E.copyPolicies(U.state, 'hq', 'br1'); toast('The branch follows head office again, with no exceptions.'); save(); render(); };\n  U.ACT.polLevel = function (d) { E.policyLevel(U.state, d.id, +d.v, UI.hubLoc); save(); render(); };\n  U.ACT.polFollow = function (d) { E.followHq(U.state, UI.hubLoc, d.id); save(); render(); };", tag='pol acts')
region('ui-hub.js', "  function policiesTab(S) {", "  /* ---------- benefits ---------- */", """  var DIAL3 = { conduct: 1, handover: 1, overtime: 1, approvals: 1 };
  function sumChip(icon, val, label, tip, tone) { return '<div class="hsum ' + (tone || '') + ' tap-tip" data-tip="' + esc(tip) + '">' + ico(IC[icon], 18) + '<b>' + val + '</b><span>' + label + '</span></div>'; }
  function policiesTab(S) {
    var l = UI.hubLoc, on = E.policyCount(S, l), extra = Math.max(0, on - D.FREE_POLICIES), br = l !== 'hq';
    var fixed = E.mandList(S).filter(function (m) { return m.loc === l; }).reduce(function (a, m) { return a + m.n; }, 0);
    var nExc = br ? D.POLICIES.filter(function (p) { return E.isException(S, l, p.id); }).length : 0;
    return '<div class="hub-sum">' + sumChip('doc', on, 'in force', 'Policies standardise how work gets done. Each one also takes some freedom away. The first ' + D.FREE_POLICIES + ' are free. Every one after that costs a point of morale for everybody there.', extra ? 'bad' : '') +
      (extra ? sumChip('frown', '−' + extra, 'morale', extra + ' more than people take in their stride.', 'bad') : '') + sumChip('lock', fixed, 'fixed blocks this week', 'Blocks these policies put on your calendar this week. You can move them, not cancel them.') +
      (br ? sumChip('pin', nExc, 'exception' + (nExc === 1 ? '' : 's'), 'The branch follows head office. A policy you change here becomes an exception.') : '') + '</div>' +
      '<div class="filters">' + locSeg(S) + (br && nExc ? '<button class="btn small" data-act="copyPol" data-ic="refresh">Follow head office again</button>' : '') + '</div><div class="grid g2e">' +
      D.POLICIES.map(function (p) {
        var v = E.pol(S, l, p.id), isOn = v > 0, exc = br && E.isException(S, l, p.id), ctl;
        if (DIAL3[p.id]) ctl = '<div class="seg small lvl3" role="group" aria-label="' + esc(p.en) + '">' + [[0, 'Off'], [1, 'Loose'], [2, 'Tight']].map(function (o) { return '<button data-act="polLevel" data-id="' + p.id + '" data-v="' + o[0] + '" aria-pressed="' + (v === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>';
        else ctl = '<button class="switch" role="switch" aria-checked="' + isOn + '" aria-label="' + esc(p.en) + '" data-tip="' + (isOn ? 'Switch off: ' : 'Switch on: ') + esc(p.en) + '" data-act="policy" data-id="' + p.id + '"></button>';
        return '<div class="card pol' + (isOn ? ' on' : '') + (exc ? ' exc' : '') + '"><div class="pol-h"><h4><span class="hic">' + ico(IC[POL_IC[p.id]] || IC.doc, 16) + '</span>' + esc(p.en) + ' <span class="th">' + esc(p.th) + '</span></h4>' + ctl + '</div>' +
          '<div class="fx-lines"><span class="good-t">' + ico(IC.up, 12) + esc(p.plus) + '</span><span class="bad-t">' + ico(IC.down, 12) + esc(p.minus) + '</span></div>' +
          (p.mand ? '<div class="fixed-line" data-tip="Fixed on your calendar. You can move it, not cancel it.">' + ico(IC.lock, 13) + '<span>' + esc(p.mand) + '</span></div>' : '') +
          (p.set && !DIAL3[p.id] ? '<div class="dial' + (isOn ? '' : ' off') + '"><span>' + esc(p.set.label) + '</span><div class="seg small">' + p.set.opts.map(function (o) { return '<button data-act="polSet" data-id="' + p.id + '" data-v="' + o.v + '" aria-pressed="' + (isOn && v === o.v) + '"' + (isOn ? '' : ' disabled') + '>' + esc(o.en) + '</button>'; }).join('') + '</div></div>' : '') +
          (br ? '<div class="exc-line">' + (exc ? '<span class="pill mixed" data-ic="pin">Exception here</span><button class="link-btn" data-act="polFollow" data-id="' + p.id + '">Same as head office</button>' : '<span class="pill" data-ic="building">Same as head office</span>') + '</div>' : '') + '</div>';
      }).join('') + '</div>';
  }

""", tag='policiesTab')
region('ui-hub.js', "  function benefitsTab(S) {", "  /* ---------- practices: skill progression ---------- */", """  /* what a benefit does at the level it is on: the numbers the rules use */
  function benNow(id, L) {
    if (!L) return '';
    switch (id) {
      case 'health': return 'Morale +' + (L * 1.5) + '. People stay longer.';
      case 'pf': return 'Morale +' + (L * .6).toFixed(1) + '. People stay longer.';
      case 'bonus': return 'More effort. Alignment holds better.';
      case 'meal': case 'transport': return 'Morale +' + (L * .5).toFixed(1) + ' for junior staff, +' + (L * .2).toFixed(1) + ' for the rest.';
      case 'training': return 'Skills grow faster. Courses cost you less.';
      case 'leave': return 'Morale +' + L + '. Stress recovers +' + (L * .5).toFixed(1) + ' a week.';
      case 'wellness': return 'Morale +1.5. Stress recovers +1.5 a week. Burnout 30% less likely.';
    }
    return '';
  }
  function benefitsTab(S) {
    var ppl = E.people(S), gap = 0; ppl.forEach(function (p) { gap += E.payGap(S, p); }); gap = ppl.length ? gap / ppl.length : 0;
    var total = E.benefitCost(S), pay = E.payroll(S);
    return '<div class="hub-sum">' + sumChip('money', baht(total), 'a month', 'Benefits cost ' + full(total) + ' a month, ' + pc(pay ? total / pay : 0) + ' of payroll. They apply to everyone, at every location.') +
      sumChip('coins', sgn(gap), 'package vs market', 'People compare the whole package with the market, not the salary alone. In this market, benefits worth about ' + pc(D.MARKET_BENEFITS) + ' of salary are the norm.', gap < -.05 ? 'bad' : gap < 0 ? 'warn' : 'good') +
      sumChip('people', ppl.length, 'people covered', 'The cost moves with headcount and payroll.') + '</div>' +
      '<div class="grid g2e">' + D.BENEFITS.map(function (b) {
        var cur = E.ben(S, b.id), now = benNow(b.id, cur);
        return '<div class="card ben' + (cur ? ' on' : '') + '"><div class="pol-h"><h4><span class="hic">' + ico(IC[BEN_IC[b.id]] || IC.heart, 16) + '</span>' + esc(b.en) + ' <span class="th">' + esc(b.th) + '</span></h4>' + (b.cash ? '<span class="pill info" data-ic="money" data-tip="Staff count it as part of their pay when they compare you with the market">Pay</span>' : '') + '</div>' +
          '<div class="lvls">' + b.levels.map(function (L, i) { var c = E.benefitCostOf(S, b.id, i); return '<button data-act="benefit" data-id="' + b.id + '" data-v="' + i + '" aria-pressed="' + (cur === i) + '"><b>' + esc(L.en) + '</b><small>' + (c ? baht(c) + '/mo' : 'free') + '</small></button>'; }).join('') + '</div>' +
          '<div class="ben-now ' + (cur ? 'on' : '') + '">' + ico(cur ? IC.check : IC.flat, 13) + '<span>' + (cur ? 'Now: ' + esc(now) : esc(b.fx)) + '</span></div></div>';
      }).join('') + '</div><p class="small muted" style="margin-top:10px">Game values for a fictional company, not a benchmark and not legal guidance.</p>';
  }

""", tag='benefitsTab')
region('ui-hub.js', "  function practicesTab(S) {", "  /* ---------- office and systems ---------- */", """  function practicesTab(S) {
    var seg = '<div class="filters"><div class="seg">' + [['all', 'All ' + D.SKILLS.length], ['core', 'Core'], ['lead', 'Leadership'], ['func', 'Functional']].map(function (x) { return '<button data-act="pracCat" data-v="' + x[0] + '" aria-pressed="' + (UI.pracCat === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div></div>';
    /* your bottleneck first: the skills that tasks failed on last week */
    var fails = {}; S.order.forEach(function (id) { S.pos[id].tasks.forEach(function (t) { if (t.hist && t.hist.length && t.hist[t.hist.length - 1] === 0) fails[t.skill] = (fails[t.skill] || 0) + 1; }); });
    var list = D.SKILLS.filter(function (s) { return UI.pracCat === 'all' || s.cat === UI.pracCat; }).slice().sort(function (a, b) { return (S.practices[a.id].tier >= 3 ? 1 : 0) - (S.practices[b.id].tier >= 3 ? 1 : 0) || (fails[b.id] || 0) - (fails[a.id] || 0); });
    var cards = list.map(function (s) {
      var pr = S.practices[s.id], tier = E.tierOf(S, s.id), en = E.enablerFor(S, s.id), chip = '', act = '', nf = fails[s.id] || 0;
      var planned = S.cal.filter(function (b, i) { return b && i >= E.minIndex(S) && (b.t === 'learn' || b.t === 'embed' || b.t === 'rollout') && b.skill === s.id; }).length;
      if (pr.tier === 1) {
        chip = en ? '<span class="pill good" data-ic="coach" data-tip="Someone in the company holds the skill: learn from them for free, or take a course.">' + esc(en.name) + ' can teach</span>' : '<span class="pill" data-ic="book" data-tip="Nobody can teach this yet. A course works at half strength until someone holds ' + esc(s.en) + ' at level 3' + (s.also ? ' with ' + esc(D.SKILL[s.also].en) + ' at level 2' : '') + '.">Course only</span>';
        act = '<div class="small muted">' + meter(pr.learn * 100, 'good') + ' ' + Math.round(pr.learn * 100) + '%' + (planned ? ' · ' + planned + ' booked' : '') + '</div><div class="acts"><button class="btn small primary" data-act="learnAsk" data-skill="' + s.id + '">Learn…</button></div>';
      } else if (pr.tier === 2) {
        chip = tier === 2 ? '<span class="pill good" data-ic="check" data-tip="Trained, at full strength. It depends on ' + esc(en.name) + ': if they leave it drops to half. Write it into policy to keep it.">Full strength</span>' : '<span class="pill mixed" data-ic="warn" data-tip="Nobody in the company holds ' + esc(s.en) + ' at level 3' + (s.also ? ' with ' + esc(D.SKILL[s.also].en) + ' at level 2' : '') + '. Hire them or coach someone up.">Half strength</span>';
        act = '<div class="small muted">' + meter(pr.embed * 100, 'good') + ' ' + Math.round(pr.embed * D.EMBED_BLOCKS) + ' of ' + D.EMBED_BLOCKS + ' into policy' + (planned ? ' · ' + planned + ' booked' : '') + '</div><div class="acts"><button class="btn small primary" data-act="book" data-t="embed" data-skill="' + s.id + '" data-ic="pen"' + (tier === 2 ? '' : ' disabled') + '>Embed</button>' +
          (S.branch ? (E.rolled(S, s.id, 'br1') ? '<span class="pill good" data-ic="rocket">At the branch</span>' : '<button class="btn small" data-act="book" data-t="rollout" data-skill="' + s.id + '" data-loc="br1" data-ic="rocket">Roll out</button>') : '') + '</div>';
      } else chip = '<span class="pill good" data-ic="shield" data-tip="Written into policy. It survives people leaving and applies at every location.">Embedded</span>';
      return '<div class="card prac' + (nf ? ' hot' : '') + '"><h4>' + esc(s.practice.en) + '</h4><div class="pn">' + esc(s.en) + ' <span class="th">' + esc(s.th) + '</span></div>' +
        '<div class="chips">' + (nf ? '<span class="pill bad" data-ic="warn" data-tip="Tasks that failed on this skill last week. A higher level makes them land more often.">' + nf + ' failed last week</span>' : '') + chip + (s.practice.ritual ? '<span class="pill" data-ic="lock" data-tip="Once Trained it fixes time on your calendar: ' + esc(s.practice.ritual) + '">Fixed block</span>' : '') + '</div>' +
        '<p class="small muted">' + esc(s.practice.fx) + '</p>' +
        '<div class="tiers">' + [1, 2, 3].map(function (t) { return '<span class="' + (t <= pr.tier ? 'on' : t === pr.tier + 1 ? 'next' : '') + '">' + D.TIERS[t].en + '</span>'; }).join('') + '</div>' + act + '</div>';
    }).join('');
    return '<div class="how-strip tap-tip" data-tip="Every skill has three levels for the company. Gut feel is always there. Trained: you learn the practice. Embedded: you wrote it into policy, so it survives people leaving. Each level makes the tasks and key moments that use the skill succeed more often.">' + [['peer', 'people'], ['online', 'cpu'], ['onsite', 'building']].map(function (k) { var L = D.LEARN[k[0]]; return '<div>' + ico(IC[k[1]], 16) + '<b>' + esc(L.en) + '</b><span>' + (L.cost ? baht(E.courseCost(S, k[0])) : 'Free') + ' · ' + L.blocks + ' blocks</span></div>'; }).join('') + '</div>' + seg + '<div class="prac-grid">' + cards + '</div>';
  }

""", tag='practicesTab')
region('ui-hub.js', "  function upCard(S, u, l) {", "  /* ---------- branches ---------- */", """  function upCard(S, u, l, icon) {
    var have = E.up(S, u.id, l), chk = have ? {} : E.canBuy(S, u.id, l), locked = !have && u.loc && (u.minOffice || 0) > E.loc(S, l).office;
    return '<div class="card up' + (have ? ' have' : '') + (locked ? ' locked' : '') + '" data-tip="' + esc(u.fx) + (chk.err ? ' ' + esc(chk.err) + '.' : '') + '"><div class="up-h"><span class="hic">' + ico(IC[locked ? 'lock' : icon] || IC.building, 16) + '</span><h4>' + esc(u.en) + '</h4></div>' +
      '<div class="up-cost">' + (u.cost ? '<span>' + baht(u.cost) + '</span>' : '') + '<span>' + baht(u.upkeep) + '/mo</span></div><p class="small muted">' + esc(u.fx) + '</p>' +
      (have ? '<span class="pill good" data-ic="check">Installed</span>' : '<button class="btn small primary" data-act="buy" data-id="' + u.id + '"' + (chk.err ? ' disabled' : '') + '>Install</button>') + '</div>';
  }
  /* an office drawn from above and to the side: one block, two, three */
  function cube(x, y, w, hgt, c) {
    var dx = w, dy = w / 2;
    return '<polygon points="' + [x, y, x + dx, y + dy, x, y + 2 * dy, x - dx, y + dy].join(' ') + '" fill="' + c[0] + '"/><polygon points="' + [x - dx, y + dy, x, y + 2 * dy, x, y + 2 * dy + hgt, x - dx, y + dy + hgt].join(' ') + '" fill="' + c[1] + '"/><polygon points="' + [x + dx, y + dy, x, y + 2 * dy, x, y + 2 * dy + hgt, x + dx, y + dy + hgt].join(' ') + '" fill="' + c[2] + '"/>';
  }
  function isoOffice(size, on) {
    var g = ['#E5EBEA', '#9AAAAB', '#5C7376'], a = on ? ['#F5EFDA', '#D1BB71', '#B4953F'] : ['#EEF2F1', '#B9C5C5', '#7F9395'], s = '<svg class="iso" viewBox="0 0 120 100" aria-hidden="true"><ellipse cx="60" cy="88" rx="48" ry="8" fill="#D4DCDB" opacity=".7"/>';
    if (size === 0) s += cube(60, 44, 26, 18, a);
    else if (size === 1) s += cube(42, 46, 20, 20, g) + cube(76, 28, 24, 36, a);
    else s += cube(30, 50, 18, 18, g) + cube(90, 46, 18, 24, g) + cube(60, 14, 24, 54, a);
    return s + '</svg>';
  }
  function officeTab(S) {
    var l = UI.hubLoc, L = E.loc(S, l), o = L.office, cap = E.officeCap(S, l), head = E.headAt(S, l), next = D.OFFICES[o + 1], chk = next ? E.canUpgradeOffice(S, l) : null, over = head > cap;
    var brRent = (S.branch && S.branch.rent) || D.BRANCH.rent;
    var steps = D.OFFICES.map(function (x, i) {
      var c = l === 'hq' ? x.cap : Math.round(x.cap / 2), fits = D.UPGRADES.filter(function (u) { return u.loc && (u.minOffice || 0) === i; }).map(function (u) { return u.en; }), rent = l === 'hq' ? x.rent : brRent + Math.round(x.rent / 2);
      return '<div class="ostep v5' + (i === o ? ' on' : i < o ? ' done' : '') + '" data-tip="' + esc(x.en) + (fits.length ? '. Room for: ' + esc(fits.join(', ')) : '') + '">' + isoOffice(i, i === o) + '<b>' + esc(x.en.split(' ')[0]) + '</b><span class="mono">' + ico(IC.seat, 12) + c + ' desks</span><span class="mono">' + ico(IC.money, 12) + (rent ? baht(rent) + '/mo' : 'in other costs') + '</span>' +
        (i === o ? '<span class="pill good" data-ic="check">You are here</span>' : i === o + 1 ? '<button class="btn small primary" data-act="office"' + (chk.err ? ' disabled data-tip="' + esc(chk.err) + '"' : '') + '>Move · ' + baht(E.moveCost(S, l)) + '</button>' : '') + '</div>';
    }).join('');
    var office = '<div class="card office"><h3>' + esc(E.locName(S, l)) + ' <span>' + ico(IC.seat, 12) + ' ' + head + ' of ' + cap + ' desks</span></h3>' +
      '<div class="desks">' + meter(Math.min(100, head / cap * 100), over ? 'bad' : head >= cap - 1 ? 'warn' : 'good', true) + '</div>' +
      (over ? '<div class="note bad">Overcrowded by ' + (head - cap) + ': morale and task odds suffer. You cannot hire past ' + (cap + 2) + '.</div>' : '') + '<div class="osteps v5">' + steps + '</div></div>';
    var tracks = D.TRACKS.map(function (tr) {
      var list = D.UPGRADES.filter(function (u) { return u.track === tr; }), wide = !list[0].loc;
      return '<div class="track-h"><span class="hic">' + ico(IC[TRACK_IC[tr]] || IC.building, 17) + '</span>' + tr + ' <span class="th">' + (wide ? 'company-wide' : 'at ' + esc(E.locName(S, l).toLowerCase())) + '</span></div><div class="grid g4">' + list.map(function (u) { return upCard(S, u, l, TRACK_IC[tr]); }).join('') + '</div>';
    }).join('');
    return '<div class="hub-sum">' + sumChip('building', baht(E.rent(S)), 'rent a month', 'Rent for every location.') + sumChip('cpu', baht(E.upkeep(S)), 'systems a month', 'Upkeep of everything installed. The IT track ends in Automation, which completes routine tasks without a dice roll.') + '</div><div class="filters">' + locSeg(S) + '</div>' + office + tracks;
  }

""", tag='officeTab')
region('ui-hub.js', "  U.dialogs.branch = function (S, d) {", "  U.ACT.hubGo = function", """  function cityFacts(c) {
    return '<span class="cf">' + ico(IC.money, 13) + baht(c.setup) + ' to open</span><span class="cf">' + ico(IC.building, 13) + baht(c.rent) + '/mo</span><span class="cf">' + ico(IC.tag, 13) + 'deals +' + Math.round((c.market - 1) * 100) + '%</span>' +
      '<span class="cf good">' + ico(IC.buff, 13) + esc(c.perk) + '</span><span class="cf bad">' + ico(IC.warn, 13) + esc(c.drawback) + '</span>';
  }
  U.dialogs.branch = function (S, d) {
    var c = D.BRANCH.cities[d.city], chk = E.canOpenBranch(S, d.city);
    return dlg('Open a branch in ' + c.en + '?', 'สาขา' + c.th, '<div class="city-facts">' + cityFacts(c) + '</div>' +
      '<div class="tcards">' + [['userplus', 'Six seats', 'A manager, two account executives, three consultants. Interview, then hire.'], ['doc', 'Policies', 'It follows head office unless you set an exception.'], ['pin', 'Visits', 'Two blocks, about once a month, or they drift.']].map(function (x) { return '<div class="tcard">' + ico(IC[x[0]], 20) + '<b>' + x[1] + '</b><span>' + x[2] + '</span></div>'; }).join('') + '</div>' +
      (chk.err ? '<div class="note bad">' + esc(chk.err) + '</div>' : '<div class="note">You have ' + full(S.cash) + '. This cannot be undone. Expect a loss for the first two to three months.</div>'),
      '<button class="btn" data-act="closeDlg">Not now</button><button class="btn primary" data-act="branchDo"' + (chk.err ? ' disabled' : '') + '>Open the branch</button>', true);
  };
  function branchesTab(S) {
    if (!S.branch) {
      return '<div class="city-grid v5">' + D.BRANCH.cities.map(function (c, i) {
        return '<button class="city v5" data-act="branchAsk" data-v="' + i + '"><span class="city-h">' + ico(IC.pin, 22) + '<b>' + esc(c.en) + '</b><span class="th">' + esc(c.th) + '</span></span>' + cityFacts(c) + '</button>';
      }).join('') + '</div><p class="small muted">One branch in year one. Each city has its own cost, market, perk and drawback. Game values, invented.</p>';
    }
    var b = S.branch, mem = E.locPeople(S, 'br1'), seats = S.order.filter(function (id) { return S.pos[id].dept === 'br1'; }), vac = seats.filter(function (id) { return !S.pos[id].holder; }).length;
    var since = S.week - (b.lastVisit || b.opened), hp = E.headPos(S, 'br1'), bm = hp ? E.holder(S, hp.id) : null, late = since > (b.far ? 4 : 6);
    var todo = D.SKILLS.filter(function (s) { return S.practices[s.id].tier === 2 && !E.rolled(S, s.id, 'br1'); });
    var planned = S.cal.filter(function (x, i) { return x && x.t === 'visit' && i >= E.minIndex(S); }).length * 2, nExc = D.POLICIES.filter(function (p) { return E.isException(S, 'br1', p.id); }).length;
    return '<div class="hub-sum">' + sumChip('pin', esc(b.city), 'since week ' + b.opened, b.en + '. Rent ' + full(E.rentOf(S, 'br1')) + ' a month. Deals there are worth ' + Math.round(((b.market || D.BRANCH.market) - 1) * 100) + '% more.') +
      sumChip('people', mem.length + '/' + seats.length, vac ? vac + ' vacant' : 'fully staffed', vac ? 'Vacant seats: their tasks fail every week.' : 'Every seat is filled.', vac ? 'bad' : 'good') +
      sumChip('user', bm ? esc(bm.name.split(' ')[0]) : 'Vacant', 'branch manager', bm ? 'Runs the team day to day.' : 'Until filled, they all report to you.', bm ? '' : 'bad') +
      sumChip('lines', '×' + E.teamMult(S, 'br1', 'reciprocal').toFixed(2), 'teamwork', 'Cohesion ' + Math.round(E.deptCoh(S, 'br1') * 100) + ', alignment ' + Math.round(S.depts.br1.align) + '.') +
      sumChip('clock', since === 0 ? 'now' : since + ' wk', 'since your visit', 'Past ' + (b.far ? 3 : 4) + ' weeks without a visit, their trust in you fades.', late ? 'bad' : '') + '</div>' +
      (b.perk ? '<div class="city-facts"><span class="cf good">' + ico(IC.buff, 13) + esc(b.perk) + '</span><span class="cf bad">' + ico(IC.warn, 13) + esc(b.drawback) + '</span></div>' : '') +
      '<div class="ib-row">' + (planned >= 2 ? '<span class="pill good" data-ic="pin">Visit booked</span>' : '<button class="btn small primary" data-act="book" data-t="visit" data-ic="pin">Visit (double block)</button>') +
      '<button class="btn small" data-act="tab" data-tab="recruit" data-ic="userplus">Candidates</button><button class="btn small" data-act="goOrg" data-id="' + (hp ? hp.id : seats[0]) + '" data-ic="org">Chart</button>' +
      '<button class="btn small" data-act="hubGo" data-tab="policies" data-ic="doc">Policies' + (nExc ? ' · ' + nExc + ' exception' + (nExc > 1 ? 's' : '') : '') + '</button><button class="btn small" data-act="hubGo" data-tab="office" data-ic="building">Office</button></div>' +
      '<div class="card" style="margin-top:var(--gapx)"><h3>' + ico(IC.rocket, 15) + ' Practices to roll out <span>' + todo.length + '</span></h3>' + (todo.map(function (s) { return '<div class="sk-row"><span data-tip="' + esc(s.practice.fx) + '"><b>' + esc(s.practice.en) + '</b> <span class="th">' + esc(s.en) + '</span></span><button class="btn small" data-act="book" data-t="rollout" data-skill="' + s.id + '" data-loc="br1" data-ic="rocket">Roll out</button></div>'; }).join('') || '<div class="empty">Nothing waiting.</div>') + '</div>';
  }
""", tag='branches')
done()
