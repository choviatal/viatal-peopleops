/* People Ops v0.6 - simulation engine, part 7: the v0.6 rules. No DOM in here.
   Each block below is one of the fourteen v0.6 notes (see V06-PROGRESS.md). */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = root.PO || require('./engine-core.js');
  var clamp = E.clamp, rnd = E.rnd, log = E.log, has = E.has, sk = E.sk, working = E.working, people = E.people, money = E.money;
  var posOf = E.posOf, mgrOf = E.mgrOf, deptMembers = E.deptMembers, addUnc = E.addUnc, locOf = E.locOf, holder = E.holder;
  function ceo(S) { return E.me(S); }
  function bump(p, k, v) { p[k] = clamp(p[k] + v, 0, 100); }
  function first(n) { return String(n).split(' ')[0]; }
  function pct(x) { return Math.round(x * 100) + '%'; }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------- Note 1: a prepare block counts from the moment you book it ---------- */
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

  /* ---------- Note 7: you checked the pay run yourself, so it is approved at the end of that week ---------- */
  E.payAuto = function (S) {
    var pr = S.payrun; if (!pr || pr.approved || !pr.checked) return false;
    var r = E.payApprove(S); if (!r.ok) return false;
    pr.auto = true;
    var last = S.feed[S.feed.length - 1];
    if (last && /^You approved payroll/.test(last.x)) last.x = 'Payroll for month ' + pr.month + ' is approved on your line-by-line check' + (r.fixed ? ': Finance fixes ' + r.fixed + ' gap' + (r.fixed === 1 ? '' : 's') + ' first.' : '.');
    return true;
  };
  var endWeek7 = E.endWeek;
  E.endWeek = function (S) { E.payAuto(S); return endWeek7(S); };

  /* ---------- Note 10: the chance of a big event, in words ---------- */
  var ODDS_WORDS = [[.3, 'Long shot', 'bad'], [.45, 'Uncertain', 'warn'], [.6, 'Even', 'warn'], [.78, 'Good chance', 'good'], [2, 'Strong', 'good']];
  E.oddsWord = function (p) { for (var i = 0; i < ODDS_WORDS.length; i++) if (p < ODDS_WORDS[i][0]) return { n: i + 1, word: ODDS_WORDS[i][1], cls: ODDS_WORDS[i][2] }; return { n: 5, word: 'Strong', cls: 'good' }; };
  /* what you can see: one word, or two when you do not know the people well enough to tell */
  E.oddsSeen = function (o) { var a = E.oddsWord(o.lo), b = E.oddsWord(o.hi); return { lo: a, hi: b, text: a.n === b.n ? a.word : a.word + ' to ' + b.word.toLowerCase() }; };
  /* how much one person or one circumstance moves it: -2 .. 2 */
  E.oddsArrow = function (d) { return d > .08 ? 2 : d > .02 ? 1 : d < -.08 ? -2 : d < -.02 ? -1 : 0; };

  /* ---------- Note 13: coffee chats up to 8; a heads-up needs a free block before the session ---------- */
  E.COFFEE_MAX = 8;
  /* above four people there is less of you for each of them: 1 at four, .6 at eight */
  E.coffeeShare = function (n) { return 1 - .1 * Math.max(0, n - 4); };
  E.coffeeReveal = function (n, withMgr) { return (withMgr ? .1 : .35) * (n > 4 ? (.35 - .0375 * (n - 4)) / .35 : 1); };
  E.freeBefore = function (S, i) { for (var j = E.minIndex(S); j < i; j++) if (!S.cal[j]) return true; return false; };

  /* ---------- Note 5: any booking can repeat: every day, every week, every 2 weeks ---------- */
  /* one-offs: decisions, people's own requests, events and fixed meetings */
  var NO_REPEAT = { interview: 1, probation: 1, pay: 1, retain: 1, mediate: 1, grieve: 1, union: 1, prep: 1, diag: 1, mand: 1, event: 1, fix: 1, paycheck: 1, heads: 1, cont: 1, recog: 1, review: 1, promo: 1 };
  E.canRepeat = function (b) { return !!b && !NO_REPEAT[b.t]; };
  E.EVERY = { d: 'Every day', 1: 'Every week', 2: 'Every 2 weeks' };
  function sig(b) { return [b.t, b.pid || '', b.task || '', b.dept || '', b.skill || '', b.how || '', b.loc || '', (b.pids || []).slice().sort().join('+')].join('|'); }
  E.blockSig = sig;
  function clean(b) { var c = copy(b); delete c.series; delete c.span; delete c.rep; delete c.short; delete c.done; if (c.topic && c.topic.k !== 'dash' && c.topic.k !== 'grow') delete c.topic; return c; }
  E.repeatOf = function (S, b) { return b && b.rep ? (S.reps || []).filter(function (r) { return r.id === b.rep; })[0] || null : null; };
  /* how a block repeats now: 0 (once), 'd', 1 or 2 */
  E.repeatEvery = function (S, b) {
    if (!b) return 0;
    var sr = b.series ? (S.series || []).filter(function (x) { return x.id === b.series; })[0] : null; if (sr) return sr.every;
    var r = E.repeatOf(S, b); return r ? r.every : 0;
  };
  E.stopRepeat = function (S, id) { S.reps = (S.reps || []).filter(function (r) { return r.id !== id; }); S.cal.forEach(function (c) { if (c && c.rep === id) delete c.rep; }); };
  E.stopRepeatAt = function (S, at) {
    var b = S.cal[E.headOf(S, at)]; if (!b) return;
    if (b.series) E.stopSeries(S, b.series);
    if (b.rep) E.stopRepeat(S, b.rep);
  };
  /* the permanent reasons a repeat ends: the person left, the practice is learned, the team or branch is gone */
  function ended(S, b) {
    var gone = function (id) { var p = S.people[id]; return !p || p.status === 'gone'; };
    if (b.pid && gone(b.pid)) return (S.people[b.pid] ? S.people[b.pid].name : 'They') + ' left';
    if (b.t === 'coffee' && (b.pids || []).filter(function (id) { return !gone(id); }).length < 2) return 'fewer than two of the group are still here';
    if (b.t === 'learn' && S.practices[b.skill].tier >= 2) return D.SKILL[b.skill].practice.en + ' is learned';
    if (b.t === 'embed' && S.practices[b.skill].tier >= 3) return D.SKILL[b.skill].practice.en + ' is embedded';
    if (b.t === 'walk' && b.dept !== 'all' && !S.depts[b.dept]) return 'that team is gone';
    if ((b.t === 'visit' || b.t === 'rollout') && !S.branch) return 'there is no branch';
    if (b.t === 'rollout' && E.rolled(S, b.skill, b.loc)) return 'it is rolled out';
    return '';
  }
  /* put one copy in [lo, hi): first the wanted block, then any free one after it, wrapping round */
  function placeOne(S, r, want, lo, hi) {
    var b = copy(r.b); b.rep = r.id; var s = sig(b), i, k, j, n = hi - lo;
    for (i = lo; i < hi; i++) { var c = S.cal[i]; if (c && c.t !== 'cont' && (!c.rep || c.rep === r.id) && !c.series && sig(c) === s) { c.rep = r.id; return i; } }
    if (!E.validBlock(S, b)) return -2;
    var map = E.slotMap(S, b);
    for (var pass = 0; pass < 2; pass++) for (k = 0; k < n; k++) {
      j = lo + (want - lo + k + n) % n;
      if (map[j] !== (pass ? 'busy' : 'free') || S.cal[j] || E.canPlace(S, b, j).err) continue;
      if (E.setBlock(S, j, b)) return j;
    }
    return -1;
  }
  /* days: which days of this week to fill (all five, or from a given day on) */
  function placeRep(S, r, fromDay) {
    var label = E.describeBlock(S, r.b).label, miss = 0, put = 0;
    if (r.every === 'd') {
      for (var d = fromDay || 0; d < 5; d++) { var at = placeOne(S, r, d * 4 + (r.slot % 4), d * 4, d * 4 + 4); if (at >= 0) put++; else if (d * 4 + 3 >= E.minIndex(S)) miss++; }
    } else { var a1 = placeOne(S, r, r.slot, 0, 20); if (a1 >= 0) put++; else miss++; }
    if (miss && !fromDay) log(S, 'info', 'No room this week for ' + label + (r.every === 'd' ? ' on ' + miss + ' day' + (miss > 1 ? 's' : '') : '') + '.', { ic: D.BLOCK_IC[r.b.t] || 'cal' });
    return put;
  };
  E.placeRepeats = function (S) {
    (S.reps || []).slice().forEach(function (r) {
      if (r.b.t === 'coffee') r.b.pids = (r.b.pids || []).filter(function (id) { return S.people[id] && S.people[id].status !== 'gone'; });
      var why = ended(S, r.b);
      if (why) { E.stopRepeat(S, r.id); log(S, 'info', E.describeBlock(S, r.b).label + ' no longer repeats: ' + why + '.', { ic: D.BLOCK_IC[r.b.t] || 'cal' }); return; }
      if (r.every !== 'd' && (S.week - r.from) % r.every !== 0) return;
      placeRep(S, r, 0);
    });
  };
  /* set how the block at `at` repeats. A 1:1 every week or every 2 weeks stays a series (it keeps its topic). */
  E.addRepeat = function (S, at, every) {
    var hd = E.headOf(S, at), b = S.cal[hd];
    if (!b || !E.canRepeat(b)) return { err: 'This kind of block cannot repeat' };
    every = every === 'd' ? 'd' : every === 2 ? 2 : 1;
    E.stopRepeatAt(S, hd);
    if (b.t === 'one' && every !== 'd') { var sr = E.addSeries(S, b.pid, every, hd, b.topic || null); b.series = sr.id; return { ok: true, series: sr, more: 0 }; }
    S.reps = S.reps || [];
    var r = { id: 'r' + (++S.seq), b: clean(b), every: every, slot: hd, from: S.week };
    S.reps.push(r); b.rep = r.id;
    /* every day starts now: the rest of this week fills straight away */
    var more = every === 'd' ? placeRep(S, r, Math.floor(hd / 4) + 1) : 0;
    return { ok: true, rep: r, more: more };
  };
  var planMore5 = E.planMore;
  E.planMore = function (S) { planMore5(S); E.placeRepeats(S); };

  /* ---------- Note 12: presets that fill the week in one go, spread across the days ---------- */
  function dayLoad(S, d) { var n = 0; for (var k = 0; k < 4; k++) if (S.cal[d * 4 + k]) n++; return n; }
  /* the emptiest day first; within a day the first free block, where the people involved are free if possible */
  function spreadPut(S, b) {
    var min = E.minIndex(S), map = E.slotMap(S, b);
    for (var pass = 0; pass < 2; pass++) {
      var best = -1, bestN = 99;
      for (var d = 0; d < 5; d++) {
        var n = dayLoad(S, d);
        for (var k = 0; k < 4; k++) { var i = d * 4 + k; if (i < min || S.cal[i] || map[i] !== (pass ? 'busy' : 'free') || E.canPlace(S, b, i).err) continue; if (n < bestN) { bestN = n; best = i; } break; }
      }
      if (best >= 0 && E.setBlock(S, best, b)) return best;
    }
    return -1;
  }
  E.PRESETS = {
    ones: { title: '1:1 with all your direct reports', short: '1:1 with all my team', ic: 'one' },
    walks: { title: 'Walk the floor in every team', short: 'Walk every team', ic: 'walk' },
    own: { title: 'Your own work at its minimum', short: 'Own work at minimum', ic: 'brief' }
  };
  /* what a preset would book now, and who or what it leaves out (and why) */
  E.presetPlan = function (S, kind, opt) {
    opt = opt || {}; var out = [], skip = [];
    if (kind === 'ones') E.directReports(S).forEach(function (p) {
      if (!working(p)) { skip.push({ label: p.name, why: 'off this week' }); return; }
      if (S.cal.some(function (c) { return c && c.t === 'one' && c.pid === p.id; })) { skip.push({ label: p.name, why: 'already booked' }); return; }
      var b = { t: 'one', pid: p.id }; if (opt.topic) b.topic = copy(opt.topic); out.push({ b: b, label: p.name });
    });
    else if (kind === 'walks') E.unitOrder(S).forEach(function (d) {
      if (!S.depts[d]) return;
      if (S.cal.some(function (c) { return c && c.t === 'walk' && c.dept === d; })) { skip.push({ label: E.unit(S, d).en, why: 'already booked' }); return; }
      out.push({ b: { t: 'walk', dept: d }, label: E.unit(S, d).en });
    });
    else if (kind === 'own') { var have = E.ownPlanned(S); D.CEO_TASKS.forEach(function (ct) { for (var k = have[ct.id] || 0; k < ct.need; k++) out.push({ b: { t: 'own', task: ct.id }, label: ct.name }); if ((have[ct.id] || 0) >= ct.need) skip.push({ label: ct.name, why: 'already at ' + ct.need }); }); }
    return { items: out, skip: skip };
  };
  /* book it; with a repeat, each block repeats on its own (a weekly 1:1 becomes that person's series, with the topic) */
  E.spreadPut = spreadPut;
  E.applyPreset = function (S, kind, opt) {
    opt = opt || {};
    var plan = E.presetPlan(S, kind, opt), put = [], miss = [];
    plan.items.forEach(function (x) { var at = spreadPut(S, x.b); if (at >= 0) put.push(at); else miss.push(x.label); });
    if (opt.every) put.forEach(function (at) { E.addRepeat(S, at, opt.every); });
    return { ok: true, put: put, miss: miss, skip: plan.skip };
  };

  /* ---------- Note 4: ten kinds of people case, three answers each ---------- */
  function act(p, S) { return !!p && working(p) && p.status === 'active' && !E.isMe(S, p); }
  function teamOf(S, d) { return deptMembers(S, d).filter(working); }
  function matesOf(S, p) { return teamOf(S, p.dept).filter(function (m) { return m.id !== p.id; }); }
  function spend(S, amt) { S.cash -= amt; S.wkAcc = S.wkAcc || {}; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + amt; }
  function under(S, p) { return E.payGap(S, p) < -.05; }
  function nm(S, id) { return S.people[id] ? S.people[id].name : 'someone'; }
  function nw10(S) { return E.noticeWeeks ? E.noticeWeeks(S) : 2; }   /* v0.10: 4 weeks of notice */
  function nwWord(S) { return nw10(S) === 4 ? 'four' : 'two'; }
  function resign(S, p) { p.status = 'notice'; addUnc(S, 3); E.pushBacklog(S, { kind: 'retention', pid: p.id, due: S.week + nw10(S) }); }
  function leaveIn(S, p, w) { p.status = 'notice'; p.leaveAt = S.week + w; addUnc(S, 2); }
  function clientHears(S, ch, hit) { if (rnd(S) < ch) { S.meters.sat = clamp(S.meters.sat - hit, 0, 100); return true; } return false; }
  function bumpAll(list, k, v) { list.forEach(function (m) { bump(m, k, v); }); }
  function headOf(S, d) { var hp = E.headPos(S, d); return hp ? holder(S, hp.id) : null; }
  function scored(list, f) { return list.map(function (p) { return { p: p, w: f(p) }; }).filter(function (x) { return x.w > 0; }); }
  var C = {};
  C.offer = { ic: 'door', base: 1,
    title: function (S, x) { return 'A competitor offers ' + nm(S, x.pid) + ' a job'; },
    text: function (S, x) { var p = S.people[x.pid]; return 'They have until the end of next week to answer.' + (under(S, p) ? ' They are paid ' + pct(-E.payGap(S, p)) + ' under the market.' : ''); },
    who: function (S) { return scored(people(S).filter(function (m13) { return act(m13, S); }), function (p) { return (has(p, 'gogetter') ? 2 : 0) + (has(p, 'restless') ? 2 : 0) + (under(S, p) ? 2 : 0) + (p.morale < 50 ? 1 : 0); }); },
    ch: [
      { id: 'counter', label: 'Counter-offer', tip: 'Ten per cent more pay, every month. They stay. The team may hear about it.', run: function (S, x, p) {
        p.salary = Math.round(p.salary * 1.1); p.flight = 0; bump(p, 'morale', 5); bump(p, 'trustCeo', 3);
        var heard = matesOf(S, p).some(function (m) { return has(m, 'gossip'); }); if (heard) matesOf(S, p).forEach(function (m) { bump(m, 'morale', has(m, 'envious') ? -4 : -1.5); });
        return p.name + ' stays, on ' + money(p.salary) + ' a month.' + (heard ? ' Word of the raise gets round the team.' : ''); } },
      { id: 'talk', label: 'Talk about their future', tip: 'No money. It works if they trust you.', run: function (S, x, p) {
        var stay = .3 + p.trustCeo / 200 + (has(p, 'dedicated') ? .2 : 0) - (has(p, 'restless') ? .15 : 0) - (under(S, p) ? .2 : 0);
        if (rnd(S) < stay) { p.flight = Math.max(0, (p.flight || 0) - .02); bump(p, 'morale', 3); bump(p, 'trustCeo', 3); return p.name + ' turns the offer down after your talk.'; }
        resign(S, p); return p.name + ' takes the offer. You have ' + nwWord(S) + ' weeks for a retention talk.'; } },
      { id: 'go', label: 'Let them go', tip: 'They work their notice and leave on good terms. No raise, no fight.', run: function (S, x, p) { leaveIn(S, p, nw10(S)); bumpAll(matesOf(S, p), 'morale', -1); return p.name + ' leaves in ' + nwWord(S) + ' weeks, on good terms.'; } }],
    ignore: function (S, x, p) { resign(S, p); return p.name + ' heard nothing from you and took the offer.'; } };
  C.credit = { ic: 'trophy', base: 1,
    title: function (S, x) { return nm(S, x.pid) + ' took the credit for ' + nm(S, x.pid2) + '\'s work with a client'; },
    text: function () { return 'The client thanked the wrong person, and the team knows it.'; },
    who: function (S) { return scored(people(S).filter(function (m13) { return act(m13, S); }).filter(function (p) { return matesOf(S, p).length; }), function (p) { return (has(p, 'politician') ? 2 : 0) + (has(p, 'ego') ? 2 : 0); }); },
    pair: function (S, p) { var ms = matesOf(S, p).filter(function (m13) { return act(m13, S); }); ms.sort(function (a, b) { return (has(b, 'mentor') || has(b, 'dedicated') || has(b, 'krengjai') ? 1 : 0) - (has(a, 'mentor') || has(a, 'dedicated') || has(a, 'krengjai') ? 1 : 0); }); return ms[0]; },
    ch: [
      { id: 'private', label: 'Raise it with them, in private', tip: 'It stops. They are not pleased with you.', run: function (S, x, p, q) { bump(p, 'trustCeo', -3); bump(p, 'morale', -2); bump(q, 'morale', 3); bump(q, 'trustCeo', 3); E.addTie(S, q.id, p.id, -3); return 'You speak to ' + p.name + '. ' + first(q.name) + ' hears that you did.'; } },
      { id: 'leave', label: 'Leave it', tip: 'No fuss now. ' + 'The one who did the work notices.', run: function (S, x, p, q) { bump(q, 'morale', -5); bump(q, 'trustCeo', -5); q.flight = (q.flight || 0) + .02; E.addTie(S, q.id, p.id, -8); bump(p, 'morale', 1); return 'You let it go. ' + q.name + ' noticed.'; } },
      { id: 'public', label: 'Credit the real author with the client', tip: 'Fixed in front of the client. The one who took the credit loses face.', run: function (S, x, p, q) { bump(q, 'morale', 5); bump(q, 'trustCeo', 5); S.meters.sat = clamp(S.meters.sat + 1, 0, 100); bump(p, 'trustCeo', -6); bump(p, 'morale', -5); if (has(p, 'ego')) p.flight = (p.flight || 0) + .03; E.addTie(S, p.id, q.id, -5); return 'You tell the client whose work it was. ' + p.name + ' loses face.'; } }],
    ignore: function (S, x, p, q) { return C.credit.ch[1].run(S, x, p, q); } };
  C.family = { ic: 'home', base: .8,
    title: function (S, x) { return nm(S, x.pid) + ' needs days off for a family emergency'; },
    text: function () { return 'They ask for the rest of this week.'; },
    who: function (S) { return scored(people(S).filter(function (m13) { return act(m13, S); }), function () { return 1; }); },
    ch: [
      { id: 'approve', label: 'Give them the days', tip: 'Away for the rest of this week. The team covers. Loyalty for a long time.', run: function (S, x, p) { p.sick = Math.max(p.sick || 0, 1); p.offWhy = 'family'; bump(p, 'trustCeo', 6); bump(p, 'morale', 3); p.flight = Math.max(0, (p.flight || 0) - .02); bumpAll(matesOf(S, p), 'stress', 2.5); return p.name + ' is away for the rest of the week. The team covers.'; } },
      { id: 'half', label: 'Two days, then back', tip: 'Less cover needed, less goodwill.', run: function (S, x, p) { bump(p, 'trustCeo', 1); bump(p, 'morale', -1); bump(p, 'stress', 4); bumpAll(matesOf(S, p), 'stress', 1); return p.name + ' takes two days and comes back.'; } },
      { id: 'decline', label: 'Not now', tip: 'The work goes on. They will not forget it, and the team sees.', run: function (S, x, p) { bump(p, 'morale', -10); bump(p, 'trustCeo', -10); bump(p, 'stress', 8); p.flight = (p.flight || 0) + .05; bumpAll(matesOf(S, p), 'morale', -1.5); return 'You turn ' + p.name + ' down. The team sees it.'; } }],
    ignore: function (S, x, p) { p.sick = Math.max(p.sick || 0, 1); p.offWhy = 'family'; bump(p, 'trustCeo', -6); bump(p, 'morale', -3); return p.name + ' heard nothing back and went home to the family anyway.'; } };
  C.breakdown = { ic: 'frown', base: 1.2,
    title: function (S, x) { return nm(S, x.pid) + ' broke down in a meeting'; },
    text: function (S, x) { var p = S.people[x.pid]; return 'Their week is at ' + pct(E.loadOf(S, p)) + ' of a full one.'; },
    who: function (S) { return scored(people(S).filter(function (m13) { return act(m13, S); }), function (p) { var hot = p.stress > 68 || E.loadOf(S, p) > 1.12; return hot ? p.stress / 25 + (has(p, 'worrier') ? 2 : 0) + (has(p, 'dedicated') ? 1 : 0) : 0; }); },
    ch: [
      { id: 'home', label: 'Send them home to rest', tip: 'Away for the rest of the week. Stress comes right down.', run: function (S, x, p) { p.sick = Math.max(p.sick || 0, 1); p.offWhy = 'rest'; bump(p, 'stress', -18); bump(p, 'trustCeo', 4); return p.name + ' goes home to rest.'; } },
      { id: 'talk', label: 'A 1:1 this week', tip: 'Takes one of your blocks. You hear what is behind it.', run: function (S, x, p) { bump(p, 'stress', -4); bump(p, 'trustCeo', 2); if (!S.backlog.some(function (y) { return y.kind === 'req1on1' && y.pid === p.id; })) E.pushBacklog(S, { kind: 'req1on1', pid: p.id, due: S.week }); E.reveal(S, p, 1); return 'A 1:1 with ' + p.name + ' is waiting for a block this week.'; } },
      { id: 'lighten', label: 'Take work off them', tip: 'Their stress drops. Teammates carry the rest.', run: function (S, x, p) { bump(p, 'stress', -10); bump(p, 'morale', 2); var ms = matesOf(S, p); bumpAll(ms, 'stress', 3); bumpAll(ms, 'morale', -.5); return 'Some of ' + p.name + '\'s work moves to the team.'; } }],
    ignore: function (S, x, p) { bump(p, 'stress', 8); bump(p, 'morale', -5); p.flight = (p.flight || 0) + .04; if (has(p, 'worrier') && rnd(S) < .5) { p.sick = Math.max(p.sick || 0, 1); } return 'Nobody followed up on ' + p.name + '. It is getting worse.'; } };
  C.praise = { ic: 'trophy', base: 1,
    title: function (S, x) { return 'A client praises ' + nm(S, x.pid) + ' by name'; },
    text: function () { return 'The client went out of their way to say it.'; },
    who: function (S) { return scored(people(S).filter(function (m13) { return act(m13, S); }).filter(function (p) { return p.dept === 'sales' || p.dept === 'delivery'; }), function (p) { return Math.max(0, sk(p, 'cus') - 1) + (has(p, 'meticulous') ? 2 : 0) + (p.lastRate >= .95 ? 1 : 0); }); },
    ch: [
      { id: 'public', label: 'Recognise it in front of everyone', tip: 'A big lift for them. Anyone envious minds.', run: function (S, x, p) { bump(p, 'morale', 6); bump(p, 'trustCeo', 4); matesOf(S, p).forEach(function (m) { bump(m, 'morale', has(m, 'envious') ? -3 : 1); }); if (S.depts[p.dept]) S.depts[p.dept].align = clamp(S.depts[p.dept].align + 1, 0, 100); return 'You tell the whole team what the client said about ' + p.name + '.'; } },
      { id: 'private', label: 'Thank them in private', tip: 'A smaller lift. Nobody else is involved.', run: function (S, x, p) { bump(p, 'morale', 4); bump(p, 'trustCeo', 3); return 'You thank ' + p.name + ' in private.'; } },
      { id: 'nothing', label: 'Say nothing', tip: 'It is their job. They may not see it that way.', run: function (S, x, p) { bump(p, 'morale', has(p, 'dedicated') ? -4 : -2); return 'You say nothing. ' + p.name + ' notices.'; } }],
    ignore: function (S, x, p) { return C.praise.ch[2].run(S, x, p); } };
  C.leak = { ic: 'coins', base: .7, team: true,
    title: function (S, x) { return 'Salaries in ' + E.unit(S, x.dept).en + ' got shared in a LINE group'; },
    text: function (S, x) { var n = teamOf(S, x.dept).filter(function (p) { return under(S, p); }).length; return 'It started with ' + nm(S, x.pid) + '. ' + n + ' in the team ' + (n === 1 ? 'is' : 'are') + ' paid more than 5% under the market.'; },
    who: function (S) { return scored(people(S).filter(function (m13) { return act(m13, S); }).filter(function (p) { return has(p, 'gossip'); }), function (p) { return teamOf(S, p.dept).filter(function (m) { return under(S, m); }).length; }); },
    ch: [
      { id: 'explain', label: 'Explain how pay is set', tip: 'Takes the heat out. Those under the market still mind.', run: function (S, x, p) { addUnc(S, -3); teamOf(S, x.dept).forEach(function (m) { if (under(S, m)) bump(m, 'morale', -2); }); if (S.depts[x.dept]) S.depts[x.dept].align = clamp(S.depts[x.dept].align + 2, 0, 100); bump(p, 'trustCeo', -1); return 'You explain to ' + E.unit(S, x.dept).en + ' how pay is set.'; } },
      { id: 'review', label: 'Pay review for the team', tip: 'Everyone more than 5% under the market gets 5% more, every month.', run: function (S, x, p) { var n = 0; teamOf(S, x.dept).forEach(function (m) { if (under(S, m)) { m.salary = Math.round(m.salary * 1.05); bump(m, 'morale', 5); m.flight = Math.max(0, (m.flight || 0) - .02); n++; } else bump(m, 'morale', 1); }); addUnc(S, -2); return n + ' in ' + E.unit(S, x.dept).en + ' get 5% more pay.'; } },
      { id: 'leave', label: 'Leave it', tip: 'Nothing changes. It spreads.', run: function (S, x, p) { people(S).forEach(function (m) { if (working(m) && !E.isMe(S, m) && under(S, m)) { bump(m, 'morale', -4); m.flight = (m.flight || 0) + .02; } }); addUnc(S, 4); return 'You leave it. The numbers spread beyond ' + E.unit(S, x.dept).en + '.'; } }],
    ignore: function (S, x, p) { return C.leak.ch[2].run(S, x, p); } };
  C.hidden = { ic: 'warn', base: 1,
    title: function (S, x) { return nm(S, x.pid) + ' hid a mistake from a client'; },
    text: function () { return 'You found out first. The client has not, yet.'; },
    who: function (S) { return scored(people(S).filter(function (m13) { return act(m13, S); }), function (p) { return (has(p, 'krengjai') ? 2 : 0) + (has(p, 'worrier') ? 2 : 0) + (has(p, 'slacker') ? 2 : 0); }); },
    ch: [
      { id: 'own', label: 'Own it with the client yourself', tip: 'A small knock now, no surprise later.', run: function (S, x, p) { S.meters.sat = clamp(S.meters.sat - 2, 0, 100); bump(p, 'morale', -2); bump(p, 'trustCeo', 2); return 'You call the client and own the mistake.'; } },
      { id: 'coach', label: 'Coach them to fix it', tip: 'They learn from it. The client may still find out.', run: function (S, x, p) { bump(p, 'trustCeo', 3); var out = clientHears(S, .45, 6); return 'You coach ' + p.name + ' through the fix.' + (out ? ' The client found out anyway.' : ''); } },
      { id: 'warn', label: 'Formal warning', tip: 'Clear consequences. The team gets the message. The client may still find out.', run: function (S, x, p) { bump(p, 'morale', -8); bump(p, 'trustCeo', -6); bump(p, 'stress', 5); S.meters.compliance = clamp(S.meters.compliance - 2, 0, 100); matesOf(S, p).forEach(function (m) { if (has(m, 'krengjai')) bump(m, 'stress', 2); }); var out = clientHears(S, .4, 6); return p.name + ' gets a formal warning.' + (out ? ' The client found out anyway.' : ''); } }],
    ignore: function (S, x, p) { var out = clientHears(S, .6, 8); bump(p, 'morale', -2); return out ? 'The client found out about ' + p.name + '\'s mistake, and that you knew.' : 'Nobody acted on ' + p.name + '\'s mistake. This time the client did not find out.'; } };
  C.side = { ic: 'sidejob', base: .8,
    title: function (S, x) { return nm(S, x.pid) + ' freelances for a client\'s competitor'; },
    text: function () { return 'Evenings and weekends, they say.'; },
    who: function (S) { return scored(people(S).filter(function (m13) { return act(m13, S); }), function (p) { return (has(p, 'restless') ? 2 : 0) + (under(S, p) ? 2 : 0) + (has(p, 'gogetter') ? 1 : 0); }); },
    ch: [
      { id: 'talk', label: 'Talk to them', tip: 'Most stop. Some do not.', run: function (S, x, p) { if (rnd(S) < .55 + p.trustCeo / 250) { bump(p, 'trustCeo', -1); return p.name + ' agrees to stop.'; } p.flight = (p.flight || 0) + .05; S.meters.compliance = clamp(S.meters.compliance + 2, 0, 100); return p.name + ' says they will stop. You doubt it.'; } },
      { id: 'warn', label: 'Formal warning', tip: 'It stops. They resent it.', run: function (S, x, p) { bump(p, 'morale', -6); bump(p, 'trustCeo', -5); p.flight = (p.flight || 0) + .04; S.meters.compliance = clamp(S.meters.compliance - 2, 0, 100); return p.name + ' gets a formal warning and stops.'; } },
      { id: 'allow', label: 'Allow it, with rules', tip: 'They stay happy. A conflict-of-interest risk, and two jobs are tiring.', run: function (S, x, p) { bump(p, 'morale', 4); bump(p, 'trustCeo', 3); bump(p, 'stress', 4); S.meters.compliance = clamp(S.meters.compliance + 4, 0, 100); return 'You allow it, with rules. ' + p.name + ' is pleased.'; } }],
    ignore: function (S, x, p) { S.meters.compliance = clamp(S.meters.compliance + 4, 0, 100); var out = clientHears(S, .35, 4); return 'Nobody stopped ' + p.name + '\'s side work.' + (out ? ' A client heard about it.' : ''); } };
  C.tone = { ic: 'chat', base: 1, team: true,
    title: function (S, x) { return E.unit(S, x.dept).en + ' complains about ' + nm(S, x.pid) + '\'s tone'; },
    text: function (S, x) { return (S.people[x.pid] && has(S.people[x.pid], 'hothead') ? 'Raised voices, twice this week.' : 'Talked down to in meetings.') + ' They came to you, not to the manager.'; },
    who: function (S) { return scored(people(S).filter(function (m13) { return act(m13, S); }).filter(function (p) { var q = posOf(S, p); return q && q.isMgr && E.reportsOf(S, q.id).map(function (id) { return holder(S, id); }).filter(working).length >= 2; }), function (p) { return (has(p, 'hothead') ? 3 : 0) + (has(p, 'ego') ? 2 : 0); }); },
    team: function (S, p) { return E.reportsOf(S, posOf(S, p).id).map(function (id) { return holder(S, id); }).filter(working); },
    ch: [
      { id: 'mediate', label: 'Sit down with them all', tip: 'Takes a block of yours this week. Clears the air.', run: function (S, x, p) { var t = C.tone.team(S, p); bumpAll(t, 'morale', 2); t.forEach(function (m) { E.addTie(S, m.id, p.id, 3); }); bump(p, 'trustCeo', -1); if (!S.backlog.some(function (y) { return y.kind === 'req1on1' && y.pid === p.id; })) E.pushBacklog(S, { kind: 'req1on1', pid: p.id, due: S.week }); return 'A sit-down with ' + p.name + ' and the team is waiting for a block this week.'; } },
      { id: 'coach', label: 'Coach the manager', tip: 'Slower, and it lasts. The manager may bristle.', run: function (S, x, p) { bump(p, 'trustCeo', -2); E.addXpTo(S, p, 'cfm', 10); bumpAll(C.tone.team(S, p), 'morale', 1.5); return 'You start coaching ' + p.name + ' on how they handle people.'; } },
      { id: 'back', label: 'Back the manager', tip: 'The manager is pleased. The team learns not to come to you.', run: function (S, x, p) { var t = C.tone.team(S, p); bump(p, 'trustCeo', 4); bump(p, 'morale', 2); bumpAll(t, 'morale', -4); bumpAll(t, 'trustCeo', -3); t.forEach(function (m) { m.flight = (m.flight || 0) + .02; }); return 'You back ' + p.name + '. The team goes quiet.'; } }],
    ignore: function (S, x, p) { var t = C.tone.team(S, p); bumpAll(t, 'morale', -3); bumpAll(t, 'trustCeo', -2); return E.unit(S, x.dept).en + ' heard nothing back about ' + p.name + '.'; } };
  C.merit = { ic: 'coffee', base: .8, team: true,
    title: function (S, x) { return E.unit(S, x.dept).en + ' asks for a merit-making day and team dinner'; },
    text: function (S, x) { var n = teamOf(S, x.dept).length; return n + ' people. ' + money(1200 * n) + ' to fund it, ' + money(600 * n) + ' for half.'; },
    who: function (S) { var out = []; E.unitOrder(S).forEach(function (d) { var t = teamOf(S, d), h = headOf(S, d); if (t.length >= 3 && act(h, S)) out.push({ p: h, w: 1 + (S.depts[d] && S.depts[d].align > 60 ? 1 : 0) }); }); return out; },
    ch: [
      { id: 'fund', label: 'Fund it', tip: '฿1,200 a head. A real lift, and they grow closer.', run: function (S, x, p) { var t = teamOf(S, x.dept); spend(S, 1200 * t.length); bumpAll(t, 'morale', 5); bumpAll(t, 'stress', -3); for (var a = 0; a < t.length; a++) for (var b = a + 1; b < t.length && b < a + 4; b++) E.addTie(S, t[a].id, t[b].id, 2); if (S.depts[x.dept]) S.depts[x.dept].align = clamp(S.depts[x.dept].align + 2, 0, 100); return E.unit(S, x.dept).en + ' make merit and have dinner on the company: ' + money(1200 * t.length) + '.'; } },
      { id: 'half', label: 'Pay half', tip: '฿600 a head. They go, a little less happily.', run: function (S, x, p) { var t = teamOf(S, x.dept); spend(S, 600 * t.length); bumpAll(t, 'morale', 2); for (var a = 0; a < t.length; a++) for (var b = a + 1; b < t.length && b < a + 3; b++) E.addTie(S, t[a].id, t[b].id, 1); return 'You pay half: ' + money(600 * t.length) + '.'; } },
      { id: 'no', label: 'Not this time', tip: 'No cost. They mind.', run: function (S, x, p) { bumpAll(teamOf(S, x.dept), 'morale', -3); return 'You say no to ' + E.unit(S, x.dept).en + '.'; } }],
    ignore: function (S, x, p) { return C.merit.ch[2].run(S, x, p); } };
  E.CASES = C;
  E.caseOpen = function (S) { return S.backlog.filter(function (x) { return x.kind === 'support' && x.what === 'case'; }); };
  /* make one case of a kind, for a given person (tests and the weekly roll both use it) */
  E.makeCase = function (S, kind, p) {
    var c = C[kind]; if (!c || !p) return null;
    var x = { kind: 'support', what: 'case', ev: kind, pid: p.id, due: S.week + 2 };
    if (kind === 'credit') { var q = c.pair(S, p); if (!q) return null; x.pid2 = q.id; }
    if (c.team) x.dept = p.dept;
    if (kind === 'tone') x.dept = posOf(S, p).dept;
    E.pushBacklog(S, x); S.caseCool = S.caseCool || {}; S.caseCool[kind] = S.week + 8; p.caseWk = S.week;
    log(S, 'people', c.title(S, x) + '.', { ic: c.ic, pid: p.id });
    return x;
  };
  E.caseWeek = function (S) {
    if (S.week < 3 || E.caseOpen(S).length >= 2 || rnd(S) >= .42) return null;
    S.caseCool = S.caseCool || {};
    var kinds = Object.keys(C).map(function (k) {
      if ((S.caseCool[k] || 0) > S.week) return null;
      var cs = C[k].who(S).filter(function (y) { return S.week - (y.p.caseWk == null ? -99 : y.p.caseWk) >= 8 && (k !== 'credit' || C.credit.pair(S, y.p)); });
      var sum = 0; cs.forEach(function (y) { sum += y.w; }); return cs.length ? { k: k, cs: cs, sum: sum, w: C[k].base } : null;
    }).filter(Boolean);
    if (!kinds.length) return null;
    var tw = 0; kinds.forEach(function (y) { tw += y.w; });
    var r = rnd(S) * tw, kk = kinds[0]; for (var i = 0; i < kinds.length; i++) { r -= kinds[i].w; if (r <= 0) { kk = kinds[i]; break; } }
    var r2 = rnd(S) * kk.sum, pp = kk.cs[0].p; for (var j = 0; j < kk.cs.length; j++) { r2 -= kk.cs[j].w; if (r2 <= 0) { pp = kk.cs[j].p; break; } }
    return E.makeCase(S, kk.k, pp);
  };
  function caseRun(S, x, f) { var p = S.people[x.pid], q = x.pid2 ? S.people[x.pid2] : null; if (!p) return ''; if (x.pid2 && !q) return ''; return f(S, x, p, q); }
  E.decideCase = function (S, id, cid) {
    var x = S.backlog.filter(function (y) { return y.id === id; })[0]; if (!x || x.what !== 'case') return { err: 'That case is closed' };
    var c = C[x.ev], ch = c.ch.filter(function (y) { return y.id === cid; })[0]; if (!ch) return { err: 'Pick one of the three' };
    S.backlog.splice(S.backlog.indexOf(x), 1);
    var msg = caseRun(S, x, ch.run);
    if (msg) log(S, 'people', msg, { ic: c.ic, pid: x.pid });
    return { ok: true, msg: msg, kind: x.ev, choice: cid };
  };
  E.caseTitle = function (S, x) { return C[x.ev] ? C[x.ev].title(S, x) : 'A people case'; };
  E.caseText = function (S, x) { return C[x.ev] ? C[x.ev].text(S, x) : ''; };
  var bt4 = E.backlogTitle;
  E.backlogTitle = function (S, x) { return x && x.what === 'case' ? E.caseTitle(S, x) : bt4(S, x); };
  /* bots and old callers: yes = the first answer, no = the last */
  var decide4 = E.decide;
  E.decide = function (S, id, yes) {
    var x = S.backlog.filter(function (y) { return y.id === id; })[0];
    if (!x || x.what !== 'case') return decide4(S, id, yes);
    if (yes === 2) return { err: 'There is no record to ask for' };
    return E.decideCase(S, id, C[x.ev].ch[yes ? 0 : 2].id);
  };
  var managerWeek4 = E.managerWeek;
  E.managerWeek = function (S) { managerWeek4(S); E.caseWeek(S); };
  var endWeek4 = E.endWeek;
  E.endWeek = function (S) {
    /* a case nobody answered: its own cost */
    E.caseOpen(S).slice().forEach(function (x) {
      if (x.due > S.week) return;
      S.backlog.splice(S.backlog.indexOf(x), 1);
      var msg = caseRun(S, x, C[x.ev].ignore); if (msg) log(S, 'bad', msg, { ic: C[x.ev].ic, pid: x.pid });
    });
    /* people you let go leave on the day agreed */
    people(S).forEach(function (p) { if (p.leaveAt && p.leaveAt <= S.week && p.status === 'notice') { p.leaveAt = 0; log(S, 'info', p.name + ' leaves today, as agreed.', { ic: 'door', pid: p.id }); E.depart(S, p, 'resigned'); } });
    var r = endWeek4(S);
    people(S).forEach(function (p) { if (!(p.sick > 0)) delete p.offWhy; });
    return r;
  };

  /* ---------- Note 14: "Develop yourself", and people who ask you for training ---------- */
  E.COURSE = { online: { en: 'online course', cost: 6000, hrs: 8, xp: 40, days: 1 }, onsite: { en: 'two-day course', cost: 18000, hrs: 16, xp: 80, days: 2 } };
  /* the skill they most need to grow: the widest gap to what their seat needs, else the weakest skill their seat uses */
  E.growSkill = function (S, p) {
    var q = posOf(S, p), need = {}; if (!q) return null;
    (q.tasks.length ? q.tasks : q.reliefTasks || []).forEach(function (t) { need[t.skill] = Math.max(need[t.skill] || 0, t.req); });
    var best = null; Object.keys(need).forEach(function (k) { var gap = need[k] - sk(p, k); if (sk(p, k) < 5 && (!best || gap > best.gap || (gap === best.gap && sk(p, k) < sk(p, best.k)))) best = { k: k, gap: gap }; });
    if (best) return best.k;
    var core = D.SKILLS.filter(function (s) { return s.cat === 'core' && sk(p, s.id) < 3; }); return core.length ? core[0].id : null;
  };
  /* the 1:1 topic: whether they take it up depends on who they are and how full their week is */
  E.growTalk = function (S, p) {
    var L = E.loadOf(S, p), ch = .45 + (has(p, 'gogetter') ? .3 : 0) + (has(p, 'dedicated') ? .25 : 0) - (has(p, 'slacker') ? .35 : 0) - (L > 1.1 ? .2 : 0) + (p.trustCeo - 50) / 400;
    var skl = E.growSkill(S, p), m = { ic: 'one', pid: p.id };
    if (!skl) { log(S, 'people', p.name + ' is already strong in everything their seat needs.', m); return false; }
    if (rnd(S) < clamp(ch, .05, .95)) {
      p.grow = { skill: skl, until: S.week + 6 }; p.askTrain = Math.min(.4, (p.askTrain || 0) + .1);
      log(S, 'people', p.name + ' takes it up: they will work on ' + D.SKILL[skl].en + ' over the next six weeks.', m); return true;
    }
    log(S, 'people', L > 1.1 ? p.name + ' agrees, but their week is too full to do anything about it.' : p.name + ' nods. You doubt anything will change.', m); return false;
  };
  var oneTopic14 = E.oneTopic;
  E.oneTopic = function (S, p, topic) { if (topic && topic.k === 'grow') { if (working(p)) E.growTalk(S, p); return; } return oneTopic14(S, p, topic); };
  function trainOpen(S) { return S.backlog.filter(function (x) { return x.kind === 'support' && x.what === 'train'; }); }
  E.trainOpen = trainOpen;
  E.makeTrain = function (S, p, team) {
    var skl, how, n = 1, members = null;
    if (team) {
      var q = posOf(S, p), cnt = {};
      members = E.reportsOf(S, q.id).map(function (id) { return holder(S, id); }).filter(function (m) { return act(m, S); });
      if (members.length < 2) return null;
      members.forEach(function (m) { var k = E.growSkill(S, m); if (k) cnt[k] = (cnt[k] || 0) + 1; });
      skl = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0]; if (!skl) return null; how = 'online'; n = members.length;
    } else { skl = E.growSkill(S, p); if (!skl) return null; how = Math.max(0, (posOf(S, p) ? 3 : 2) - sk(p, skl)) >= 2 ? 'onsite' : 'online'; }
    var x = { kind: 'support', what: 'train', pid: p.id, skill: skl, how: how, team: !!team, n: n, cost: E.COURSE[how].cost * n, due: S.week + 2 };
    if (members) x.pids = members.map(function (m) { return m.id; });
    E.pushBacklog(S, x); p.trainAsk = S.week;
    log(S, 'people', E.trainTitle(S, x) + '.', { ic: 'review', pid: p.id });
    return x;
  };
  E.trainTitle = function (S, x) { var c = E.COURSE[x.how]; return x.team ? nm(S, x.pid) + ' asks for ' + D.SKILL[x.skill].en + ' training for the team' : nm(S, x.pid) + ' asks to go on a ' + c.en + ' in ' + D.SKILL[x.skill].en; };
  E.trainWeek = function (S) {
    people(S).forEach(function (p) {
      if (!act(p, S)) return;
      if (p.grow) { if (p.grow.until < S.week) { log(S, 'people', p.name + ' has finished their six weeks on ' + D.SKILL[p.grow.skill].en + '.', { ic: 'one', pid: p.id }); delete p.grow; } else E.addXpTo(S, p, p.grow.skill, 7 * p.potential); }
      if (p.trainWk === S.week && p.trainSkill) { var up = E.addXpTo(S, p, p.trainSkill, (p.trainXp || 40) * p.potential); log(S, 'good', p.name + ' finished the course on ' + D.SKILL[p.trainSkill].en + (up ? ' and moved up a level.' : '.'), { ic: 'review', pid: p.id }); delete p.trainSkill; }
    });
    if (S.week < 3 || trainOpen(S).length >= 2) return;
    var asked = false;
    people(S).forEach(function (p) {
      if (asked || !act(p, S) || S.week - (p.trainAsk == null ? -99 : p.trainAsk) < 10 || S.backlog.some(function (x) { return x.kind === 'support' && x.pid === p.id; })) return;
      var q = posOf(S, p), mentorTeam = q && q.isMgr && has(p, 'mentor');
      var ch = (p.grow ? .12 : 0) + (p.askTrain || 0) * .1 + (has(p, 'gogetter') ? .025 : 0) + (has(p, 'dedicated') ? .02 : 0) + (has(p, 'restless') ? .02 : 0) + (mentorTeam ? .02 : 0);
      if (!ch || rnd(S) >= ch) return;
      asked = !!E.makeTrain(S, p, mentorTeam && !p.grow && rnd(S) < .6);
    });
  };
  /* the answer: approve, coaching instead, or decline */
  E.decideTrain = function (S, id, ans) {
    var x = S.backlog.filter(function (y) { return y.id === id; })[0]; if (!x || x.what !== 'train') return { err: 'That request is closed' };
    S.backlog.splice(S.backlog.indexOf(x), 1);
    var p = S.people[x.pid]; if (!act(p, S)) return { ok: true, msg: '' };
    var c = E.COURSE[x.how], who = x.team ? (x.pids || []).map(function (id) { return S.people[id]; }).filter(function (m13) { return act(m13, S); }) : [p], msg;
    if (ans === 'approve') {
      spend(S, c.cost * who.length);
      who.forEach(function (m) { m.trainWk = S.week + 1; m.trainHrs = c.hrs; m.trainSkill = x.skill; m.trainXp = c.xp; bump(m, 'morale', 4); bump(m, 'trustCeo', 3); m.flight = Math.max(0, (m.flight || 0) - .02); });
      if (x.team) bump(p, 'trustCeo', 3);
      msg = 'Approved: ' + (x.team ? who.length + ' in the team go on' : p.name + ' goes on') + ' a ' + c.en + ' in ' + D.SKILL[x.skill].en + ' next week, ' + money(c.cost * who.length) + '. ' + (c.days === 2 ? 'Two days' : 'A day') + ' away from work.';
    } else if (ans === 'coach') {
      var mg = mgrOf(S, p), target = x.team ? p : p;
      if (x.team || !E.isMe(S, mg)) { (x.team ? who : [p]).forEach(function (m) { E.addXpTo(S, m, x.skill, 12 * m.potential); }); msg = (x.team ? p.name + ' coaches the team' : mg.name + ' coaches ' + p.name) + ' on ' + D.SKILL[x.skill].en + ' instead. Slower, and free.'; }
      else { var at = E.addBlock(S, { t: 'coach', pid: p.id, skill: x.skill }); msg = at >= 0 ? 'You will coach ' + p.name + ' on ' + D.SKILL[x.skill].en + ' yourself: ' + D.DAYS[Math.floor(at / 4)] + ' ' + D.SLOTS[at % 4] + '.' : 'You offer to coach ' + p.name + ' yourself, but there is no free block this week.'; }
      bump(target, 'trustCeo', 1); bump(target, 'morale', has(target, 'gogetter') ? -2 : -1);
    } else {
      p.trainNo = (p.trainNo || 0) + 1; bump(p, 'morale', -3);
      if ((has(p, 'gogetter') || has(p, 'restless')) && p.trainNo >= 2) p.flight = (p.flight || 0) + .04;
      if (x.team) who.forEach(function (m) { if (m !== p) bump(m, 'morale', -1); });
      msg = 'Declined: ' + E.trainTitle(S, x).replace(/ asks /, ' asked ') + '.' + (p.trainNo >= 2 && (has(p, 'gogetter') || has(p, 'restless')) ? ' ' + first(p.name) + ' has been turned down before, and it shows.' : '');
    }
    log(S, ans === 'decline' ? 'people' : 'good', msg, { ic: 'review', pid: p.id });
    return { ok: true, msg: msg, choice: ans };
  };
  var bt14 = E.backlogTitle;
  E.backlogTitle = function (S, x) { return x && x.what === 'train' ? E.trainTitle(S, x) : bt14(S, x); };
  var decide14 = E.decide;
  E.decide = function (S, id, yes) {
    var x = S.backlog.filter(function (y) { return y.id === id; })[0];
    if (!x || x.what !== 'train') return decide14(S, id, yes);
    if (yes === 2) return { err: 'There is no record to ask for' };
    return E.decideTrain(S, id, yes ? 'approve' : 'decline');
  };
  var managerWeek14 = E.managerWeek;
  E.managerWeek = function (S) { managerWeek14(S); E.trainWeek(S); };
  var endWeek14 = E.endWeek;
  E.endWeek = function (S) {
    trainOpen(S).slice().forEach(function (x) {
      if (x.due > S.week) return;
      S.backlog.splice(S.backlog.indexOf(x), 1);
      var p = S.people[x.pid]; if (!act(p, S)) return;
      p.trainNo = (p.trainNo || 0) + 1; bump(p, 'morale', -3); bump(p, 'trustCeo', -2);
      if ((has(p, 'gogetter') || has(p, 'restless')) && p.trainNo >= 2) p.flight = (p.flight || 0) + .04;
      log(S, 'bad', p.name + ' never heard back about the training.', { ic: 'review', pid: p.id });
    });
    return endWeek14(S);
  };

  /* ---------- Note 11: more big events, sometimes two in a week; four kinds can be postponed ---------- */
  /* shorter rests between events of one kind (weeks) */
  var V6_COOL = { big_deal: 5, rfp: 7, panel: 10, client_visit: 11, bank_review: 14, gov_labour: 14, gov_tax: 16 };
  Object.keys(V6_COOL).forEach(function (k) { if (D.EVENT[k]) D.EVENT[k].cool = V6_COOL[k]; });
  /* a second event comes only in a week that already has one: busy weeks bunch up, as they do */
  E.EXTRA_EVENT = .95;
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
    if (S.week >= 2 && S.inbox.some(function (x) { return !x.post; }) && rnd(S) < E.EXTRA_EVENT) {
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

  /* ---------- Note 8: clients, the sales pipeline, and a direction for each team ---------- */
  /* a separate random stream for clients and directions (mulberry32) */
  function crnd(S) { var t = (S.crng = (S.crng + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  E.crnd = crnd;
  var CLIENT_NAMES = ['Siam Riverside Hotel', 'Chao Phraya Logistics', 'Lanna Fine Foods', 'Krungthep Clinic Group', 'Andaman Bay Resorts', 'Rattana Motors', 'Phuket Marine Supply', 'Isan Agro Co-op', 'Sukhumvit Dental Care',
    'Nakorn Steel Works', 'Baan Suan Developments', 'Mekong Trading House', 'Wiang Pharma', 'Ayutthaya Packaging', 'Saeng Thong Retail', 'Pattaya Event Hall', 'Chiang Mai Craft House', 'Thonburi Print Works', 'Korat Building Supply',
    'Hua Hin Wellness', 'Samut Seafood Export', 'Bang Na Electronics', 'Silom Law Partners', 'Ratchada Fitness', 'Khon Kaen Medical Centre', 'Lopburi Farms', 'Udon Auto Parts', 'Trang Rubber Trading', 'Songkhla Shipping', 'Rayong Plant Services'];
  function sellers(S) { return people(S).filter(function (p) { var q = posOf(S, p); return working(p) && p.status !== 'gone' && q && q.tasks.some(function (t) { return t.kind === 'sell'; }); }); }
  function ownerFor(S, big) {
    var ss = sellers(S); if (!ss.length) return null;
    var cnt = {}; (S.clients || []).forEach(function (c) { if (c.st === 'active' && c.owner) cnt[c.owner] = (cnt[c.owner] || 0) + 1; });
    ss.sort(function (a, b) { var ha = posOf(S, a).isMgr ? 1 : 0, hb = posOf(S, b).isMgr ? 1 : 0; return big ? hb - ha || (cnt[a.id] || 0) - (cnt[b.id] || 0) : (cnt[a.id] || 0) - (cnt[b.id] || 0) || ha - hb; });
    return ss[0].id;
  }
  function newName(S) { var used = {}; (S.clients || []).forEach(function (c) { used[c.name] = 1; }); var free = CLIENT_NAMES.filter(function (n) { return !used[n]; }); return free.length ? free[Math.floor(crnd(S) * free.length)] : 'Client ' + (S.clients.length + 1); }
  E.initClients = function (S) {
    S.crng = (S.seed * 2654435761) >>> 0; S.clients = [];
    var sell = 0; S.order.forEach(function (id) { S.pos[id].tasks.forEach(function (t) { if (t.kind === 'sell') sell += t.amt; }); });
    S.clientBase = Math.round(4 * sell * 1.06);
    var w = [], sum = 0; for (var i = 0; i < (E.START_CLIENTS || 9); i++) { var x = Math.pow(.78, i) * (.8 + crnd(S) * .4); w.push(x); sum += x; }
    w.forEach(function (x, i) { S.clients.push({ id: 'k' + (i + 1), name: newName(S), mo: Math.round(S.clientBase * x / sum / 1000) * 1000, sat: Math.round(55 + crnd(S) * 25), st: 'active', since: -Math.round(10 + crnd(S) * 150), owner: null }); });
    S.clients.forEach(function (c, i) { c.owner = ownerFor(S, i < 2); });
    for (var j = 0; j < (E.START_CLIENTS ? 2 : 3); j++) S.clients.push(prospect(S, j === 0 ? 'proposal' : 'lead'));
    S.clientSeq = S.clients.length;
  };
  E.prospect10 = function (S, st) { return prospect(S, st); };
  function prospect(S, st) { return { id: 'k' + ((S.clientSeq = (S.clientSeq || S.clients.length) + 1)), name: newName(S), mo: Math.round(S.clientBase * (.04 + crnd(S) * .05) / 1000) * 1000, sat: 0, st: st || 'lead', since: S.week, owner: null }; }
  E.activeClients = function (S) { return (S.clients || []).filter(function (c) { return c.st === 'active'; }); };
  E.clientsMonthly = function (S) { var s = 0; E.activeClients(S).forEach(function (c) { s += c.mo; }); return s; };
  /* repeat work follows the accounts you hold */
  /* not all work is repeat work: the accounts you hold move sales at 60% strength */
  E.clientF = function (S) { return S.clientBase ? clamp(1 + (E.clientsMonthly(S) / S.clientBase - 1) * .6, .5, 1.6) : 1; };
  E.waitWeeks = function (S) { var H = S.history || [], last = H[H.length - 1]; return last && last.cap ? S.backlogTHB / last.cap : 0; };

  /* directions: three per team. fx: sales and capacity factors, satisfaction per week */
  E.DIRS = {
    sales: [{ id: 'new', en: 'New clients', tip: 'More leads and proposals. Current clients get a little less attention.' },
      { id: 'current', en: 'Current clients', tip: 'Clients stay happier and leave less. Fewer new deals.' },
      { id: 'bigger', en: 'Bigger deals', tip: 'Fewer, larger deals: a swing week either way.' }],
    delivery: [{ id: 'clear', en: 'Clear waiting work', tip: 'About 6% more delivered. Rushed work: clients notice.' },
      { id: 'quality', en: 'Quality', tip: 'Clients notice the care. About 5% less delivered.' },
      { id: 'develop', en: 'Develop juniors', tip: 'Juniors grow faster. About 4% less delivered.' }],
    fin: [{ id: 'collect', en: 'Collections', tip: 'Cash comes in faster. Compliance work waits.' },
      { id: 'comply', en: 'Compliance', tip: 'Compliance risk comes down.' },
      { id: 'cost', en: 'Cost', tip: 'Small savings this week. The team finds it grinding.' }],
    hr: [{ id: 'hire', en: 'Hiring', tip: 'More candidates for open seats.' },
      { id: 'retain', en: 'Retention', tip: 'People are a little less likely to leave.' },
      { id: 'develop', en: 'Development', tip: 'Everyone grows a little in their weakest skill.' }]
  };
  E.DIR_TEAMS = ['sales', 'delivery', 'fin', 'hr'];
  function headP(S, d) { var hp = E.headPos(S, d); var p = hp ? holder(S, hp.id) : null; return p && working(p) && !E.isMe(S, p) ? p : null; }
  E.dirHead = headP;
  E.dirBest = function (S, d) {
    var ww = E.waitWeeks(S), open = (S.clients || []).filter(function (c) { return c.st === 'lead' || c.st === 'proposal'; }).length, act = E.activeClients(S), as = 0; act.forEach(function (c) { as += c.sat; }); as = act.length ? as / act.length : 60;
    if (d === 'sales') return ww > 4 || as < 50 ? 'current' : open < 2 || E.clientF(S) < 1 ? 'new' : 'bigger';
    if (d === 'delivery') return ww > 3 ? 'clear' : S.meters.sat < 55 ? 'quality' : 'develop';
    if (d === 'fin') { var H = S.history || [], l = H[H.length - 1], burn = l ? l.cost - l.rev : 0; return S.meters.compliance > 50 ? 'comply' : burn > 0 && S.cash / burn < 16 ? 'collect' : 'cost'; }
    if (d === 'hr') { var vac = S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder && !(S.pos[id].relief && !S.pos[id].tasks.length); }).length, mo = 0, ps = people(S).filter(function (p) { return !E.isMe(S, p) && working(p); }); ps.forEach(function (p) { mo += p.morale; }); return vac >= 2 ? 'hire' : ps.length && mo / ps.length < 58 ? 'retain' : 'develop'; }
    return null;
  };
  var BIAS = { sales: [['ego', 'bigger'], ['gogetter', 'bigger'], ['krengjai', 'current']], delivery: [['mentor', 'develop'], ['stickler', 'quality'], ['meticulous', 'quality']], fin: [['stickler', 'comply']], hr: [['mentor', 'develop']] };
  /* the head's own call: the right one most of the time; their traits pull; poor decision-makers miss more often */
  E.dirPick = function (S, d, p) {
    var opts = E.DIRS[d].map(function (o) { return o.id; }), best = E.dirBest(S, d);
    if (crnd(S) < Math.max(0, .75 - .15 * sk(p, 'dec'))) return opts[Math.floor(crnd(S) * 3)];   /* v0.9: about 60% right at Decision Making 1, all but always at 5 */
    var b = (BIAS[d] || []).filter(function (x) { return has(p, x[0]); })[0]; if (b && crnd(S) < .4) return b[1];
    return best;
  };
  E.initDirs = function (S) { S.dirs = {}; E.DIR_TEAMS.forEach(function (d) { S.dirs[d] = { by: 'head', v: null, headV: null }; }); E.dirWeek(S); };
  /* each week the heads choose for teams left to them */
  E.dirWeek = function (S) {
    S.dirWk = {};
    E.DIR_TEAMS.forEach(function (d) {
      var x = S.dirs[d] || (S.dirs[d] = { by: 'head', v: null }), p = headP(S, d);
      x.headV = p ? E.dirPick(S, d, p) : null; x.head = p ? p.id : null;
      if (x.by === 'head') x.v = x.headV;
      S.dirWk[d] = { v: x.v, by: x.by, head: x.head, best: E.dirBest(S, d) };
    });
  };
  E.dirOf = function (S, d) { return S.dirs && S.dirs[d] ? S.dirs[d].v : null; };
  E.setDir = function (S, d, v) {
    var x = S.dirs[d], p = headP(S, d); if (!x) return { err: 'No such team' };
    if (v === 'head') { if (!p) return { err: 'The team has no head to decide' }; x.by = 'head'; x.v = x.headV; if (S.dirWk[d]) { S.dirWk[d].by = 'head'; S.dirWk[d].v = x.v; } log(S, 'team', 'You leave ' + E.unit(S, d).en + '\'s direction to ' + p.name + '.', { ic: 'target', pid: p.id }); return { ok: true, msg: first(p.name) + ' decides again.' }; }
    if (!E.DIRS[d].some(function (o) { return o.id === v; })) return { err: 'Pick one of the three' };
    var was = x.by, prev = x.v, right = p && x.headV === E.dirBest(S, d), msg = '';
    x.by = 'you'; x.v = v; if (S.dirWk[d]) { S.dirWk[d].by = 'you'; S.dirWk[d].v = v; }
    if (p && was === 'head' && v !== x.headV) {
      if (has(p, 'krengjai')) { bump(p, 'stress', 4); msg = first(p.name) + ' says it is fine.'; }
      else { var hit = (has(p, 'ego') ? 6 : 3) + (right ? 2 : 0); bump(p, 'trustCeo', -hit); msg = first(p.name) + (right ? ' had it right, and minds being overruled.' : ' minds being overruled.'); }
      log(S, 'team', 'You overrule ' + p.name + ' on ' + E.unit(S, d).en + ': ' + dirName(d, v).toLowerCase() + ' instead of ' + dirName(d, x.headV).toLowerCase() + '. ' + msg, { ic: 'target', pid: p.id });
    } else log(S, 'team', E.unit(S, d).en + ' this week: ' + dirName(d, v).toLowerCase() + ', your call.', { ic: 'target' });
    return { ok: true, msg: msg || 'Set.', right: right };
  };
  function dirName(d, v) { var o = (E.DIRS[d] || []).filter(function (y) { return y.id === v; })[0]; return o ? o.en : 'No direction'; }
  E.dirName = dirName;
  E.salesF = function (S) { var v = E.dirOf(S, 'sales'), f = E.clientF(S); if (v === 'new') f *= .97; else if (v === 'current') f *= .96; else if (v === 'bigger') { S.dirSwing = crnd(S) < .5 ? .75 : 1.3; f *= S.dirSwing; } return f; };
  E.capF = function (S) { var v = E.dirOf(S, 'delivery'); return v === 'clear' ? 1.06 : v === 'quality' ? .95 : v === 'develop' ? .96 : 1; };
  /* after the money: clients, the pipeline, and what each direction did */
  E.afterMoney = function (S, m) {
    if (!S.clients) return;
    var out = {}, base = S.clientBase / 4, health = clamp(m.sales / Math.max(1, base), .4, 1.6), sv = E.dirOf(S, 'sales'), dv = E.dirOf(S, 'delivery'), fv = E.dirOf(S, 'fin'), hv = E.dirOf(S, 'hr');
    /* satisfaction: the company's, plus the owner, plus how long work waits, plus what the teams chose */
    if (sv === 'current') S.meters.sat = clamp(S.meters.sat + .6, 0, 100); if (sv === 'new') S.meters.sat = clamp(S.meters.sat - .3, 0, 100);
    if (dv === 'quality') S.meters.sat = clamp(S.meters.sat + 1.2, 0, 100); if (dv === 'clear') S.meters.sat = clamp(S.meters.sat - 1, 0, 100);
    var ww = m.cap ? S.backlogTHB / m.cap : 0, lostN = 0;
    E.activeClients(S).forEach(function (c) {
      var o = c.owner ? S.people[c.owner] : null, own = o && working(o) && o.status !== 'gone' ? (sk(o, 'cus') - 2) * 3 : -8;
      if (c.owner && (!o || o.status === 'gone')) { var nw = ownerFor(S, c.mo > S.clientBase * .15); log(S, 'info', c.name + ' has a new account owner: ' + (nw ? S.people[nw].name : 'nobody yet') + '.', { ic: 'clients', pid: nw }); c.owner = nw; }
      var target = S.meters.sat + own - Math.max(0, ww - 3) * 3 + (sv === 'current' ? 4 : 0);
      c.sat = clamp(c.sat + (target - c.sat) * .2 + (crnd(S) - .5) * 4, 0, 100);
      /* a little churn always (about 17% a year), and much more once a client is unhappy */
      if (crnd(S) < (.0035 + (c.sat < 32 ? .1 + (32 - c.sat) / 100 : c.sat < 45 ? .01 : 0)) * (sv === 'current' ? .5 : 1)) { c.st = 'lost'; c.lostWk = S.week; lostN++; log(S, 'bad', c.name + ' moved their work elsewhere: ' + money(c.mo) + ' a month gone.' + (o && o.status !== 'gone' ? ' ' + o.name + ' looked after them.' : ''), { ic: 'clients', pid: c.owner, kind: 'client', amt: c.mo }); }
    });
    /* the pipeline: leads come with demand and selling; they move with selling, and with the direction */
    var open = (S.clients || []).filter(function (c) { return c.st === 'lead' || c.st === 'proposal'; }), won = 0, adv = 0, nlead = 0;
    if (open.length < 6 && crnd(S) < .22 * m.dem * health * (sv === 'new' ? 1.6 : sv === 'current' ? .6 : 1)) { var pl = prospect(S, 'lead'); if (sv === 'bigger') pl.mo = Math.round(pl.mo * 1.4 / 1000) * 1000; S.clients.push(pl); nlead++; }
    open.forEach(function (c) {
      var push = health * (sv === 'new' ? 1.4 : sv === 'current' ? .7 : sv === 'bigger' ? .8 : 1);
      if (c.st === 'lead') { if (crnd(S) < .14 * push) { c.st = 'proposal'; adv++; } else if (S.week - c.since > 10) { c.st = 'gone'; } }
      else if (c.st === 'proposal') {
        var r = crnd(S);
        if (r < .075 * push) { c.st = 'active'; c.since = S.week; c.sat = Math.round(60 + crnd(S) * 15); if (sv === 'bigger') c.mo = Math.round(c.mo * 1.3 / 1000) * 1000; c.owner = ownerFor(S, false); won++; log(S, 'good', c.name + ' signs with you: about ' + money(c.mo) + ' a month. Account owner: ' + (c.owner ? S.people[c.owner].name : 'nobody yet') + '.', { ic: 'clients', pid: c.owner }); }
        else if (r > 1 - .05) { c.st = 'gone'; }
      }
    });
    S.clients = S.clients.filter(function (c) { return c.st !== 'gone'; });
    /* finance and HR */
    if (fv === 'collect') { S.cash += m.delivered * .01; S.meters.compliance = clamp(S.meters.compliance + .6, 0, 100); }
    if (fv === 'comply') S.meters.compliance = clamp(S.meters.compliance - 2.2, 0, 100);
    if (fv === 'cost') { S.cash += m.cost * .008; deptMembers(S, 'fin').forEach(function (p) { if (working(p)) bump(p, 'morale', -.5); }); }
    if (hv === 'hire') S.order.forEach(function (id) { var q = S.pos[id]; if (id !== 'ceo' && !q.holder && S.cands.filter(function (c) { return c.forPos === id; }).length < 3 && crnd(S) < .5) E.genCandidates(S, id, 1); });
    if (hv === 'retain') people(S).forEach(function (p) { if (!E.isMe(S, p) && working(p)) { p.flight = Math.max(0, (p.flight || 0) - .003); bump(p, 'morale', .1); } });
    if (hv === 'develop') people(S).forEach(function (p) { if (!E.isMe(S, p) && working(p)) { var g = E.growSkill(S, p); if (g) E.addXpTo(S, p, g, 1 * p.potential); } });
    if (dv === 'develop') deptMembers(S, 'delivery').forEach(function (p) { var q = posOf(S, p); if (working(p) && q && !q.isMgr) { var g = E.growSkill(S, p); if (g) E.addXpTo(S, p, g, 6 * p.potential); } });
    /* one line per team: what they went for, and what came of it */
    var res = { sales: (won ? won + ' new client' + (won > 1 ? 's' : '') : 'no new client') + ', ' + adv + ' proposal' + (adv === 1 ? '' : 's') + (nlead ? ', a new lead' : '') + (lostN ? ', ' + lostN + ' client' + (lostN > 1 ? 's' : '') + ' lost' : '') + (sv === 'bigger' ? (S.dirSwing > 1 ? '; a big week' : '; a thin week') : ''),
      delivery: money(m.delivered) + ' delivered, ' + (m.cap ? (S.backlogTHB / m.cap).toFixed(1) : '0') + ' weeks of work waiting',
      fin: fv === 'collect' ? money(m.delivered * .01) + ' collected early' : fv === 'comply' ? 'compliance risk at ' + Math.round(S.meters.compliance) : fv === 'cost' ? money(m.cost * .008) + ' saved' : '',
      hr: hv === 'hire' ? 'more candidates for open seats' : hv === 'retain' ? 'people a little less likely to leave' : hv === 'develop' ? 'everyone grew a little' : '' };
    E.DIR_TEAMS.forEach(function (d) { var x = S.dirWk && S.dirWk[d]; if (!x || !x.v) return; var hp = x.head ? S.people[x.head] : null;
      log(S, 'team', E.unit(S, d).en + ' went for ' + dirName(d, x.v).toLowerCase() + ' (' + (x.by === 'you' ? 'your call' : hp ? first(hp.name) + '\'s call' : 'no head') + '): ' + res[d] + '.', { ic: 'target', pid: x.head, dir: d }); });
  };
  var newGame8 = E.newGame;
  E.newGame = function (seed) { var S = newGame8(seed); E.initClients(S); E.initDirs(S); return S; };
  var planMore8 = E.planMore;
  E.planMore = function (S) { if (S.dirs) E.dirWeek(S); planMore8(S); };

  /* ---------- Note 9: a journal of your decisions (game time, real time, no score) ---------- */
  var jd = 0; /* depth: only the outermost call is a decision; what it sets off inside is not */
  E.JKINDS = ['People', 'Hiring', 'Teams & clients', 'Events', 'Pay', 'Company', 'Focus', 'Your week'];
  function jOpen(S) {
    var k = [];
    (S.backlog || []).forEach(function (x) { k.push(['b:' + x.id, x.created]); });
    (S.inbox || []).forEach(function (x) { if (!x.done) k.push(['i:' + x.id, null]); });
    (S.cands || []).forEach(function (c) { k.push(['c:' + c.id, c.since]); });
    if (S.payrun && !S.payrun.approved) k.push(['pay:' + S.payrun.month, null]);
    return k;
  }
  /* when each open decision first came up: game time from the engine, real time once a screen showed it */
  E.jStamp = function (S, now) {
    var seen = S.jSeen || {}, next = {};
    jOpen(S).forEach(function (x) {
      var s = seen[x[0]];
      if (!s) { var old = x[1] != null && x[1] < S.week; s = { w: old ? x[1] : S.week, d: old ? 0 : Math.min(S.day, 4), t: null }; }
      if (now && !s.t) s.t = now;
      next[x[0]] = s;
    });
    S.jSeen = next;
  };
  E.jot = function (S, kind, text, key, came) {
    var J = S.journal || (S.journal = []), now = E.clock ? E.clock() : null, s = came || (key && S.jSeen ? S.jSeen[key] : null);
    J.push({ n: (S.nJ = (S.nJ || 0) + 1), w: S.week, d: Math.min(S.day, 4), k: kind, x: String(text), cw: s ? s.w : null, cd: s ? s.d : null, at: now, tk: now && s && s.t ? Math.max(0, Math.round((now - s.t) / 1000)) : null });
    if (J.length > 2000) J.splice(0, J.length - 2000);
  };
  E.jWait = function (j) { return j.cw == null ? null : Math.max(0, (j.w * 5 + j.d) - (j.cw * 5 + j.cd)); };
  function jwrap(name, kind, opt) {
    var f0 = E[name]; opt = opt || {}; if (!f0) return;
    E[name] = function (S) {
      if (jd || !S || !S.feed || S.noJot) return f0.apply(this, arguments);
      var a = arguments, n0 = S.nLog || 0, key = opt.key ? opt.key.apply(null, a) : null;
      var came = key && S.jSeen && S.jSeen[key] ? S.jSeen[key] : opt.came ? opt.came.apply(null, a) : null, pre = opt.pre ? opt.pre.apply(null, a) : null, r;
      jd++; try { r = f0.apply(this, a); } finally { jd--; }
      if (r === false || r === undefined && opt.needR || (r && r.err) || (opt.skip && opt.skip(r, a, pre))) return r;
      var lines = S.feed.filter(function (e) { return e.n > n0 && e.t !== 'money'; }).map(function (e) { return e.x; });
      var text = (opt.text ? opt.text(S, r, a, pre, lines) : null) || lines[0] || opt.dflt;
      if (text) E.jot(S, kind, text, key, came);
      return r;
    };
  }
  function pName(S, id) { return S.people[id] ? S.people[id].name : 'someone'; }
  function candOf(S, cid) { return (S.cands || []).filter(function (c) { return c.id === cid; })[0]; }
  function itemOf(S, id) { return (S.inbox || []).filter(function (x) { return x.id === id; })[0]; }
  var MODE9 = { attend: 'went yourself', delegate: 'sent someone', bundle: 'took someone with you', skip: 'nobody went' };
  /* people */
  jwrap('decide', 'People', { key: function (S, id) { return 'b:' + id; }, pre: function (S, id) { return S.backlog.filter(function (x) { return x.id === id; })[0]; },
    skip: function (r, a, pre) { return !pre; }, text: function (S, r, a, pre, lines) { return (a[2] === 2 ? 'Second option on: ' : a[2] ? 'Yes to: ' : 'No to: ') + E.backlogTitle(S, pre) + (lines[0] ? '. ' + lines[0] : ''); } });
  jwrap('decideCase', 'People', { key: function (S, id) { return 'b:' + id; }, pre: function (S, id) { return S.backlog.filter(function (x) { return x.id === id; })[0]; },
    skip: function (r, a, pre) { return !pre; }, text: function (S, r, a, pre, lines) { var c = E.CASES[pre.ev], ch = c && c.ch.filter(function (y) { return y.id === a[2]; })[0]; return E.caseTitle(S, pre) + ': ' + (ch ? ch.label : a[2]) + (lines[0] ? '. ' + lines[0] : ''); } });
  jwrap('decideTrain', 'People', { key: function (S, id) { return 'b:' + id; }, pre: function (S, id) { return S.backlog.filter(function (x) { return x.id === id; })[0]; },
    skip: function (r, a, pre) { return !pre; }, text: function (S, r, a, pre, lines) { return E.trainTitle(S, pre) + ': ' + ({ approve: 'approved', coach: 'coaching instead', decline: 'declined' }[a[2]] || a[2]) + '.'; } });
  jwrap('raise', 'People', { skip: function (r, a) { return a[3]; }, text: function (S, r, a) { return 'Gave ' + pName(S, a[1]) + ' a ' + Math.round((a[2] || 0) * 100) + '% raise.'; }, dflt: 'Gave a raise' });
  jwrap('fire', 'People', { dflt: 'Let someone go' });
  jwrap('order', 'People', { text: function (S, r, a, pre, lines) { return lines[0] || 'Order to ' + pName(S, a[2]) + ': ' + a[1]; } });
  jwrap('cancelOrder', 'People', { dflt: 'Called off an order' });
  jwrap('fixAssign', 'Teams & clients', { came: function (S, n) { var e = E.entry(S, n); return e ? { w: e.w, d: e.d, t: null } : null; }, text: function (S, r, a, pre, lines) { var e = E.entry(S, a[1]); return 'Handed to ' + pName(S, a[2]) + ': ' + (e ? e.x : 'a problem'); } });
  /* hiring */
  jwrap('hire', 'Hiring', { key: function (S, cid) { return 'c:' + cid; } });
  jwrap('rejectCand', 'Hiring', { key: function (S, cid) { return 'c:' + cid; }, pre: function (S, cid) { return candOf(S, cid); }, text: function (S, r, a, pre, lines) { return lines[0] || (pre ? 'Turned down ' + pre.person.name : 'Turned down a candidate'); } });
  jwrap('addPosition', 'Hiring', { dflt: 'Opened a new seat' });
  jwrap('closePosition', 'Hiring', { dflt: 'Closed a seat' });
  jwrap('requestMore', 'Hiring', { dflt: 'Asked for more candidates' });
  function bookText(S, b) {
    if (b.t === 'interview') { var c = candOf(S, b.cid), q = c ? S.pos[c.forPos] : null, wk = c ? S.week - c.since : 0;
      return 'Booked an interview with ' + (c ? c.person.name : 'a candidate') + (q ? ' for ' + q.title : '') + ', ' + (wk <= 0 ? 'the week they applied' : wk + (wk === 1 ? ' week' : ' weeks') + ' after they applied') + '.'; }
    if (b.t === 'paycheck') return 'Booked the line-by-line payroll check.';
    return null;
  }
  function bookKind(b) { return b && b.t === 'paycheck' ? 'Pay' : 'Hiring'; }
  ['setBlock', 'addBlock'].forEach(function (nm) {
    var f0 = E[nm];
    E[nm] = function (S, x, y) {
      var b = nm === 'setBlock' ? y : x;
      if (jd || !S || !S.feed || !b || (b.t !== 'interview' && b.t !== 'paycheck')) { jd++; try { return f0.apply(this, arguments); } finally { jd--; } }
      var key = b.t === 'interview' ? 'c:' + b.cid : S.payrun ? 'pay:' + S.payrun.month : null, came = key && S.jSeen ? S.jSeen[key] : null, r;
      jd++; try { r = f0.apply(this, arguments); } finally { jd--; }
      if (nm === 'setBlock' ? !r : r < 0) return r;
      var t = bookText(S, b); if (t) E.jot(S, bookKind(b), t, key, came);
      return r;
    };
  });
  /* teams and clients */
  jwrap('setDir', 'Teams & clients', {});
  jwrap('assignTasks', 'Teams & clients', { dflt: 'Moved tasks between people' });
  jwrap('assign', 'Teams & clients', { dflt: 'Moved someone to a new seat' });
  jwrap('unassignTask', 'Teams & clients', { dflt: 'Took a task off someone' });
  jwrap('setManager', 'Teams & clients', { dflt: 'Changed who reports to whom' });
  jwrap('setCover', 'Teams & clients', { dflt: 'Asked someone to cover a task' });
  /* events */
  jwrap('respondEvent', 'Events', { key: function (S, id) { return 'i:' + id; }, pre: function (S, id) { var it = itemOf(S, id); return it && !it.done ? it : null; }, skip: function (r, a, pre) { return !pre; },
    text: function (S, r, a, pre) { var ev = D.EVENT[pre.ev]; return (ev ? ev.title : 'Event') + ': ' + (a[2] === 'delegate' && a[3] ? 'sent ' + pName(S, a[3]) : a[2] === 'bundle' && a[3] ? 'went with ' + pName(S, a[3]) : MODE9[a[2]] || a[2]) + '.'; } });
  jwrap('postponeEvent', 'Events', { key: function (S, id) { return 'i:' + id; } });
  /* pay */
  jwrap('payApprove', 'Pay', { key: function (S) { return S.payrun ? 'pay:' + S.payrun.month : null; }, pre: function (S) { return S.payrun ? S.payrun.month : null; }, text: function (S, r, a, pre, lines) { return 'Approved payroll for month ' + pre + (S.payrun && S.payrun.checked ? ', after your check' : ', without a check') + '.'; } });
  jwrap('setBenefit', 'Pay', { dflt: 'Changed a benefit' });
  /* company */
  ['togglePolicy', 'setPolicy', 'followHq', 'copyPolicies'].forEach(function (nm) { jwrap(nm, 'Company', { dflt: 'Changed a policy' }); });
  jwrap('buyUpgrade', 'Company', { dflt: 'Bought an upgrade' });
  jwrap('upgradeOffice', 'Company', { dflt: 'Upgraded an office' });
  jwrap('openBranch', 'Company', { dflt: 'Opened a branch' });
  /* focus */
  jwrap('toggleFocus', 'Focus', { needR: false, text: function (S, r, a) { var nm = D.FOCUS_NAME[a[1]] || a[1]; return (S.focus.indexOf(a[1]) >= 0 ? 'Focus on ' : 'Dropped focus on ') + nm + '.'; } });
  jwrap('setObjective', 'Focus', {});
  jwrap('applyPreset', 'Your week', { dflt: 'Booked a preset' });
  /* the week as you planned it: where your blocks went, and your focus */
  E.weekLine = function (S) {
    var by = {}, own = {}, free = 0, n = 0;
    S.cal.forEach(function (b, i) {
      if (i >= 20) return;
      if (!b) { free++; return; }
      if (b.t === 'cont') b = S.cal[b.of]; if (!b) return;
      var t = E.describeBlock(S, b).type, nmT = D.BLOCK_TYPES[t] ? D.BLOCK_TYPES[t].en : 'Other'; by[nmT] = (by[nmT] || 0) + 1; n++;
      if (b.t === 'own' && b.task) { var ct = D.CEO_TASKS.filter(function (y) { return y.id === b.task; })[0]; if (ct) own[ct.name] = (own[ct.name] || 0) + 1; }
    });
    var parts = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).map(function (k) { return k + ' ' + by[k] + (k === 'Own work' && Object.keys(own).length ? ' (' + Object.keys(own).map(function (o) { return o + ' ' + own[o]; }).join(', ') + ')' : ''); });
    return (parts.length ? parts.join(', ') : 'Nothing booked') + ', ' + free + ' free' + (S.focus && S.focus.length ? '. Focus: ' + S.focus.map(function (f) { return D.FOCUS_NAME[f] || f; }).join(', ') : '') + '.';
  };
  var endWeek9 = E.endWeek;
  E.endWeek = function (S) { if (S.feed) E.jot(S, 'Your week', E.weekLine(S)); jd++; try { return endWeek9(S); } finally { jd--; } };
  var runDay9 = E.runDay;
  E.runDay = function (S) { var r; jd++; try { r = runDay9(S); } finally { jd--; } E.jStamp(S, null); return r; };
  var newGame9 = E.newGame;
  E.newGame = function (seed) { var S; jd++; try { S = newGame9(seed); } finally { jd--; } S.journal = []; S.nJ = 0; S.jSeen = {}; E.jStamp(S, null); return S; };

  /*V6-RULES*/

  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
