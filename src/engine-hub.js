/* People Ops v0.4 - simulation engine, part 3: availability, fixed calendar blocks, review period,
   benefits, office size, branch, moves and objectives. No DOM in here. */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = root.PO || require('./engine-core.js');
  var clamp = E.clamp, rnd = E.rnd, ri = E.ri, tie = E.tie, log = E.log, money = E.money, has = E.has, working = E.working, people = E.people;
  var pol = E.pol, up = E.up, ben = E.ben, loc = E.loc, locOf = E.locOf, locOfUnit = E.locOfUnit, locPeople = E.locPeople, unitOrder = E.unitOrder, addUnc = E.addUnc;

  /* ---------- availability: everyone has their own week ---------- */
  function slots(S, n) {
    var pool = [], out = []; for (var i = 0; i < 20; i++) pool.push(i);
    while (n-- > 0 && pool.length) out.push(pool.splice(Math.floor(rnd(S) * pool.length), 1)[0]);
    return out.sort(function (a, b) { return a - b; });
  }
  E.genBusy = function (S) {
    people(S).forEach(function (p) {
      var q = E.posOf(S, p), n = Math.round(1 + (p.wk.load || 0) * 3 + (q && q.isMgr ? 2 : 0));
      p.busy = slots(S, clamp(n, 2, 9));
    });
    S.cands.forEach(function (c) { c.busy = slots(S, ri(S, 6, 9)); });
  };
  var WITH_PERSON = { heads: 1, one: 1, recog: 1, coach: 1, review: 1, promo: 1, probation: 1, pay: 1, retain: 1, mediate: 1, coffee: 1 };
  E.blockPeople = function (S, b) { return b && WITH_PERSON[b.t] ? [b.pid, b.pid2].concat(b.pids || []).filter(function (x) { return x && S.people[x]; }) : []; };
  /* err = cannot go there; warn = it can, but someone has to move their own work */
  E.canPlace = function (S, b, i) {
    if (!b) return { ok: true };
    if (b.t === 'heads' && b.before != null && i >= b.before) return { err: 'The heads-up has to come before the session' };
    /* v0.5: worn down, you cannot fill every block. A move never adds one; events and policy blocks are never the ones lost. */
    if (S.usable != null && S.usable < 20 && !S._mv && !(E.CAP_FREE && E.CAP_FREE[b.t])) {
      var spC = E.spanOf(b), atC = spC === 2 ? i - (i % 2) : i, usedC = 0, addC = 0;
      for (var qC = 0; qC < 20; qC++) { if (S.cal[qC]) usedC++; else if (qC >= atC && qC < atC + spC) addC++; }
      if (addC && usedC + addC > S.usable) return { err: 'You are worn down: only ' + S.usable + ' of 20 blocks can be used this week' };
    }
    if (b.t === 'interview') {
      var c = S.cands.filter(function (x) { return x.id === b.cid; })[0];
      if (c && c.busy && c.busy.indexOf(i) >= 0) return { err: c.person.name + ' cannot make that time' };
    }
    var w = E.blockPeople(S, b).filter(function (pid) { var p = S.people[pid]; return p.busy && p.busy.indexOf(i) >= 0; }).map(function (pid) { return S.people[pid].name; });
    return w.length ? { ok: true, warn: w.join(' and ') + ' will have to move their own work' } : { ok: true };
  };
  /* slots where this block cannot or should not go: { i: 'no' | 'busy' } */
  E.slotMap = function (S, b, from) {
    var out = {}, min = E.minIndex(S), span = E.spanOf(b), i, k, c;
    if (from != null) S._mv = 1;
    for (i = 0; i < 20; i++) {
      c = S.cal[i];
      if (span === 2) {
        var ps = i - (i % 2), st = ps < min ? 'past' : 'free';
        for (k = 0; k < 2 && st === 'free'; k++) { c = S.cal[ps + k]; if (c && E.headOf(S, ps + k) !== from) st = E.fixedAt(S, ps + k) ? 'no' : 'taken'; }
        out[i] = st; continue;
      }
      if (i < min) out[i] = 'past';
      else if (c && (E.fixedAt(S, i) && !(from != null && S.cal[E.headOf(S, i)].t === 'mand' && E.spanOf(S.cal[E.headOf(S, i)]) === 1))) out[i] = 'no';
      else if (c && (c.t === 'cont' || E.spanOf(c) === 2)) out[i] = 'no';
      else { var r = E.canPlace(S, b, i); out[i] = r.err ? 'no' : r.warn ? 'busy' : (c ? 'swap' : 'free'); }
    }
    delete S._mv;
    return out;
  };
  E.moveBlock = function (S, from, to) {
    var min = E.minIndex(S); from = E.headOf(S, from);
    var a = S.cal[from]; if (!a) return { err: 'Nothing to move' };
    var sa = E.spanOf(a); if (sa === 2) to = to - (to % 2);
    if (from === to) return { ok: true };
    if (from < min || to < min || to > 19 || to < 0) return { err: 'That time has already passed' };
    if (a.t === 'event') return { err: 'Events have a fixed time' };
    var heads = [];
    for (var k = 0; k < sa; k++) { if (!S.cal[to + k]) continue; var hd = E.headOf(S, to + k); if (hd !== from && heads.indexOf(hd) < 0) heads.push(hd); }
    var b = null;
    if (sa === 2) { if (heads.length) return { err: 'A double block needs two free blocks in the same half of the day' }; }
    else if (heads.length) {
      b = S.cal[heads[0]];
      if (b.t === 'event') return { err: 'Events have a fixed time' };
      if (E.spanOf(b) === 2 || heads[0] !== to) return { err: 'That is a double block. Move it first.' };
    }
    S._mv = 1; var c1 = E.canPlace(S, a, to), c2 = b ? E.canPlace(S, b, from) : null; delete S._mv;
    if (c1.err) return c1; if (c2 && c2.err) return c2;
    E.rawClear(S, from); E.rawSet(S, to, a); if (b) S.cal[from] = b;
    if (S.phase === 'run') { if (a.pid || a.pids) a.short = true; if (b && (b.pid || b.pids)) b.short = true; }
    return { ok: true, warn: c1.warn };
  };

  /* ---------- review period ---------- */
  E.windows = function (S, l) {
    return pol(S, l || 'hq', 'checkins') === 4 ? [[11, 13], [24, 26], [37, 39], [50, 52]] : [[24, 26], [50, 52]];
  };
  E.inWindow = function (S, l) { return E.windows(S, l).some(function (w) { return S.week >= w[0] && S.week <= w[1]; }); };
  E.nextWindow = function (S, l) {
    var ws = E.windows(S, l);
    for (var i = 0; i < ws.length; i++) if (S.week <= ws[i][1]) return ws[i];
    return null;
  };

  /* ---------- fixed blocks: a policy or practice you enforce takes its time whether you like it or not ---------- */
  var MAND = {
    comms: { en: 'Weekly company update', src: 'policy', pref: 2 },
    opendoor: { en: 'Open-door hour', src: 'policy', pref: 14 },
    townhallm: { en: 'Monthly town hall', src: 'policy', pref: 10 },
    checkins: { en: 'Check-ins with your direct reports', src: 'policy', pref: 6 },
    skip: { en: 'Skip-level 1:1', src: 'practice', pref: 17 },
    stratq: { en: 'Quarterly strategy review', src: 'practice', pref: 18 }
  };
  E.mandList = function (S) {
    var out = [];
    E.locIds(S).forEach(function (l) {
      /* a branch adds a fixed block of its own only where it holds an exception: what it shares with head office is one block, not two */
      if (l !== 'hq' && !['comms', 'opendoor', 'townhallm', 'checkins'].some(function (k) { return E.isException(S, l, k); })) return;
      if (pol(S, l, 'comms') && (l === 'hq' || E.isException(S, l, 'comms'))) out.push({ id: 'comms', loc: l, n: 1 });
      if (pol(S, l, 'opendoor') && (l === 'hq' || E.isException(S, l, 'opendoor'))) out.push({ id: 'opendoor', loc: l, n: 1 });
      if (pol(S, l, 'townhallm') && (l === 'hq' || E.isException(S, l, 'townhallm')) && S.week % 4 === 2) out.push({ id: 'townhallm', loc: l, n: 1 });
      if (pol(S, l, 'checkins') && (l === 'hq' || E.isException(S, l, 'checkins')) && E.windows(S, l).some(function (w) { return w[0] === S.week; })) out.push({ id: 'checkins', loc: l, n: 1 });
    });
    if (S.practices.int.tier >= 2 && S.week % 2 === 0) out.push({ id: 'skip', loc: 'hq', n: 1 });
    if (S.practices.str.tier >= 2 && S.week % 13 === 0) out.push({ id: 'stratq', loc: 'hq', n: 1 });
    return out;
  };
  E.mandLabel = function (S, b) { return (MAND[b.id] ? MAND[b.id].en : 'Fixed block') + (b.loc && b.loc !== 'hq' && S.branch ? ' · ' + S.branch.city : ''); };
  E.mandSource = function (b) { return MAND[b.id] ? MAND[b.id].src : 'policy'; };
  function okSlot(S, i, span, displace) {
    if (span === 2 && i % 2) return false;
    for (var j = 0; j < span; j++) { if (!S.cal[i + j]) continue; if (!displace || E.fixedAt(S, i + j)) return false; }
    return true;
  }
  function pickSlot(S, pref, min, span, displace) {
    var i;
    for (i = Math.max(pref, min); i < 20; i++) if (okSlot(S, i, span, displace)) return i;
    for (i = min; i < Math.max(pref, min); i++) if (okSlot(S, i, span, displace)) return i;
    return -1;
  }
  E.placeMand = function (S) {
    if (!S.cal || !S.cal.length) return;
    var min = E.minIndex(S), done = (S.wk && S.wk.mand) || {}, displaced = [], i;
    for (i = min; i < 20; i++) if (S.cal[i] && S.cal[i].t === 'mand') E.rawClear(S, i);
    E.mandList(S).forEach(function (m) {
      var key = m.id + ':' + m.loc, b = { t: 'mand', id: m.id, loc: m.loc }, span = E.spanOf(b), need = m.n - (done[key] || 0);
      var pref = MAND[m.id].pref + (m.loc === 'hq' ? 0 : span === 2 ? 2 : 1);
      for (var k = 0; k < need; k++) {
        var at = pickSlot(S, pref, min, span, false); if (at < 0) at = pickSlot(S, pref, min, span, true); if (at < 0) return;
        for (var j = 0; j < span; j++) if (S.cal[at + j]) displaced.push(E.rawClear(S, at + j));
        E.rawSet(S, at, { t: 'mand', id: m.id, loc: m.loc });
      }
    });
    displaced.forEach(function (b) { if (b) E.putFree(S, b, min); });
  };
  function share(S, l) { var all = people(S).length; return all ? locPeople(S, l).length / all : 0; }
  E.applyMand = function (S, b) {
    var key = b.id + ':' + b.loc, l = b.loc || 'hq', here = locPeople(S, l), c = E.me(S), comF = (.7 + .1 * E.sk(c, 'com')) * (c.stress > 75 ? .85 : 1);
    S.wk.mand[key] = (S.wk.mand[key] || 0) + 1;
    var n = S.wk.mand[key], where = l === 'hq' ? '' : ' at ' + E.locName(S, l);
    switch (b.id) {
      case 'comms': addUnc(S, -1.2 * share(S, l)); E.talk(S, { all: true, light: true, via: 'the weekly update' }); break;
      case 'opendoor':
        here.forEach(function (p) { p.trustCeo = clamp(p.trustCeo + .5, 0, 100); });
        if (here.length && rnd(S) < .3) {
          var p1 = here[Math.floor(rnd(S) * here.length)], out = E.reveal(S, p1, 1); p1.k = clamp(p1.k + .08, 0, 1); p1.trustCeo = clamp(p1.trustCeo + 3, 0, 100);
          log(S, 'people', p1.name + ' drops in at your open-door hour' + where + '.' + (out.length ? ' You learn: ' + E.revealText(p1, out) + '.' : ''));
          E.sawLoad(S, p1); E.talk(S, { p: p1, via: 'your open-door hour' });
        }
        break;
      case 'townhallm':
        if (n === 1) {
          addUnc(S, -15 * share(S, l) * (E.tierOf(S, 'com') >= 2 ? 1.3 : 1));
          unitOrder(S).forEach(function (d) { if (locOfUnit(S, d) === l) S.depts[d].align = clamp(S.depts[d].align + 4 * comF, 0, 100); });
          here.forEach(function (p) { p.morale = clamp(p.morale + 1, 0, 100); });
          if (l === 'hq') S.lastTownhall = S.week;
          log(S, 'good', 'Monthly town hall held' + where + ': people know where the company is going.');
          here.forEach(function (p) { if (rnd(S) < .5) E.sawLoad(S, p); }); E.talk(S, { all: true, via: 'the town hall' });
        }
        break;
      case 'checkins':
        if (n === 1) {
          here.forEach(function (p) { if (E.isMe(S, E.mgrOf(S, p))) { p.trustCeo = clamp(p.trustCeo + 3, 0, 100); p.morale = clamp(p.morale + 1.5, 0, 100); p.observed = true; } });
          unitOrder(S).forEach(function (d) { if (locOfUnit(S, d) === l) S.depts[d].align = clamp(S.depts[d].align + 1.5, 0, 100); });
          log(S, 'people', 'Performance check-ins held with your direct reports' + where + '. The review period is open: reviews and promotions raise no eyebrows now.');
          here.forEach(function (p) { if (E.isMe(S, E.mgrOf(S, p))) E.sawLoad(S, p); }); E.talk(S, { all: true, via: 'the check-ins' });
        }
        break;
      case 'skip':
        var pool = people(S).filter(function (p) { return working(p) && !E.isMe(S, E.mgrOf(S, p)); });
        if (pool.length) {
          var p2 = pool[Math.floor(rnd(S) * pool.length)], out2 = E.reveal(S, p2, 1);
          p2.trustCeo = clamp(p2.trustCeo + 5, 0, 100); p2.k = clamp(p2.k + .12, 0, 1); p2.observed = true;
          log(S, 'people', 'Skip-level 1:1 with ' + p2.name + '.' + (out2.length ? ' You learn: ' + E.revealText(p2, out2) + '.' : ''));
          E.sawLoad(S, p2); E.talk(S, { p: p2, via: 'your skip-level 1:1 with ' + p2.name });
        }
        break;
      case 'stratq':
        if (n === 1) {
          S.meters.strategy = clamp(S.meters.strategy + 6, 0, 100);
          unitOrder(S).forEach(function (d) { S.depts[d].align = clamp(S.depts[d].align + 1.5, 0, 100); });
          log(S, 'good', 'Quarterly strategy review held: every team hears the same direction.');
          E.diagTick(S, .2, c); E.talk(S, { all: true, via: 'the strategy review' });
        }
        break;
    }
  };
  /* at week end: a fixed block that did not happen is noticed */
  E.checkMand = function (S) {
    E.mandList(S).forEach(function (m) {
      var held = S.wk.mand[m.id + ':' + m.loc] || 0; if (held >= m.n) return;
      var where = m.loc === 'hq' ? '' : ' at ' + E.locName(S, m.loc), here = locPeople(S, m.loc);
      if (m.id === 'comms') { addUnc(S, 2); log(S, 'bad', 'The weekly update' + where + ' did not happen: people notice the silence.'); }
      else if (m.id === 'opendoor') { here.forEach(function (p) { p.trustCeo = clamp(p.trustCeo - .6, 0, 100); }); log(S, 'info', 'Your open-door hour' + where + ' was cancelled this week.'); }
      else if (m.id === 'townhallm') { addUnc(S, 3); log(S, 'bad', 'The monthly town hall' + where + ' did not happen.'); }
      else if (m.id === 'checkins') { unitOrder(S).forEach(function (d) { if (locOfUnit(S, d) === m.loc) S.depts[d].align = clamp(S.depts[d].align - 1, 0, 100); }); log(S, 'bad', 'The check-ins' + where + ' were skipped: your managers take the hint that reviews do not matter.'); }
      else log(S, 'info', MAND[m.id].en + ' did not happen this week.');
    });
  };
  /* share of people who actually got the weekly update this week */
  E.commsShare = function (S) {
    var t = 0;
    E.locIds(S).forEach(function (l) { if (pol(S, l, 'comms') && S.wk.mand && S.wk.mand['comms:' + l]) t += share(S, l); });
    return t;
  };

  /* ---------- learning ---------- */
  E.courseCost = function (S, how) {
    var L = D.LEARN[how]; if (!L || !L.cost) return 0;
    var c = L.cost * (1 - ([0, .15, .3][ben(S, 'training')] || 0));
    if (how === 'onsite' && up(S, 'trainroom', 'hq')) c *= .75;
    return Math.round(c / 500) * 500;
  };

  /* ---------- benefits ---------- */
  E.benefitCost = function (S) {
    var n = people(S).length, pay = E.payroll(S), t = 0;
    D.BENEFITS.forEach(function (b) { var L = b.levels[ben(S, b.id)] || b.levels[0]; t += (L.head || 0) * n + (L.pct || 0) * pay; });
    return Math.round(t);
  };
  E.benefitCostOf = function (S, id, lvl) {
    var b = D.BENEFIT[id], L = b.levels[lvl] || b.levels[0];
    return Math.round((L.head || 0) * people(S).length + (L.pct || 0) * E.payroll(S));
  };
  E.setBenefit = function (S, id, lvl) {
    var b = D.BENEFIT[id], old = ben(S, id); if (!b || lvl === old || !b.levels[lvl]) return { err: 'No change' };
    S.benefits[id] = lvl; var d = lvl - old;
    people(S).forEach(function (p) {
      /* a benefit taken away hurts about twice as much as one given */
      var m = d > 0 ? 1.5 * d : 3 * d;
      p.morale = clamp(p.morale + m, 0, 100); p.glow += m; if (d < 0) p.trustCeo = clamp(p.trustCeo + 2 * d, 0, 100);
    });
    if (d < 0) addUnc(S, 3 * -d);
    log(S, d > 0 ? 'money' : 'bad', b.en + (d > 0 ? ' raised to ' : ' cut to ') + b.levels[lvl].en + ': now ' + money(E.benefitCostOf(S, id, lvl)) + ' a month.' + (d < 0 ? ' People take it personally.' : ''));
    return { ok: true };
  };

  /* ---------- office size ---------- */
  E.officeCap = function (S, l) { var o = D.OFFICES[loc(S, l).office] || D.OFFICES[0]; return l === 'hq' || !l ? o.cap : Math.round(o.cap / 2); };
  E.headAt = function (S, l) { return locPeople(S, l || 'hq').length + (!l || l === 'hq' ? 1 : 0); };
  E.crowding = function (S, l) { return Math.max(0, E.headAt(S, l) - E.officeCap(S, l)); };
  E.rentOf = function (S, l) { var o = D.OFFICES[loc(S, l).office] || D.OFFICES[0]; return l === 'hq' || !l ? o.rent : ((S.branch && S.branch.rent) || D.BRANCH.rent) + Math.round(o.rent / 2); };
  E.rent = function (S) { var t = 0; E.locIds(S).forEach(function (l) { t += E.rentOf(S, l); }); return t; };
  E.moveCost = function (S, l) { var o = D.OFFICES[loc(S, l).office + 1]; return o ? (l === 'hq' ? o.move : Math.round(o.move / 2)) : 0; };
  E.canUpgradeOffice = function (S, l) {
    var L = loc(S, l); if (!D.OFFICES[L.office + 1]) return { err: 'Already the largest office' };
    var on13 = E.ordered13 ? E.ordered13(S, 'office', null, l || 'hq') : null; if (on13) return { err: 'The move is booked for week ' + on13.ready };
    if (S.cash < E.moveCost(S, l)) return { err: 'Not enough cash' };
    return { ok: true };
  };
  E.upgradeOffice = function (S, l) {
    l = l || 'hq'; var chk = E.canUpgradeOffice(S, l); if (chk.err) return chk;
    var L = loc(S, l), cost = E.moveCost(S, l); S.cash -= cost; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + cost;
    /* v0.13 lead times: the move is paid on signing and happens in the ready week; the bigger rent starts then */
    var lead = E.leadOf13 ? E.leadOf13(S, 'office', L.office + 1) : 0;
    if (lead > 0) {
      E.order13(S, { k: 'office', l: l, to: L.office + 1, w: S.week, ready: S.week + lead, cost: cost });
      log(S, 'money', 'You sign for a ' + D.OFFICES[L.office + 1].en.toLowerCase() + (l !== 'hq' ? ' at ' + E.locName(S, l) : '') + ' (' + money(cost) + ' to move). The move is in week ' + (S.week + lead) + '; the new rent starts then.');
      return { ok: true, ready: S.week + lead };
    }
    return E.moveOffice13(S, l, cost);
  };
  E.moveOffice13 = function (S, l, cost) {
    l = l || 'hq'; var L = loc(S, l); L.office++;
    locPeople(S, l).forEach(function (p) {
      var m = has(p, 'stickler') || has(p, 'worrier') ? -1 : 2;
      p.morale = clamp(p.morale + m, 0, 100); p.glow += m;
    });
    addUnc(S, 2);
    log(S, 'money', E.locName(S, l) + ' moves to a ' + D.OFFICES[L.office].en.toLowerCase() + ': room for ' + E.officeCap(S, l) + ' people (' + money(cost) + ' to move, rent now ' + money(E.rentOf(S, l)) + ' a month).');
    return { ok: true };
  };

  /* ---------- branch ---------- */
  E.canOpenBranch = function (S, cityIdx) {
    if (S.branch) return { err: 'You already run a branch. One is enough for year one.' };
    var on13 = E.ordered13 ? E.ordered13(S, 'branch') : null; if (on13) return { err: 'A branch is being set up: it opens in week ' + on13.ready };
    var cheapest = Math.min.apply(null, D.BRANCH.cities.map(function (x) { return x.setup; })), cost = cityIdx == null ? cheapest : (D.BRANCH.cities[cityIdx] || D.BRANCH.cities[0]).setup;
    if (S.cash < cost) return { err: 'Not enough cash: opening costs ' + money(cost) };
    return { ok: true };
  };
  E.openBranch = function (S, cityIdx) {
    var chk = E.canOpenBranch(S, cityIdx || 0); if (chk.err) return chk;
    var c = D.BRANCH.cities[cityIdx] || D.BRANCH.cities[0];
    S.cash -= c.setup; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + c.setup;
    /* v0.13 lead times: the set-up is paid now; the branch, its seats and its rent start in the ready week */
    var lead = E.leadOf13 ? E.leadOf13(S, 'branch') : 0;
    if (lead > 0) {
      E.order13(S, { k: 'branch', city: cityIdx || 0, w: S.week, ready: S.week + lead, cost: c.setup });
      log(S, 'event', 'You start setting up a branch in ' + c.en + ' (' + money(c.setup) + '). It opens in week ' + (S.week + lead) + '; rent of ' + money(c.rent) + ' a month starts then.');
      return { ok: true, ready: S.week + lead };
    }
    return E.openBranchNow13(S, cityIdx);
  };
  E.openBranchNow13 = function (S, cityIdx) {
    var c = D.BRANCH.cities[cityIdx] || D.BRANCH.cities[0];
    S.branch = { id: 'br1', city: c.en, en: c.en + ' branch', th: 'สาขา' + c.th, color: '#7A5C8E', tint: '#F2EDF5', opened: S.week, lastVisit: S.week,
      rent: c.rent, market: c.market, pay: c.pay, pool: c.pool, far: c.far, perk: c.perk, drawback: c.drawback };
    S.depts.br1 = { align: 50 };
    S.locs.br1 = { office: 0, pol: {}, set: {}, up: {}, roll: {} };
    var mgrKey = null;
    D.BRANCH.seats.forEach(function (row, i) {
      var key = 'b' + (++S.seq), q = E.makePosition(S, key, row[0], row[1] == null ? 'ceo' : mgrKey);
      q.dept = 'br1'; if (i === 0) mgrKey = key;
      E.genCandidates(S, key);
    });
    E.genBusy(S); addUnc(S, 4);
    log(S, 'event', 'Your branch in ' + c.en + ' is open (' + money(c.setup) + ' paid, ' + money(c.rent) + ' a month in rent from now). Six seats to fill, and your practices to roll out there. It follows head office policies unless you set an exception.');
    return { ok: true };
  };

  /* ---------- how a person takes being moved: it depends on who they are and whom they leave ---------- */
  E.moveMood = function (S, p, o) {
    if (!working(p) || E.isMe(S, p)) return null;
    var m = 0, st = 0, why = [];
    if (has(p, 'stickler')) { m -= 4; why.push('dislikes change'); }
    if (has(p, 'worrier')) { m -= 3; st += 5; why.push('worries what it means'); }
    if (has(p, 'restless')) { m += 3; why.push('welcomes a change'); }
    if (has(p, 'gogetter')) m += 2;
    if (has(p, 'private')) m -= 1;
    if (!has(p, 'easygoing') && !has(p, 'calm') && !has(p, 'restless')) m -= 1;
    if (o.oldMgr && !E.isMe(S, o.oldMgr) && o.newMgr && o.oldMgr.id !== o.newMgr.id) {
      var t0 = tie(S, p.id, o.oldMgr.id);
      if (t0 > 20) { m -= 3; why.push('was close to ' + o.oldMgr.name); } else if (t0 < -20) { m += 3; why.push('is glad to leave ' + o.oldMgr.name); }
    }
    if (o.newMgr && !E.isMe(S, o.newMgr) && (!o.oldMgr || o.oldMgr.id !== o.newMgr.id)) {
      var t1 = tie(S, p.id, o.newMgr.id);
      if (t1 > 20) { m += 3; why.push('gets on with ' + o.newMgr.name); } else if (t1 < -20) { m -= 5; st += 4; why.push('does not get on with ' + o.newMgr.name); }
    }
    if (o.oldDept !== o.newDept) {
      var fr = 0; E.deptMembers(S, o.oldDept).forEach(function (x) { if (x.id !== p.id && tie(S, p.id, x.id) > 20) fr++; });
      if (fr) { m -= Math.min(4, fr); why.push('leaves ' + fr + ' friend' + (fr > 1 ? 's' : '') + ' behind'); }
      if (!o.promoted) p.ramp = Math.max(p.ramp || 0, 2);
    }
    if (o.reloc) {
      if (has(p, 'restless') || has(p, 'gogetter')) { m += 1; why.push('takes the relocation as a chance'); }
      else { m -= 6; st += 4; p.flight = (p.flight || 0) + .02; why.push('has to relocate'); }
    }
    if (o.promoted) m += 2;
    if (o.light) { m *= .5; st *= .5; }
    p.morale = clamp(p.morale + m * .6, 0, 100); p.glow += m * .6; p.stress = clamp(p.stress + st, 0, 100);
    var text = '';
    if (m <= -3) text = p.name + ' takes the move badly' + (why.length ? ' (' + why.slice(0, 2).join(', ') + ').' : '.');
    else if (m >= 3) text = p.name + ' is pleased with the move' + (why.length ? ' (' + why.slice(0, 2).join(', ') + ').' : '.');
    return { d: Math.round(m * 10) / 10, why: why, text: text };
  };
  /* a preview for the screen: what would this person feel, without changing anything */
  E.moveHint = function (S, p, newMgr) {
    if (!p || !working(p)) return '';
    var bits = [];
    if (has(p, 'stickler') && p.seen.indexOf('stickler') >= 0) bits.push('dislikes change');
    if (has(p, 'worrier') && p.seen.indexOf('worrier') >= 0) bits.push('will worry');
    if (has(p, 'restless') && p.seen.indexOf('restless') >= 0) bits.push('likes change');
    if (newMgr && !E.isMe(S, newMgr) && p.k >= .4) { var t = tie(S, p.id, newMgr.id); if (t > 20) bits.push('gets on with ' + newMgr.name); if (t < -20) bits.push('clashes with ' + newMgr.name); }
    return bits.join(', ');
  };

  /* ---------- objective: chosen at the start, judged at the end of the year ---------- */
  E.setObjective = function (S, id) { if (D.OBJECTIVE[id]) { S.objective = id; log(S, 'info', 'Your objective' + (S.len === 12 ? ' for the twelve weeks: ' : ' for the year: ') + D.OBJECTIVE[id].en + '. ' + D.OBJECTIVE[id].desc); } };
  E.objective = function (S) {
    var o = D.OBJECTIVE[S.objective]; if (!o) return null;
    var sum = E.summary(S), pct = 0, met = false, lines = [];
    if (o.id === 'revenue') {
      var best = S.bestMonth || 0; pct = best / o.goal; met = best >= o.goal;
      lines.push(['Best month so far', money(best) + ' of ' + money(o.goal), met]);
    } else if (o.id === 'cash') {
      pct = S.cash / o.goal; met = S.cash >= o.goal;
      lines.push(['Cash', money(S.cash) + ' of ' + money(o.goal), met]);
    } else if (o.id === 'people') {
      var a = sum.head >= o.goal, b = sum.morale >= 60; pct = Math.min(1, sum.head / o.goal) * .7 + Math.min(1, sum.morale / 60) * .3; met = a && b;
      lines.push(['People', sum.head + ' of ' + o.goal, a]); lines.push(['Average morale', Math.round(sum.morale) + ' of 60', b]);
    } else if (o.id === 'culture') {
      var c1 = sum.align >= o.goal, c2 = sum.coh >= o.goal, c3 = S.left <= 2;
      pct = (Math.min(1, sum.align / o.goal) + Math.min(1, sum.coh / o.goal)) / 2 * (c3 ? 1 : .7); met = c1 && c2 && c3;
      lines.push(['Alignment', Math.round(sum.align) + ' of ' + o.goal, c1]); lines.push(['Cohesion', Math.round(sum.coh) + ' of ' + o.goal, c2]); lines.push(['People lost', S.left + ' (limit 2)', c3]);
    } else if (o.id === 'branch') {
      var n = S.branch ? locPeople(S, S.branch.id).length : 0, d1 = !!S.branch, d2 = n >= o.goal, d3 = S.cash >= 2000000;
      pct = (d1 ? .3 : 0) + Math.min(1, n / o.goal) * .5 + (d3 ? .2 : Math.max(0, S.cash / 2000000) * .2); met = d1 && d2 && d3;
      lines.push(['Branch open', d1 ? S.branch.en : 'Not yet', d1]); lines.push(['People at the branch', n + ' of ' + o.goal, d2]); lines.push(['Cash', money(S.cash) + ' of ' + money(2000000), d3]);
    }
    return { id: o.id, en: o.en, th: o.th, desc: o.desc, pct: clamp(pct, 0, 1), met: met, lines: lines, final: !!S.over };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
