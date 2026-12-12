/* People Ops v0.4 - simulation engine, part 2: calendar, days, weeks, events, backlog, actions. */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = root.PO || require('./engine-core.js');
  var clamp = E.clamp, rnd = E.rnd, ri = E.ri, pick = E.pick, tie = E.tie, addTie = E.addTie, tkey = E.tkey, log = E.log, money = E.money;
  var sk = E.sk, has = E.has, working = E.working, people = E.people, posOf = E.posOf, holder = E.holder, mgrOf = E.mgrOf, deptMembers = E.deptMembers;
  var tierOf = E.tierOf, tierBonus = E.tierBonus, reveal = E.reveal, revealText = E.revealText, addUnc = E.addUnc;
  var pol = E.pol, upg = E.up, ben = E.ben, locOf = E.locOf, locOfUnit = E.locOfUnit, loc = E.loc, locPeople = E.locPeople, unitOrder = E.unitOrder;

  function copy(o) { return o ? JSON.parse(JSON.stringify(o)) : null; }
  function ceo(S) { return E.me(S); }
  function ceoFactor(S, skill) { var c = ceo(S); return (.7 + .1 * sk(c, skill)) * (c.stress > 75 ? .85 : 1); }
  function xpNeed(l) { return 60 + 40 * l; }
  function addXp(S, p, skill, x) {
    if (!p.skills[skill]) p.skills[skill] = { l: 0, xp: 0 };
    var s = p.skills[skill], up = false; s.xp += x * (skill === 'dec' && E.DEC_XP ? E.DEC_XP : 1);
    while (s.l < 5 && s.xp >= xpNeed(s.l)) { s.xp -= xpNeed(s.l); s.l++; up = true; }
    if (s.l >= 5) s.xp = 0;
    return up;
  }
  function growth(S, p) { return 1 + tierBonus(S, 'ldv', .25, .35, locOf(S, p)) + (S.upgrades.lms ? .2 : 0) + ([0, .1, .25][ben(S, 'training')] || 0); }
  function stop(S, why) { if (S.stops.indexOf(why) < 0) S.stops.push(why); }
  function findBacklog(S, kind, pid) { for (var i = 0; i < S.backlog.length; i++) if (S.backlog[i].kind === kind && (pid == null || S.backlog[i].pid === pid)) return S.backlog[i]; return null; }
  function dropBacklog(S, item) { var i = S.backlog.indexOf(item); if (i >= 0) S.backlog.splice(i, 1); }
  function pushBacklog(S, item) { S.nBacklog = (S.nBacklog || 0) + 1; item.id = 'b' + (++S.seq); item.created = S.week; item.done = item.done || 0; item.blocks = item.blocks || 1; S.backlog.push(item); if (item.kind !== 'req1on1' && item.kind !== 'pay' && item.kind !== 'probation' && item.kind !== 'support') stop(S, 'backlog'); return item; }

  /* ---------- calendar ---------- */
  /* v0.5: the standing week carries your own work only; conversations repeat through 1:1 series and policies */
  var TEMPLATABLE = { own: 1 };
  function validBlock(S, b) {
    if (!b) return true;
    if (b.pid && !working(S.people[b.pid]) && b.t !== 'retain') return false;
    if (b.t === 'retain' && !(S.people[b.pid] && S.people[b.pid].status === 'notice')) return false;
    if (b.t === 'interview' && !S.cands.some(function (c) { return c.id === b.cid; })) return false;
    if (b.t === 'learn' && S.practices[b.skill].tier >= 2) return false;
    if (b.t === 'embed' && S.practices[b.skill].tier !== 2) return false;
    if ((b.t === 'visit' || b.t === 'rollout') && !S.branch) return false;
    if (b.t === 'rollout' && (S.practices[b.skill].tier !== 2 || E.rolled(S, b.skill, b.loc))) return false;
    if (b.t === 'walk' && b.dept !== 'all' && !S.depts[b.dept]) return false;
    if (b.t === 'coffee') return (b.pids || []).filter(function (id) { return working(S.people[id]); }).length >= 2;
    if (b.t === 'diag') return (S.diag || []).some(function (d) { return d.id === b.id && !d.done; });
    if (b.t === 'fix') return !!E.fixable(S, E.entry(S, b.n), true);
    if (b.t === 'paycheck') return !!(S.payrun && !S.payrun.approved);
    return true;
  }
  E.validBlock = validBlock;
  E.describeBlock = function (S, b) {
    if (!b) return { type: 'free', label: 'Free', sub: 'Slack: absorbs interrupts, lowers your stress' };
    var n = function (id) { return S.people[id] ? S.people[id].name : 'someone'; };
    var s = function (id) { return D.SKILL[id] ? D.SKILL[id].en : id; };
    switch (b.t) {
      case 'own': var ct = D.CEO_TASKS.filter(function (x) { return x.id === b.task; })[0]; return { type: 'own', label: ct ? ct.name : 'Own work', sub: 'Own work' };
      case 'learn': return { type: 'self', label: 'Learn: ' + D.SKILL[b.skill].practice.en, sub: D.LEARN[b.how || 'peer'].en };
      case 'train': return { type: 'self', label: 'Train myself: ' + s(b.skill), sub: 'Self-development' };
      case 'one': return { type: 'care', label: '1:1 with ' + n(b.pid), sub: b.topic ? b.topic.label : 'Care', rep: !!b.series };
      case 'heads': return { type: 'care', label: 'Heads-up to ' + n(b.pid), sub: 'Before you see their people' };
      case 'relax': return { type: 'self', label: 'Relax', sub: 'Lowers your stress' };
      case 'fix': var fe = E.entry(S, b.n); return { type: 'own', label: 'Put right: ' + (fe ? E.short(fe.x) : 'a problem'), sub: 'Problem' };
      case 'paycheck': return { type: 'own', label: 'Check payroll line by line', sub: 'Stays once booked' };
      case 'walk': return { type: 'care', label: 'Walk the floor: ' + (b.dept === 'all' ? 'whole office' : E.unit(S, b.dept).en), sub: 'Care' };
      case 'recog': return { type: 'care', label: 'Recognise ' + n(b.pid), sub: 'Care' };
      case 'coach': return { type: 'develop', label: 'Coach ' + n(b.pid), sub: s(b.skill) };
      case 'review': return { type: 'develop', label: 'Performance review: ' + n(b.pid), sub: 'Develop' };
      case 'promo': return { type: 'develop', label: 'Promotion review: ' + n(b.pid), sub: 'Develop' };
      case 'probation': return { type: 'develop', label: 'Probation review: ' + n(b.pid), sub: 'Develop' };
      case 'interview': var c = S.cands.filter(function (x) { return x.id === b.cid; })[0]; return { type: 'org', label: 'Interview ' + (c ? c.person.name : 'candidate'), sub: 'Hiring' };
      case 'pay': return { type: 'org', label: 'Pay talk: ' + n(b.pid), sub: b.grant ? 'Grant 8% raise' : 'Decline, explain why' };
      case 'retain': return { type: 'org', label: 'Retention talk: ' + n(b.pid), sub: b.counter ? 'With 12% counter-offer' : 'No counter-offer' };
      case 'mediate': return { type: 'org', label: 'Mediate ' + n(b.pid) + ' and ' + n(b.pid2), sub: 'Conflict' };
      case 'grieve': return { type: 'org', label: 'Investigate complaint', sub: n(b.pid) + ' about ' + n(b.pid2) };
      case 'union': return { type: 'org', label: 'Union talks', sub: 'Strike notice' };
      case 'townhall': return { type: 'org', label: 'Town hall', sub: 'Double block' };
      case 'announce13': return { type: 'org', label: 'Short announcement', sub: 'Whole team' };
      case 'consult13': var q13 = S.th13 ? (S.th13.polQ || []).filter(function (x) { return x.id === b.q; })[0] : null; return { type: 'org', label: 'Ask the team: ' + (q13 ? q13.label : 'a change'), sub: 'Before a change' };
      case 'embed': return { type: 'org', label: 'Write into policy: ' + D.SKILL[b.skill].practice.en, sub: s(b.skill) };
      case 'prep': return { type: 'event', label: 'Prepare for event', sub: 'Better odds' };
      case 'cont': var hb0 = S.cal[b.of], d0 = hb0 ? E.describeBlock(S, hb0) : { type: 'free', label: '' }; return { type: d0.type, label: d0.label, sub: 'second half', cont: true };
      case 'coffee': var cn0 = (b.pids || []).map(n); return { type: 'care', label: 'Coffee chat: ' + cn0.map(function (x) { return x.split(' ')[0]; }).join(', '), sub: cn0.length + ' people' };
      case 'diag': return { type: 'own', label: 'Dig in: ' + E.diagTitle((S.diag || []).filter(function (d) { return d.id === b.id; })[0]), sub: 'Problem finding' };
      case 'mand': return { type: 'mand', label: E.mandLabel(S, b), sub: 'Fixed: ' + E.mandSource(b) };
      case 'visit': return { type: 'care', label: 'Visit ' + (S.branch ? S.branch.en : 'branch'), sub: 'Double block' };
      case 'rollout': return { type: 'org', label: 'Roll out at branch: ' + D.SKILL[b.skill].practice.en, sub: 'Double block' };
      case 'event': var it = S.inbox.filter(function (x) { return x.id === b.item; })[0]; return { type: 'event', label: it ? (it.def || D.EVENT[it.ev]).title : 'Event', sub: 'Fixed time' };
    }
    return { type: 'free', label: '?', sub: '' };
  };
  E.minIndex = function (S) { return S.phase === 'run' ? S.day * 4 : 0; };
  /* double blocks: two blocks back to back in the same half of the day, never across lunch */
  var DOUBLE = { townhall: 1, visit: 1, rollout: 1 }, DOUBLE_MAND = { townhallm: 1, checkins: 1, stratq: 1 };
  E.spanOf = function (b) { return b && (DOUBLE[b.t] || (b.t === 'mand' && DOUBLE_MAND[b.id])) ? 2 : 1; };
  E.headOf = function (S, i) { var c = S.cal[i]; return c && c.t === 'cont' ? c.of : i; };
  E.rawSet = function (S, at, b) { S.cal[at] = b; if (E.spanOf(b) === 2) { b.span = 2; S.cal[at + 1] = { t: 'cont', of: at }; } };
  function rawClear(S, i) { var hd = E.headOf(S, i), hb = S.cal[hd]; S.cal[hd] = null; if (hb && E.spanOf(hb) === 2) S.cal[hd + 1] = null; return hb; }
  E.rawClear = rawClear;
  function fixedAt(S, i) { var hb = S.cal[E.headOf(S, i)]; return !!hb && (hb.t === 'event' || hb.t === 'mand' || hb.t === 'paycheck'); }
  E.fixedAt = fixedAt;
  E.freeAt = function (S, from, span) {
    for (var i = Math.max(from || 0, E.minIndex(S)); i < 20; i++) {
      if (span === 2) { if (i % 2 === 0 && !S.cal[i] && !S.cal[i + 1]) return i; }
      else if (!S.cal[i]) return i;
    }
    return -1;
  };
  E.putFree = function (S, b, from) { var i = E.freeAt(S, from, E.spanOf(b)); if (i >= 0) E.rawSet(S, i, b); return i; };
  E.setBlock = function (S, i, b) {
    if (i < E.minIndex(S) || i > 19) return false;
    if (!b) { if (!S.cal[i]) return true; if (fixedAt(S, i)) return false; rawClear(S, i); return true; }
    var span = E.spanOf(b), at = span === 2 ? i - (i % 2) : i, k;
    if (at < E.minIndex(S)) return false;
    for (k = 0; k < span; k++) if (S.cal[at + k] && fixedAt(S, at + k)) return false;
    if (E.canPlace(S, b, at).err) return false;
    for (k = 0; k < span; k++) if (S.cal[at + k]) rawClear(S, at + k);
    E.rawSet(S, at, copy(b));
    if (S.phase === 'run' && (b.pid || b.pids)) S.cal[at].short = true;
    return true;
  };
  E.nextFree = function (S, from) { return E.freeAt(S, from, 1); };
  E.addBlock = function (S, b) {
    var span = E.spanOf(b);
    for (var i = E.minIndex(S); i < 20; i++) { if (span === 2 ? (i % 2 || S.cal[i] || S.cal[i + 1]) : S.cal[i]) continue; if (E.setBlock(S, i, b)) return i; }
    return -1;
  };
  E.saveTemplate = function (S) {
    S.tpl = S.cal.map(function (b) { if (!b) return null; var hb = b.t === 'cont' ? S.cal[b.of] : b; return hb && TEMPLATABLE[hb.t] ? copy(b) : null; });
  };
  E.clearWeek = function (S) { for (var i = E.minIndex(S); i < 20; i++) if (S.cal[i] && !fixedAt(S, i)) S.cal[i] = null; };
  E.ownPlanned = function (S) {
    var out = {}; D.CEO_TASKS.forEach(function (c) { out[c.id] = 0; });
    S.cal.forEach(function (b) { if (b && b.t === 'own') out[b.task] = (out[b.task] || 0) + 1; });
    return out;
  };

  /* ---------- events on the calendar ---------- */
  function placeEvent(S, item) {
    var ev = item.def || D.EVENT[item.ev], start = item.day * 4 + item.slot, fixed = [];
    for (var i = start; i < start + ev.blocks && i < 20; i++) {
      if (S.cal[i]) {
        var hd = E.headOf(S, i), hb = S.cal[hd];
        if (hb && hb.t !== 'event') { rawClear(S, i); if (hb.t === 'mand') fixed.push(hb); else { S.bumped.push({ i: hd, b: hb, item: item.id }); log(S, 'info', 'An event took the slot of: ' + E.describeBlock(S, hb).label + '. Book it again if you still want it.', { ic: 'swap' }); } }
      }
      S.cal[i] = { t: 'event', item: item.id };
    }
    fixed.forEach(function (m) { if (E.putFree(S, m, start) < 0) E.putFree(S, m, 0); });
  }
  function unplaceEvent(S, item) {
    for (var i = 0; i < 20; i++) if (S.cal[i] && S.cal[i].t === 'event' && S.cal[i].item === item.id) S.cal[i] = null;
    var keep = [];
    S.bumped.forEach(function (x) {
      if (x.item !== item.id) { keep.push(x); return; }
      if (x.i >= E.minIndex(S) && validBlock(S, x.b) && !S.cal[x.i] && (E.spanOf(x.b) === 1 || !S.cal[x.i + 1])) E.rawSet(S, x.i, x.b);
    });
    S.bumped = keep;
  }
  /* mode: attend (you go), bundle (you go and bring someone), delegate (you send someone), skip */
  E.respondEvent = function (S, itemId, mode, who) {
    var item = S.inbox.filter(function (x) { return x.id === itemId; })[0]; if (!item || item.done) return;
    unplaceEvent(S, item);
    var bundle = mode === 'bundle' && who;
    item.mode = mode === 'bundle' ? 'attend' : mode; item.bundle = !!bundle;
    item.delegate = mode === 'delegate' ? who : null; item.extra = bundle ? [who] : [];
    if (item.mode === 'attend') placeEvent(S, item);
    if (S.pending === itemId) S.pending = null;
    E.refreshLoads(S);
  };
  E.delegates = function (S, item) {
    var ev = item.def || D.EVENT[item.ev];
    return people(S).filter(function (p) { return working(p) && (p.lvl >= 4 || sk(p, ev.skill) >= 3); })
      .sort(function (a, b) { return E.momentScore(S, b, ev.skill) - E.momentScore(S, a, ev.skill); }).slice(0, 8);
  };
  function chooseEvent(S, urgent) {
    var c = D.EVENTS.filter(function (e) { return !!e.urgent === urgent && (S.cool[e.id] || 0) <= S.week; });
    if (!c.length) return null;
    var tot = 0; var ws = c.map(function (e) { var w = e.weight * (e.id.indexOf('gov') === 0 ? 1 + S.meters.compliance / 50 : 1); tot += w; return w; });
    var r = rnd(S) * tot;
    for (var i = 0; i < c.length; i++) { r -= ws[i]; if (r <= 0) return c[i]; }
    return c[c.length - 1];
  }
  function newItem(S, ev, day, slot) {
    return { id: 'e' + (++S.seq), ev: ev.id, day: day, slot: slot, mode: 'attend', delegate: null, prep: 0, noise: rnd(S), done: false };
  }
  function resolveEvent(S, item) {
    if (item.done) return;
    var ev = item.def || D.EVENT[item.ev], out, fx, o = null;
    if (item.mode === 'skip') { out = 'skip'; fx = ev.optional ? {} : ev.lose; }
    else {
      /* whoever you send or bring has their own week: if the time clashes, they move their work */
      var sent = (item.mode === 'delegate' && item.delegate ? [item.delegate] : []).concat(item.extra || []), s0 = (item.day || 0) * 4 + (item.slot || 0);
      sent.forEach(function (id) {
        var sp = S.people[id]; if (!working(sp) || !sp.busy) return;
        for (var k = 0; k < (ev.blocks || 1); k++) if (sp.busy.indexOf(s0 + k) >= 0) { var cn = clash(S, sp, s0 + k, false); if (cn) log(S, 'people', cn.replace('to make the time', 'to be at ' + ev.title)); break; }
      });
      o = E.eventOdds(S, item);
      var r = rnd(S); out = r < o.odds ? 'win' : r < o.odds + .22 ? 'part' : 'lose'; fx = ev[out];
      E.eventCast(S, item).forEach(function (c) { if (c.p && !E.isMe(S, c.p)) c.p.k = clamp(c.p.k + .1, 0, 1); });
      (item.extra || []).forEach(function (id) { var x = S.people[id]; if (!working(x)) return; addXp(S, x, ev.skill, 10 * x.potential); x.trustCeo = clamp(x.trustCeo + 2, 0, 100); if (out === 'win') x.morale = clamp(x.morale + 1.5, 0, 100); });
    }
    E.applyFx(S, fx);
    if (item.onResult) E[item.onResult](S, item, out);
    item.done = true; item.result = out;
    S.evlog = S.evlog || []; S.evlog.push({ w: S.week, ev: ev.id || item.ev, title: ev.title, out: out, skill: ev.skill, who: (item.mode === 'delegate' && item.delegate ? [item.delegate] : []).concat(item.extra || []), team: ev.team || [] }); if (S.evlog.length > 12) S.evlog.shift();
    var word = { win: 'Success', part: 'Partial result', lose: 'Failed', skip: ev.optional ? 'Passed on it' : 'Nobody went' }[out];
    var txt = E.fxText(fx);
    S.lastResults.push({ title: ev.title, out: out, word: word, odds: o ? o.odds : null, lo: o ? o.lo : null, hi: o ? o.hi : null, parts: o ? o.parts : [], notes: o ? o.notes : [],
      fx: txt, week: S.week, mode: item.mode, type: ev.type, skill: ev.skill });
    log(S, out === 'win' ? 'good' : out === 'part' ? 'info' : (out === 'skip' && ev.optional) ? 'info' : 'bad', ev.title + ': ' + word + (txt ? ' (' + txt + ')' : '') + '.');
  }

  /* ---------- who talks to whom this week ---------- */
  function buildPairs(S) {
    var map = {}, all = people(S).filter(working);
    function put(a, b, r) { if (a === b) return; var k = tkey(a, b); if (!map[k] || map[k] < r) map[k] = r; }
    for (var i = 0; i < all.length; i++) for (var j = i + 1; j < all.length; j++) {
      var a = all[i], b = all[j];
      if (a.dept === b.dept) {
        var r = .6 * (1 - .07 * pol(S, locOf(S, a), 'hybrid')); if (has(a, 'private')) r *= .55; if (has(b, 'private')) r *= .55; if (has(a, 'friendly') || has(b, 'friendly')) r *= 1.25;
        put(a.id, b.id, r);
      }
    }
    S.order.forEach(function (id) {
      var q = S.pos[id];
      q.tasks.forEach(function (t) {
        if (!t.with) return;
        var d = E.doerOf(S, q, t), c = E.contactOf(S, q, t);
        if (d && c && working(c)) put(d.id, c.id, .35);
      });
    });
    all.forEach(function (p) {
      if (p.d.e > 68 || has(p, 'friendly')) {
        var others = all.filter(function (o) { return o.dept !== p.dept && locOf(S, o) === locOf(S, p); });
        var pl = locOf(S, p), rate = .3 * (upg(S, 'pantry', pl) ? 1.4 : 1) * (upg(S, 'canteen', pl) ? 1.5 : 1) * (1 - .12 * pol(S, pl, 'hybrid'));
        for (var n = 0; n < 2 && others.length; n++) put(p.id, others.splice(Math.floor(rnd(S) * others.length), 1)[0].id, rate);
      }
    });
    S.pairs = Object.keys(map).map(function (k) { var ab = k.split('|'); return [ab[0], ab[1], map[k]]; });
  }
  function pPositive(S, a, b) {
    var t = tie(S, a.id, b.id);
    var x = .68 + (a.d.a + b.d.a - 100) / 350 + (a.d.s + b.d.s - 100) / 600 + t / 350;
    x -= (Math.max(0, a.stress - 60) + Math.max(0, b.stress - 60)) / 400;
    var sim = 1 - (Math.abs(a.d.e - b.d.e) + Math.abs(a.d.o - b.d.o) + Math.abs(a.d.c - b.d.c)) / 300;
    x += (sim - .5) * .12;
    [a, b].forEach(function (p) {
      if (has(p, 'calm')) x += .06; if (has(p, 'friendly')) x += .05;
      if (has(p, 'hothead') && p.stress > 65 && !(p.warned > S.week)) x -= .16 * [1, .85, .5][pol(S, locOf(S, p), 'conduct')];
    });
    if (has(a, 'ego') && has(b, 'ego')) x -= .15;
    if (has(a, 'nosy') && has(b, 'nosy')) x += .1;
    if ((has(a, 'straight') && has(b, 'krengjai')) || (has(b, 'straight') && has(a, 'krengjai'))) x -= .1;
    if (upg(S, 'pantry', locOf(S, a))) x += .02;
    x -= S.meters.uncertainty / 1000;
    return clamp(x, .08, .97);
  }
  function interact(S, a, b) {
    if (rnd(S) < pPositive(S, a, b)) {
      addTie(S, a.id, b.id, (2.5 + rnd(S) * 2.5) * (has(a, 'friendly') || has(b, 'friendly') ? 1.25 : 1));
      a.morale = clamp(a.morale + .25, 0, 100); b.morale = clamp(b.morale + .25, 0, 100); a.wk.pos++; b.wk.pos++;
    } else {
      var dmg = (6 + rnd(S) * 5) * (1 - tierBonus(S, 'erl', .25, .35, locOf(S, a)));
      var hot = (has(a, 'hothead') && a.stress > 65) ? a : (has(b, 'hothead') && b.stress > 65) ? b : null;
      if (hot && !(hot.warned > S.week)) {
        dmg += 4; var other = hot === a ? b : a;
        if (rnd(S) < .3 && hot.blewWeek !== S.week) { hot.blewWeek = S.week; if (hot.warnAt != null && S.week > hot.warnAt && S.week - hot.warnAt <= 52) hot.repeatAt = S.week; log(S, 'bad', hot.name + ' blew up at ' + other.name + (hot.repeatAt === S.week ? ', after a written warning in week ' + hot.warnAt : '') + '.'); if (hot.seen.indexOf('hothead') < 0 && rnd(S) < .5) hot.seen.push('hothead'); }
      }
      addTie(S, a.id, b.id, -dmg);
      a.morale = clamp(a.morale - .6, 0, 100); b.morale = clamp(b.morale - .6, 0, 100);
      a.stress = clamp(a.stress + .5, 0, 100); b.stress = clamp(b.stress + .5, 0, 100); a.wk.neg++; b.wk.neg++;
    }
  }

  /* ---------- week start ---------- */
  E.planWeek = function (S) {
    S.day = 0; S.phase = 'plan'; S.pending = null;
    /* v0.5: a worn-down week has fewer usable blocks. Plan freely first, then trim to the cap. */
    var capN = S.usableNext == null ? 20 : S.usableNext; S.usable = 20; S.usableNext = null;
    S.stops = S.stops || [];
    S.cal = S.tpl.map(function (b) { return b && validBlock(S, b) ? copy(b) : null; });
    for (var ti = 0; ti < 20; ti++) {
      var tb = S.cal[ti]; if (!tb) continue;
      if (tb.t === 'cont') { if (!(S.cal[tb.of] && E.spanOf(S.cal[tb.of]) === 2)) S.cal[ti] = null; }
      else if (E.spanOf(tb) === 2) { if (ti % 2) S.cal[ti] = null; else S.cal[ti + 1] = { t: 'cont', of: ti }; }
    }
    S.bumped = [];
    S.wk = { own: {}, townhall: 0, signal: {}, union: 0, mand: {}, visit: 0 };
    people(S).forEach(function (p) { p.observed = false; p.wk = { ok: 0, fail: 0, pos: 0, neg: 0, load: E.loadOf(S, p), moved: 0, m0: p.morale }; });
    E.genBusy(S);
    for (var ci = 0; ci < 20; ci++) if (S.cal[ci] && E.canPlace(S, S.cal[ci], ci).err) S.cal[ci] = null;
    E.placeMand(S);
    S.inbox = []; S.urgent = null;
    if (S.week >= 2 && rnd(S) < .4) {
      var ev = chooseEvent(S, false);
      if (ev) {
        var item = newItem(S, ev, ri(S, 1, 4), pick(S, [0, 2]));
        S.inbox.push(item); placeEvent(S, item); S.cool[ev.id] = S.week + ev.cool; stop(S, 'event');
        log(S, 'event', 'On your calendar: ' + ev.title + ' (' + D.DAYS[item.day] + ' ' + D.SLOTS[item.slot] + ', ' + ev.blocks + ' block' + (ev.blocks > 1 ? 's' : '') + ').');
      }
    }
    if (S.week >= 3 && rnd(S) < .22) {
      var ev2 = chooseEvent(S, true);
      if (ev2) { S.urgent = { ev: ev2.id, day: ri(S, 1, 4) }; S.cool[ev2.id] = S.week + ev2.cool; }
    }
    /* repeating 1:1s book themselves last, around the events already on the calendar */
    E.planMore(S);
    S.backlog.forEach(function (x) {
      var need = x.kind === 'union' ? x.blocks - x.done : 1;
      if (x.due <= S.week && E.backlogPlanned(S, x) < need && S.opts.stopBacklog) stop(S, 'due');
    });
    S.usable = capN; if (E.trimToCap) E.trimToCap(S);
    buildPairs(S);
  };
  E.refreshLoads = function (S) { people(S).forEach(function (p) { p.wk.load = E.loadOf(S, p); }); };

  /* ---------- what each calendar block does ---------- */
  function wasted(S, why) { log(S, 'info', 'A block went unused: ' + why + '.'); }
  function signal(S, dept) { if (S.depts[dept]) S.wk.signal[dept] = (S.wk.signal[dept] || 0) + 1; }
  var WITH_PERSON = { heads: 1, one: 1, recog: 1, coach: 1, review: 1, promo: 1, probation: 1, pay: 1, retain: 1, mediate: 1, coffee: 1 };
  /* you booked someone while they were busy: they move their own work, and react by character */
  function clash(S, p, i, short) {
    if (!working(p)) return '';
    var busy = p.busy && p.busy.indexOf(i) >= 0;
    if (!busy && !short) return '';
    var m = 0, t = 0, st = 0, note = '';
    if (busy) {
      p.wk.moved = (p.wk.moved || 0) + 1; m = -1; t = -1; st = 3;
      note = p.name + ' moved their own work to make the time';
      if (has(p, 'krengjai')) { m = 0; t = 0; st = 6; note += ' and said it was no problem'; }
      else if (has(p, 'ego') || has(p, 'hothead')) { m = -3; t = -3; note += ', and let you know it'; }
      else if (has(p, 'stickler') || has(p, 'meticulous')) { m = -2; st = 5; note += ', which threw out their plan for the day'; }
      else if (has(p, 'easygoing') || has(p, 'calm')) { m = 0; t = 0; st = 1; note += ' without fuss'; }
      note += '.';
    }
    if (short) {
      var sm = has(p, 'stickler') || has(p, 'worrier') ? -2 : has(p, 'easygoing') || has(p, 'calm') ? 0 : -.6;
      m += sm; if (has(p, 'worrier')) st += 3;
      if (sm <= -2) note += (note ? ' ' : p.name + ': ') + 'The change of time at short notice unsettled them.';
    }
    p.morale = clamp(p.morale + m, 0, 100); p.trustCeo = clamp(p.trustCeo + t, 0, 100); p.stress = clamp(p.stress + st, 0, 100);
    return note;
  }
  /* you met someone over their manager's head: some managers mind */
  function skipUpset(S, p) {
    var m = mgrOf(S, p); if (E.isMe(S, m) || !working(m) || m.skipWeek === S.week) return '';
    if (m.toldWeek === S.week) return '';
    var soft = tierOf(S, 'int') >= 2 ? .5 : 1, t = 0, mo = 0, st = 0, why = '';
    if (has(m, 'ego')) { t = -4; mo = -2; why = 'ego'; }
    else if (has(m, 'politician')) { t = -2.5; why = 'politician'; }
    else if (has(m, 'worrier')) { t = -1; st = 4; why = 'worrier'; }
    else if (has(m, 'stickler')) { t = -1.5; why = 'stickler'; }
    else if (m.trustCeo < 40) t = -1.5;
    else return '';
    m.skipWeek = S.week;
    m.trustCeo = clamp(m.trustCeo + t * soft, 0, 100); m.morale = clamp(m.morale + mo * soft, 0, 100); m.stress = clamp(m.stress + st * soft, 0, 100);
    if (why && m.seen.indexOf(why) < 0 && rnd(S) < .4) m.seen.push(why);
    return m.name + (why && m.seen.indexOf(why) >= 0 ? ' (' + D.TRAIT[why].en + ')' : '') + ' noticed you went over their head to see ' + p.name + (st ? ', and worries what it means.' : ', and did not like it.');
  }
  E.skipRisk = function (S, p) { var m = mgrOf(S, p); return !E.isMe(S, m) && working(m) ? m : null; };
  /* every log line written while a block plays out carries that block's icon and person */
  function applyBlock(S, b, i) { S.ctx = { ic: D.BLOCK_IC[b.t] || null, pid: b.pid || null }; try { applyBlock0(S, b, i); } finally { S.ctx = null; } }
  function applyBlock0(S, b, i) {
    var c = ceo(S), p = b.pid ? S.people[b.pid] : null, msg, out, pr, odds;
    if (WITH_PERSON[b.t]) {
      var cn = [b.pid, b.pid2].concat(b.pids || []).map(function (id) { return id ? clash(S, S.people[id], i, b.short) : ''; }).filter(function (x) { return x; }).join(' ');
      if (cn) log(S, 'people', cn);
      if (p && working(p)) E.sawLoad(S, p);
    }
    switch (b.t) {
      case 'own':
        S.wk.own[b.task] = (S.wk.own[b.task] || 0) + 1;
        /* strategy and management time slowly works out what is wrong with the company */
        if (b.task === 'strategy' || b.task === 'mgmt') E.diagTick(S, .05, c);
        if (b.task === 'mgmt') { E.directReports(S).forEach(function (m) { E.sawLoad(S, m); }); E.talk(S, { all: true, via: 'the management meeting' }); }
        break;
      case 'learn':
        pr = S.practices[b.skill]; var how = D.LEARN[b.how] ? b.how : 'peer', LM = D.LEARN[how], src = '';
        if (pr.tier >= 2) { wasted(S, D.SKILL[b.skill].practice.en + ' is already learned'); break; }
        if (how === 'peer') {
          var en = E.enablerFor(S, b.skill);
          if (!en) { wasted(S, 'nobody in the company can teach ' + D.SKILL[b.skill].en + ' yet. A course does not need a teacher'); break; }
          en.trustCeo = clamp(en.trustCeo + 2, 0, 100); en.observed = true; src = ' from ' + en.name;
        } else {
          pr.paid = pr.paid || {};
          if (!pr.paid[how]) { var fee = E.courseCost(S, how); S.cash -= fee; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + fee; pr.paid[how] = true; log(S, 'money', LM.en + ' booked for ' + D.SKILL[b.skill].practice.en + ': ' + money(fee) + '.'); }
          src = how === 'online' ? ' online' : ' on an onsite course';
        }
        pr.learn += 1 / LM.blocks;
        if (pr.learn >= .999) {
          pr.tier = 2; pr.learn = 1;
          log(S, 'good', 'Unlocked: ' + D.SKILL[b.skill].practice.en + ' is now Trained. ' + D.SKILL[b.skill].practice.fx + (E.enablerFor(S, b.skill) ? '' : ' It runs at half strength until someone in the company holds ' + D.SKILL[b.skill].en + ' at level 3.'));
          if (S.phase === 'run') E.placeMand(S);
        } else log(S, 'info', 'You learn ' + D.SKILL[b.skill].practice.en + src + ' (' + Math.round(pr.learn * 100) + '%).');
        break;
      case 'embed':
        pr = S.practices[b.skill];
        if (pr.tier !== 2 || tierOf(S, b.skill) < 2) { wasted(S, D.SKILL[b.skill].practice.en + ' cannot be written into policy right now'); break; }
        pr.embed += 1 / D.EMBED_BLOCKS;
        if (pr.embed >= .999) { pr.tier = 3; pr.embed = 1; log(S, 'good', D.SKILL[b.skill].practice.en + ' is now Embedded: written into policy, it survives people leaving.'); }
        else log(S, 'info', 'Writing ' + D.SKILL[b.skill].practice.en + ' into policy (' + Math.round(pr.embed * 100) + '%).');
        break;
      case 'train':
        if (addXp(S, c, b.skill, 45)) log(S, 'good', 'Your ' + D.SKILL[b.skill].en + ' reached level ' + sk(c, b.skill) + '.');
        break;
      case 'one':
        if (!working(p)) { wasted(S, '1:1 partner unavailable'); break; }
        var remote = locOf(S, p) !== 'hq' && !(S.wk.visit > 0);
        var mult = (tierOf(S, 'int') >= 2 ? 1.3 : 1) * (has(p, 'ego') ? .7 : 1) * (has(p, 'private') ? .85 : 1) * ceoFactor(S, 'int') / .9 * (remote ? .75 : 1);
        var wm = b.skip === 'with' ? mgrOf(S, p) : null; if (wm && (E.isMe(S, wm) || !working(wm))) wm = null; if (wm) mult *= .6;
        p.trustCeo = clamp(p.trustCeo + 6 * mult, 0, 100); p.morale = clamp(p.morale + 2, 0, 100); p.k = clamp(p.k + .15, 0, 1); p.observed = true; signal(S, p.dept); p.lastOne = S.week;
        msg = '1:1 with ' + p.name + (remote ? ' by video call.' : '.');
        if (rnd(S) < (tierOf(S, 'int') >= 2 ? .85 : .6) * (wm ? .25 : 1)) { out = reveal(S, p, 1); if (out.length) msg += ' You learn: ' + revealText(p, out) + '.'; }
        if (!wm && has(p, 'krengjai') && p.trustCeo >= 55 && p.stress > 60) msg += ' They finally admit they are overloaded.';
        var rq = findBacklog(S, 'req1on1', p.id);
        if (rq) { dropBacklog(S, rq); p.trustCeo = clamp(p.trustCeo + 4, 0, 100); msg += ' Their request is answered.'; }
        if (wm) { msg += ' ' + wm.name + ' sat in, so ' + p.name.split(' ')[0] + ' kept it safe.'; p.trustMgr = clamp(p.trustMgr + 1.5, 0, 100); }
        else { var su = skipUpset(S, p); if (su) msg += ' ' + su; }
        log(S, 'people', msg); if (!wm || rnd(S) < .3) E.talk(S, { p: p, via: 'your 1:1 with ' + p.name }); if (!wm || rnd(S) < .5 || (b.topic && (/13$/.test(b.topic.k) || b.topic.pr))) E.oneTopic(S, p, b.topic); break;
      case 'walk':
        if (b.dept === 'all') {   /* v0.9: a small office is one room: one walk sees every team at head office */
          var hqd = E.hqTeams(S), mw = [];
          hqd.forEach(function (d) { var ms = deptMembers(S, d); mw = mw.concat(ms); ms.forEach(function (m) { m.morale = clamp(m.morale + .5, 0, 100); m.observed = true; m.k = clamp(m.k + .03, 0, 1); }); S.depts[d].align = clamp(S.depts[d].align + 1.2, 0, 100); signal(S, d); });
          msg = 'You walk the whole office.';
          if (mw.length && rnd(S) < .35) { var mw1 = pick(S, mw); out = reveal(S, mw1, 1); if (out.length) msg += ' You notice ' + mw1.name + ': ' + revealText(mw1, out) + '.'; }
          mw.forEach(function (m) { E.sawLoad(S, m); });
          log(S, 'people', msg); hqd.forEach(function (d) { E.talk(S, { dept: d, via: 'walking the office' }); }); break;
        }
        var mem = deptMembers(S, b.dept);
        mem.forEach(function (m) { m.morale = clamp(m.morale + .5, 0, 100); m.observed = true; m.k = clamp(m.k + .03, 0, 1); });
        if (S.depts[b.dept]) S.depts[b.dept].align = clamp(S.depts[b.dept].align + 1.2, 0, 100);
        signal(S, b.dept); msg = 'You walk the floor in ' + E.unit(S, b.dept).en + '.';
        if (mem.length && rnd(S) < .35) { var m1 = pick(S, mem); out = reveal(S, m1, 1); if (out.length) msg += ' You notice ' + m1.name + ': ' + revealText(m1, out) + '.'; }
        mem.forEach(function (m) { E.sawLoad(S, m); });
        log(S, 'people', msg); E.talk(S, { dept: b.dept, via: 'walking the floor in ' + E.unit(S, b.dept).en }); break;
      case 'recog':
        if (!working(p)) { wasted(S, 'person unavailable'); break; }
        var gain = S.week - p.lastRecog < 4 ? 2 : 5; p.morale = clamp(p.morale + gain, 0, 100); p.lastRecog = S.week; signal(S, p.dept);
        var good = (p.lastRate == null ? 1 : p.lastRate) >= .8;
        deptMembers(S, p.dept).forEach(function (m) { if (m.id === p.id) return; if (good) m.morale = clamp(m.morale + .4, 0, 100); else m.morale = clamp(m.morale - (has(m, 'envious') ? 2.5 : .6), 0, 100); });
        log(S, 'people', 'You recognise ' + p.name + ' in front of the team.' + (good ? '' : ' Some teammates raise an eyebrow: the results were not there.')); break;
      case 'coach':
        if (!working(p)) { wasted(S, 'person unavailable'); break; }
        var g = 30 * p.potential * (tierOf(S, 'coa') >= 2 ? 1.5 : 1) * ceoFactor(S, 'coa') * (has(p, 'ego') ? .5 : 1) * growth(S, p) * (upg(S, 'trainroom', locOf(S, p)) ? 1.1 : 1);
        var up = addXp(S, p, b.skill, g); p.trustCeo = clamp(p.trustCeo + 3, 0, 100); p.observed = true; signal(S, p.dept);
        if (D.SKILL[b.skill].cat === 'lead') p.groomed++;
        log(S, up ? 'good' : 'people', 'You coach ' + p.name + ' on ' + D.SKILL[b.skill].en + (up ? ': now level ' + sk(p, b.skill) + '.' : '.') + (has(p, 'ego') && p.seen.indexOf('ego') >= 0 ? ' It only half lands.' : '')); break;
      case 'review':
        if (!working(p)) { wasted(S, 'person unavailable'); break; }
        p.k = 1; p.observed = true; out = reveal(S, p, 1); signal(S, p.dept);
        var rate = p.lastRate == null ? 1 : p.lastRate, wellRun = rnd(S) < .45 + .1 * sk(c, 'com');
        p.morale = clamp(p.morale + (rate >= .8 ? (wellRun ? 5 : 2) : (wellRun ? 1 : -5)), 0, 100);
        if (S.depts[p.dept]) S.depts[p.dept].align = clamp(S.depts[p.dept].align + 1, 0, 100);
        msg = 'Performance review of ' + p.name + ': ' + Math.round(rate * 100) + '% of tasks landed last week.' + (out.length ? ' You learn: ' + revealText(p, out) + '.' : '') + (rate < .8 && !wellRun ? ' The conversation went badly.' : '');
        if (!E.inWindow(S, locOf(S, p))) {
          /* outside the review period a review reads as a signal that something is wrong */
          var decent = rate >= .8, aw = decent ? -2 : -1;
          if (has(p, 'worrier')) { aw -= 2; p.stress = clamp(p.stress + 6, 0, 100); }
          if (has(p, 'easygoing') || has(p, 'calm')) aw += 1;
          p.morale = clamp(p.morale + aw, 0, 100); p.glow += aw; if (decent) p.trustCeo = clamp(p.trustCeo - 2, 0, 100);
          deptMembers(S, p.dept).forEach(function (m) { if (m.id !== p.id && (has(m, 'worrier') || has(m, 'nosy') || has(m, 'gossip'))) m.morale = clamp(m.morale - .8, 0, 100); });
          addUnc(S, 1);
          msg += ' It is outside the review period: ' + (decent ? p.name + ' wonders what they did wrong.' : 'the team reads it as a warning.');
        }
        log(S, 'people', msg); break;
      case 'promo':
        if (!working(p)) { wasted(S, 'person unavailable'); break; }
        p.promoReview = S.week; p.k = Math.max(p.k, .8); p.mgrSeen = true; out = reveal(S, p, 1);
        var me = E.mgrEff(S, p);
        msg = 'Promotion review of ' + p.name + ': manager potential looks ' + (me >= .55 ? 'strong' : me >= .4 ? 'solid' : 'weak') + '.' + (out.length ? ' You learn: ' + revealText(p, out) + '.' : '');
        p.promoHope = S.week; p.promoOut = !E.inWindow(S, locOf(S, p));
        if (p.promoOut) {
          deptMembers(S, p.dept).forEach(function (m) { if (m.id !== p.id && (has(m, 'gogetter') || has(m, 'envious') || has(m, 'politician'))) m.morale = clamp(m.morale - 1.2, 0, 100); });
          addUnc(S, 1);
          msg += ' It is outside the review period: word gets round, and ' + p.name + ' now expects an answer within 8 weeks.';
        }
        log(S, 'people', msg); break;
      case 'probation':
        if (!working(p)) { wasted(S, 'person unavailable'); break; }
        p.k = 1; out = reveal(S, p, 5); var pb = findBacklog(S, 'probation', p.id); if (pb) dropBacklog(S, pb);
        log(S, 'people', 'Probation review of ' + p.name + '.' + (out.length ? ' You now see: ' + revealText(p, out) + '.' : '') + ' Keep or release them from their profile.'); break;
      case 'interview':
        var cand = S.cands.filter(function (x) { return x.id === b.cid; })[0];
        if (!cand) { wasted(S, 'candidate no longer available'); break; }
        var io = E.interviewOdds(S), tr = io.tier, acc = io.acc, n = io.n, cp = cand.person, got = [];
        for (var i = 0; i < n; i++) {
          var hidden = cp.traits.filter(function (t) { return cp.seen.indexOf(t) < 0; });
          if (!hidden.length) break;
          if (rnd(S) < acc) { var t1 = pick(S, hidden); cp.seen.push(t1); got.push(D.TRAIT[t1].en); }
          else {
            var wrongs = D.TRAITS.filter(function (t) { return cp.traits.indexOf(t.id) < 0 && cp.misread.indexOf(t.id) < 0 && t.tone !== 'bad'; });
            var w = pick(S, wrongs).id; cp.misread.push(w); got.push(D.TRAIT[w].en);
          }
        }
        if (tr >= 2) { for (var k in cp.skills) cand.claimed[k] = cp.skills[k].l; for (var k2 in cand.claimed) if (!cp.skills[k2]) delete cand.claimed[k2]; cand.verified = true; }
        cand.interviewed = true; cp.k = clamp(cp.k + .25, 0, 1);
        log(S, 'people', 'Interview with ' + cp.name + ' (' + D.TIERS[tr].en + '): they come across as ' + (got.join(', ') || 'hard to read') + '.' + (tr === 1 ? ' Gut feel is often wrong.' : '')); break;
      case 'pay':
        if (!working(p)) { wasted(S, 'person unavailable'); break; }
        var pi = findBacklog(S, 'pay', p.id); if (pi) dropBacklog(S, pi);
        if (b.grant) { E.raise(S, p.id, .08, true); log(S, 'people', 'Pay talk with ' + p.name + ': raise granted, now ' + money(p.salary) + ' a month.'); }
        else {
          odds = clamp(.35 + .08 * sk(c, 'int') + .05 * sk(c, 'com') + (p.trustCeo - 50) / 200, .05, .95);
          if (rnd(S) < odds) { p.morale = clamp(p.morale - 2, 0, 100); log(S, 'people', 'Pay talk with ' + p.name + ': declined, and they accept your reasons.'); }
          else { p.morale = clamp(p.morale - 9, 0, 100); p.flight = (p.flight || 0) + .02; log(S, 'bad', 'Pay talk with ' + p.name + ': declined, and they take it badly.'); }
        }
        break;
      case 'retain':
        if (!p || p.status !== 'notice') { wasted(S, 'nobody to retain'); break; }
        odds = clamp(.25 + (p.trustCeo - 50) / 150 + sk(c, 'int') * .05 + tierBonus(S, 'dec', .1, .14) + (b.counter ? .35 : 0), .05, .95);
        var ri2 = findBacklog(S, 'retention', p.id);
        if (rnd(S) < odds) {
          p.status = 'active'; if (b.counter) { p.salary = Math.round(p.salary * 1.12 / 500) * 500; p.glow += 6; }
          p.morale = clamp(p.morale + 8, 0, 100); p.trustCeo = clamp(p.trustCeo + 5, 0, 100); p.flight = 0; if (ri2) dropBacklog(S, ri2);
          log(S, 'good', 'Retention talk: ' + p.name + ' agrees to stay' + (b.counter ? ' on ' + money(p.salary) + ' a month.' : '.'));
        } else { if (ri2) ri2.tried = true; log(S, 'bad', 'Retention talk: ' + p.name + ' still wants to leave.'); }
        break;
      case 'mediate':
        var a = S.people[b.pid], bb = S.people[b.pid2];
        if (!working(a) || !working(bb)) { wasted(S, 'one side is unavailable'); break; }
        odds = clamp(.4 + .07 * sk(c, 'cfm') + tierBonus(S, 'cfm', .2, .26) + ((a.trustCeo + bb.trustCeo) / 2 - 50) / 250 + (has(a, 'calm') || has(bb, 'calm') ? .05 : 0) - (has(a, 'hothead') || has(bb, 'hothead') ? .06 : 0), .05, .95);
        var ci = S.backlog.filter(function (x) { return x.kind === 'conflict' && ((x.pid === a.id && x.pid2 === bb.id) || (x.pid === bb.id && x.pid2 === a.id)); })[0];
        if (rnd(S) < odds) {
          var kk = tkey(a.id, bb.id); S.ties[kk] = Math.max(S.ties[kk] || 0, -8); a.morale = clamp(a.morale + 2, 0, 100); bb.morale = clamp(bb.morale + 2, 0, 100);
          if (ci) dropBacklog(S, ci); log(S, 'good', 'Mediation worked: ' + a.name + ' and ' + bb.name + ' can work together again.');
        } else { a.trustCeo = clamp(a.trustCeo - 2, 0, 100); bb.trustCeo = clamp(bb.trustCeo - 2, 0, 100); log(S, 'bad', 'Mediation between ' + a.name + ' and ' + bb.name + ' went nowhere.'); }
        break;
      case 'grieve':
        var gi = S.backlog.filter(function (x) { return x.id === b.item; })[0];
        if (!gi) { wasted(S, 'the complaint is already closed'); break; }
        var x1 = S.people[gi.pid], y1 = S.people[gi.pid2], hm = E.headPos(S, 'hr'), hmp = hm ? holder(S, hm.id) : null;
        odds = clamp(.4 + .06 * sk(c, 'int') + tierBonus(S, 'erl', .2, .25) + (hmp && sk(hmp, 'erl') >= 3 ? .1 : 0), .05, .95);
        dropBacklog(S, gi);
        if (rnd(S) < odds) {
          if (x1) { x1.morale = clamp(x1.morale + 5, 0, 100); x1.trustCeo = clamp(x1.trustCeo + 6, 0, 100); }
          if (y1) { y1.warned = S.week + 8; y1.warnAt = S.week; out = reveal(S, y1, 1); }
          if (x1 && y1) addTie(S, x1.id, y1.id, 10);
          S.meters.compliance = clamp(S.meters.compliance - 1, 0, 100);
          log(S, 'good', 'Complaint handled fairly' + (y1 ? ': ' + y1.name + ' gets a written warning and behaves for a while.' : '.'));
        } else { if (x1) x1.morale = clamp(x1.morale - 4, 0, 100); log(S, 'bad', 'The complaint was handled clumsily' + (x1 ? ': ' + x1.name + ' feels unheard.' : '.')); }
        break;
      case 'union':
        var ui = findBacklog(S, 'union');
        if (!ui) { wasted(S, 'there are no union talks open'); break; }
        ui.done++; log(S, 'info', 'Union talks, session ' + ui.done + ' of ' + ui.blocks + '.');
        if (ui.done >= ui.blocks) resolveUnion(S, ui);
        break;
      case 'townhall':
        S.wk.townhall = 2;
        {
          addUnc(S, -15 * (tierOf(S, 'com') >= 2 ? 1.3 : 1));
          unitOrder(S).forEach(function (d) { S.depts[d].align = clamp(S.depts[d].align + 4 * ceoFactor(S, 'com') * (locOfUnit(S, d) === 'hq' ? 1 : .5), 0, 100); });
          people(S).forEach(function (m) { m.morale = clamp(m.morale + 1, 0, 100); }); S.lastTownhall = S.week;
          people(S).forEach(function (m) { if (rnd(S) < .5) E.sawLoad(S, m); });
          log(S, 'good', 'Town hall held: people know where the company is going. Uncertainty drops.');
          E.talk(S, { all: true, via: 'the town hall' });
          if (E.block13) E.block13(S, b);          /* v0.13: news waiting to be explained is explained here */
        }
        break;
      case 'announce13': case 'consult13':        /* v0.13: a short announcement; asking the team before a change */
        if (E.block13) E.block13(S, b);
        break;
      case 'coffee':
        var grp = (b.pids || []).map(function (id) { return S.people[id]; }).filter(working);
        if (grp.length < 2) { wasted(S, 'a coffee chat needs at least two people'); break; }
        var cf = ceoFactor(S, 'int') / .9, learned = [], cdepts = {}, sore = [], ups = [], share = E.coffeeShare ? E.coffeeShare(grp.length) : 1, revP = E.coffeeReveal ? E.coffeeReveal(grp.length, b.skip === 'with') : (b.skip === 'with' ? .1 : .35);
        grp.forEach(function (g, gi) {
          g.trustCeo = clamp(g.trustCeo + 3 * cf * share, 0, 100); g.morale = clamp(g.morale + 1.5, 0, 100); g.k = clamp(g.k + .08 * share, 0, 1); g.observed = true; E.sawLoad(S, g); signal(S, g.dept); cdepts[g.dept] = 1;
          if (rnd(S) < revP) { var ro = reveal(S, g, 1); if (ro.length) learned.push(g.name + ' is ' + revealText(g, ro)); }
          for (var gj = gi + 1; gj < grp.length; gj++) addTie(S, g.id, grp[gj].id, 2.5);
          if (b.skip !== 'with') { var su2 = skipUpset(S, g); if (su2) ups.push(su2); }
        });
        /* the ones who were not asked */
        Object.keys(cdepts).forEach(function (d) {
          deptMembers(S, d).forEach(function (o) {
            if (grp.indexOf(o) >= 0 || !working(o)) return;
            if (has(o, 'envious') || has(o, 'ego') || has(o, 'worrier') || has(o, 'gossip')) { o.morale = clamp(o.morale - 1.8, 0, 100); o.glow -= 1; sore.push(o); }
            else if (rnd(S) < .2) o.morale = clamp(o.morale - .6, 0, 100);
          });
        });
        var known = sore.filter(function (o) { return E.knows(S, o); }).map(function (o) { return o.name; });
        log(S, 'people', 'Coffee chat with ' + grp.map(function (g) { return g.name; }).join(', ') + '.' + (learned.length ? ' You learn: ' + learned.join('; ') + '.' : '') +
          (known.length ? ' ' + known.slice(0, 3).join(' and ') + ' felt left out.' : sore.length ? ' Some people who were not asked felt left out.' : '') + (ups.length ? ' ' + ups.join(' ') : ''));
        if (b.skip !== 'with' || rnd(S) < .3) E.talk(S, { group: grp, via: 'the coffee chat' }); break;
      case 'diag': E.diagBlock(S, b.id); break;
      case 'heads': E.headsUp(S, b); break;
      case 'relax': S.wk.relax = (S.wk.relax || 0) + 1; c.stress = clamp(c.stress - (S.wk.relax > 2 ? 4 : 8) - c.stress * .06, 0, 100); log(S, 'info', 'You take a break. Your stress is down to ' + Math.round(c.stress) + '.'); break;
      case 'fix': E.fixBlock(S, b.n); break;
      case 'paycheck': break;
      case 'mand': E.applyMand(S, b); break;
      case 'visit':
        if (!S.branch) { wasted(S, 'there is no branch to visit'); break; }
        S.wk.visit = 2;
        {
          locPeople(S, S.branch.id).forEach(function (m) { m.morale = clamp(m.morale + 2, 0, 100); m.trustCeo = clamp(m.trustCeo + 5, 0, 100); m.observed = true; m.k = clamp(m.k + .05, 0, 1); });
          S.depts[S.branch.id].align = clamp(S.depts[S.branch.id].align + 3, 0, 100); signal(S, S.branch.id); signal(S, S.branch.id);
          locPeople(S, S.branch.id).forEach(function (m) { E.sawLoad(S, m); });
          S.branch.lastVisit = S.week; log(S, 'good', 'You spend half a day at ' + S.branch.en + ': people there feel seen.');
          E.talk(S, { dept: S.branch.id, via: 'your visit to ' + S.branch.en });
        }
        break;
      case 'rollout':
        if (!S.branch || S.practices[b.skill].tier !== 2) { wasted(S, 'nothing to roll out'); break; }
        var RL = loc(S, b.loc); RL.roll[b.skill] = 1;
        if (RL.roll[b.skill] >= .999) log(S, 'good', D.SKILL[b.skill].practice.en + ' now applies at ' + S.branch.en + ' as well.');
        else log(S, 'info', 'Rolling out ' + D.SKILL[b.skill].practice.en + ' at ' + S.branch.en + ' (50%).');
        break;
      case 'prep':
        var it = S.inbox.filter(function (x) { return x.id === b.item; })[0]; if (it && !it.done) it.prep = Math.min(2, (it.prep || 0) + 1); break;
      case 'event':
        var it2 = S.inbox.filter(function (x) { return x.id === b.item; })[0]; if (it2 && !it2.done) resolveEvent(S, it2); break;
    }
  }
  function resolveUnion(S, ui) {
    var item = { id: ui.id, def: { title: 'Union talks', skill: 'neg', type: 'conj', team: ['hr_mgr'], diff: .05, blocks: 0,
      win: { morale: 4, uncertainty: -10 }, part: { morale: 2 }, lose: { sat: -6, uncertainty: 12, morale: -3 } },
      mode: ui.done > 0 ? 'attend' : 'skip', prep: 0, noise: .5, scale: ui.done / ui.blocks, onResult: 'unionResult' };
    dropBacklog(S, ui); resolveEvent(S, item); stop(S, 'event');
  }
  E.unionResult = function (S, item, out) {
    if (out === 'part') { people(S).forEach(function (p) { p.salary = Math.round(p.salary * 1.03 / 100) * 100; }); log(S, 'info', 'Union talks end in a compromise: everyone gets 3% more pay.'); }
    if (out === 'lose' || out === 'skip') { S.strike = 1; log(S, 'bad', 'Strike: Sales and Delivery stop work this week.'); }
  };
  E.unionOdds = function (S, ui) {
    return E.eventOdds(S, { def: { title: 'Union talks', skill: 'neg', type: 'conj', team: ['hr_mgr'], diff: .05 }, mode: 'attend', prep: 0, noise: .5, scale: Math.max(ui.done, 0) / ui.blocks });
  };

  /* ---------- one working day ---------- */
  E.runDay = function (S) {
    if (S.over) return { over: true };
    if (S.phase === 'plan') { S.phase = 'run'; S.stops = []; S.lastResults = []; S.wkAcc = { oneoff: S.wkAcc ? S.wkAcc.oneoff || 0 : 0 }; }
    var d = S.day, c = ceo(S);
    if (S.urgent && S.urgent.day === d && !S.urgent.shown) {
      S.urgent.shown = true;
      var ev = D.EVENT[S.urgent.ev], item = newItem(S, ev, d, 2); item.urgent = true; item.mode = 'skip';
      S.inbox.push(item); S.pending = item.id;
      log(S, 'event', 'Urgent: ' + ev.title + ', this afternoon.');
      return { pending: item.id };
    }
    for (var s = 0; s < 4; s++) {
      var b = S.cal[d * 4 + s];
      if (b) {
        if (b.t !== 'cont') {
          /* v0.5: what you did each day, for the week-run view */
          if (!S.dayLog || S.dayLog.w !== S.week) S.dayLog = { w: S.week, d: [[], [], [], [], []] };
          S.dayLog.d[d].push({ t: b.t, task: b.task, l: E.describeBlock(S, b).label, who: E.blockWho ? E.blockWho(S, b) : '' });
          applyBlock(S, b, d * 4 + s);
        }
        c.stress = clamp(c.stress + (b.t === 'relax' ? 0 : 1.5), 0, 100);
      } else c.stress = clamp(c.stress - 1.5 * c.stress / 40, 0, 100);
    }
    /* v0.5: where your stress stands when the day ends: 0 green, 1 yellow, 2 red */
    (S.wk.sd = S.wk.sd || [])[d] = c.stress >= 75 ? 2 : c.stress >= 58 ? 1 : 0;
    S.inbox.forEach(function (it) { if (!it.done && it.day === d) resolveEvent(S, it); });
    (S.pairs || []).forEach(function (pr) {
      if (rnd(S) < pr[2] / 5) { var a = S.people[pr[0]], b2 = S.people[pr[1]]; if (working(a) && working(b2)) interact(S, a, b2); }
    });
    S.day++;
    if (S.day >= 5) { E.endWeek(S); return { weekEnd: true }; }
    return { day: S.day };
  };
  E.runWeek = function (S) { var g = 0; while (!S.over && g++ < 12) { var r = E.runDay(S); if (r.pending || r.weekEnd || r.over) return r; } return {}; };

  /* ---------- end of week: every task rolls, the money moves, people react ---------- */
  /* your own work also rolls: time given, your skill, your stress */
  E.ownOdds = function (S, ct, blocks) {
    var c = ceo(S), ratio = Math.min(1, blocks / ct.need);
    return clamp(ratio * (.55 + .1 * sk(c, ct.skill)) + (ratio > 0 ? tierBonus(S, ct.skill, .06, .09) : 0), 0, .98) * (c.stress > 75 ? .85 : 1);
  };
  function demandNow(S) { var x = S.idx.demand; S.shocks.forEach(function (sh) { x *= 1 + sh.amt; }); return x; }
  E.demandNow = demandNow;
  E.credit = function (S) { return Math.round(400000 * S.meters.bank / 60); };
  E.payroll = function (S) { var t = 0; people(S).forEach(function (p) { t += p.salary; }); return t; };
  E.upkeep = function (S) {
    var t = 0; for (var k in S.upgrades) if (S.upgrades[k]) t += D.UPGRADE[k].upkeep;
    E.locIds(S).forEach(function (l) { var u = loc(S, l).up; for (var k2 in u) if (u[k2]) t += D.UPGRADE[k2].upkeep; });
    return t;
  };
  E.OVERHEAD = 340000;
  E.overhead = function (S) { return S && S.small ? 60000 + 8000 * (S.order.length - 1) : E.OVERHEAD; };  /* v0.8: a small company's systems and supplies grow with its seats */

  function depart(S, p, why) {
    var q = posOf(S, p);
    p.status = 'gone'; p.leftWeek = S.week; p.leftWhy = why;
    if (q) { q.holder = null; q.openSince = S.week; q.tasks.forEach(function (t) { t.cover = null; }); }
    S.order.forEach(function (id) { S.pos[id].tasks.forEach(function (t) { if (t.cover === p.id) t.cover = null; if (t.also && t.also.indexOf(p.id) >= 0) t.also = t.also.filter(function (x) { return x !== p.id; }); }); });
    S.series = (S.series || []).filter(function (x) { return x.pid !== p.id; }); S.fixes = (S.fixes || []).filter(function (x) { return x.owner !== p.id; });
    S.backlog = S.backlog.filter(function (x) { return x.pid !== p.id && x.pid2 !== p.id; });
    S.cands = S.cands.filter(function (c) { return true; });
    S.left++; addUnc(S, 6);
    deptMembers(S, p.dept).forEach(function (m) { var t = tie(S, m.id, p.id); m.morale = clamp(m.morale + (t > 20 ? -3 : t < -20 ? 1.5 : -1.2), 0, 100); });
    for (var k in S.ties) if (k.indexOf(p.id + '|') === 0 || k.indexOf('|' + p.id) === k.length - p.id.length - 1) delete S.ties[k];
    if (q) E.takeover(S, q.id, p.name + ' left', .45);
    stop(S, 'left');
  }
  E.depart = depart;

  E.endWeek = function (S) {
    var c = ceo(S), ppl = people(S);
    var acc = { sales: 0, cap: 0, boost: { sales: 0, delivery: 0, all: 0 }, leak: 0, ok: 0, fail: 0, open: 0, dn: {}, dok: {}, dfail: {}, dleak: {}, hrOk: 0, hrFail: 0 };
    var striking = S.strike > 0;
    ppl.forEach(function (p) { p.wk.load = E.loadOf(S, p); p.wk.rescues = 0; });

    /* 1. tasks */
    S.order.forEach(function (id) {
      if (id === 'ceo') return;
      var q = S.pos[id];
      q.tasks.forEach(function (t) {
        var p = E.doerOf(S, q, t), o = E.taskOdds(S, q, t, p), ok, rescued = false;
        t.lastP = p ? o.p : 0;
        if (!p) { ok = false; acc.open++; }
        else if (striking && (t.kind === 'sell' || t.kind === 'deliver')) ok = false;
        else ok = o.auto ? true : rnd(S) < o.p;
        if (!ok && !striking) {
          var carriers = deptMembers(S, q.dept).filter(function (m) { return working(m) && has(m, 'carrier') && (!p || m.id !== p.id) && m.stress < 88; });
          if (carriers.length && rnd(S) < .45) { var cr = pick(S, carriers); cr.stress = clamp(cr.stress + 3, 0, 100); cr.wk.rescues++; ok = true; rescued = true; }
        }
        t.hist.push(ok ? (rescued ? 2 : 1) : 0); if (t.hist.length > 6) t.hist.shift();
        acc.dn[q.dept] = (acc.dn[q.dept] || 0) + 1; if (ok) acc.dok[q.dept] = (acc.dok[q.dept] || 0) + 1;
        if (p) { if (ok && !rescued) p.wk.ok++; else p.wk.fail++; }
        if (ok) {
          acc.ok++;
          var qual = p && !rescued ? E.taskQuality(S, q, t, p) : .82;
          if (t.kind === 'sell') acc.sales += t.amt * qual * (locOfUnit(S, q.dept) === 'hq' ? 1 : (S.branch && S.branch.market) || D.BRANCH.market);
          else if (t.kind === 'deliver') acc.cap += t.amt * qual;
          else if (t.kind === 'boost') acc.boost[t.target] = (acc.boost[t.target] || 0) + t.amt * Math.min(qual, 1.15);
          else if (t.kind === 'protect') {
            if (t.target === 'client') S.meters.sat += t.amt * .3;
            else if (t.target === 'compliance') S.meters.compliance -= t.amt * .22 * S.meters.compliance / 20;
            else if (t.target === 'people') acc.hrOk += t.amt;
          } else if (t.kind === 'lead' && p) p.leadFail = false;
          if (p && !rescued) addXp(S, p, t.skill, 1.6 * p.potential * growth(S, p));
        } else {
          acc.fail++; acc.dfail[q.dept] = (acc.dfail[q.dept] || 0) + 1;
          if (t.kind === 'protect') {
            if (t.target === 'client') S.meters.sat -= t.amt * 1.3;
            else if (t.target === 'compliance') S.meters.compliance += t.amt * 1.8;
            else if (t.target === 'cash') { acc.leak += t.amt * 12000; acc.dleak[q.dept] = (acc.dleak[q.dept] || 0) + t.amt * 12000; }
            else if (t.target === 'people') acc.hrFail += t.amt;
          } else if (t.kind === 'lead' && p) p.leadFail = true;
        }
      });
    });
    ppl.forEach(function (p) { var n = p.wk.ok + p.wk.fail; p.lastRate = n ? p.wk.ok / n : null; });
    /* a bad week in one team is a problem line you can act on */
    if (!striking) unitOrder(S).forEach(function (d) { var nf = acc.dfail[d] || 0, nn = acc.dn[d] || 0; if (nf >= 2 && nf / nn > .14) log(S, 'bad', E.unit(S, d).en + ': ' + nf + ' of ' + nn + ' tasks failed' + (acc.dleak[d] ? ', ' + money(acc.dleak[d]) + ' leaked' : '') + '.', { dept: d, kind: 'tasks', amt: Math.round(acc.dleak[d] || 0) }); });
    if (striking) S.strike--;

    /* 2. money */
    var dem = demandNow(S), satF = .6 + S.meters.sat / 100 * .6, kcF = .9 + S.meters.keyClient / 500;
    var sales = acc.sales * dem * S.idx.price * satF * kcF * (1 + acc.boost.sales + acc.boost.all) * (E.salesF ? E.salesF(S) : 1);
    var cap = acc.cap * (1 + acc.boost.delivery + acc.boost.all) * (E.capF ? E.capF(S) : 1);
    S.backlogTHB += sales;
    var delivered = Math.min(S.backlogTHB, cap); S.backlogTHB -= delivered;
    var idle = cap > 0 ? 1 - delivered / cap : 0;
    if (cap > 0 && S.backlogTHB > cap * 6) { var lost = (S.backlogTHB - cap * 6) * .25; acc.lost = lost; S.backlogTHB -= lost; S.meters.sat -= 1.5; log(S, 'bad', 'Clients are waiting too long: ' + money(lost) + ' of signed work walked away.', { kind: 'lostwork', amt: Math.round(lost), dept: 'delivery' }); }
    var payroll = E.payroll(S) / 4, fixed = E.overhead(S) / 4, upkeep = (E.upkeep(S) + E.rent(S) + E.benefitCost(S)) / 4;
    var cost = payroll + fixed + upkeep + acc.leak;
    S.cash += delivered - cost;
    if (E.afterMoney) E.afterMoney(S, { sales: sales, cap: cap, delivered: delivered, dem: dem, cost: cost, acc: acc });
    var oneoff = S.wkAcc.oneoff || 0; S.wkAcc = { oneoff: 0 };

    /* 3. meters */
    S.meters.sat = clamp(S.meters.sat - (S.meters.sat - 55) * .12, 0, 100);
    S.meters.compliance = clamp(S.meters.compliance + 1.3 - (S.upgrades.hris ? .4 : 0), 0, 100);
    S.meters.hrSvc = clamp((S.meters.hrSvc == null ? 66 : S.meters.hrSvc) + acc.hrOk * .25 - acc.hrFail * 1.6, 0, 100);
    S.meters.hrSvc += (60 - S.meters.hrSvc) * .1;
    if (S.meters.compliance > 78 && rnd(S) < .25) { S.cash -= 120000; oneoff += 120000; S.meters.compliance -= 15; log(S, 'bad', 'Penalty notice from the authorities: ' + money(120000) + '. Compliance work has been failing for too long.', { kind: 'penalty', amt: 120000 }); stop(S, 'event'); }
    if (S.meters.keyClient < 30 && rnd(S) < .2) { S.backlogTHB = Math.max(0, S.backlogTHB - 300000); S.meters.sat = clamp(S.meters.sat - 5, 0, 100); S.meters.keyClient += 10; log(S, 'bad', 'A key client moved their work elsewhere. Nobody senior had been in touch.'); }

    /* 4. your own work */
    var ownRes = [];
    D.CEO_TASKS.forEach(function (ct) {
      var n = S.wk.own[ct.id] || 0, ratio = Math.min(1, n / ct.need);
      var p = E.ownOdds(S, ct, n);
      var ok = rnd(S) < p, m = S.meters[ct.meter];
      S.meters[ct.meter] = clamp(m + (ok ? 3 * (ct.id === 'strategy' && tierOf(S, 'str') >= 2 ? 1.25 : 1) * (1 - m / 130) : -3), 0, 100);
      ownRes.push({ id: ct.id, name: ct.name, blocks: n, need: ct.need, ok: ok, p: p, fx: ct.fx });
      S.ownFx = S.ownFx || {}; S.ownFx[ct.id] = ok ? 1 : -1;
      if (ok && n) addXp(S, c, ct.skill, 2);
    });
    E.ownExtra(S, ownRes);
    if (S.wk.townhall === 1) log(S, 'info', 'One town hall block is not enough: it needs two in the same week.');
    if (S.wk.visit === 1) log(S, 'info', 'One block is not enough for a branch visit: it needs two in the same week.');
    E.checkMand(S);

    /* 5. gossip: one behaviour, two valences */
    ppl.forEach(function (g) {
      if (!working(g)) return;
      var mates = deptMembers(S, g.dept).filter(function (m) { return m.id !== g.id && working(m); });
      if (has(g, 'gossip') && !(g.warned > S.week) && mates.length >= 2) {
        var act = .18 + Math.max(0, 1 - g.wk.load) * .5 + S.meters.uncertainty / 180 + (g.dept === 'delivery' ? idle * .3 : 0);
        var cdl = pol(S, locOf(S, g), 'conduct'); if (cdl) act *= cdl === 2 ? .45 : .75;
        if (rnd(S) < act) {
          mates.sort(function (a, b) { return tie(S, g.id, a.id) - tie(S, g.id, b.id); });
          var target = mates[0];
          var listeners = mates.slice(1).filter(function (m) { return !has(m, 'private') && tie(S, g.id, m.id) > -10; }).reverse().slice(0, 3);
          listeners.forEach(function (l) { addTie(S, l.id, target.id, -4); addTie(S, l.id, g.id, 2); l.morale = clamp(l.morale - .8, 0, 100); });
          g.morale = clamp(g.morale - .8, 0, 100); target.morale = clamp(target.morale - 2.5, 0, 100); target.stress = clamp(target.stress + 2, 0, 100);
          S.depts[g.dept].align = clamp(S.depts[g.dept].align - 1.2 - listeners.length * .3, 0, 100);
          var heard = g.observed || listeners.concat([target]).some(function (m) { return has(m, 'straight') && m.trustCeo > 45; });
          if (heard) { if (g.seen.indexOf('gossip') < 0) g.seen.push('gossip'); log(S, 'bad', 'Word reaches you: ' + g.name + ' has been talking ' + target.name + ' down.'); }
          else if (rnd(S) < .3) log(S, 'info', 'Something is off in ' + E.unit(S, g.dept).en + ': there is whispering, and you cannot tell who started it.');
        }
      }
      if (has(g, 'nosy') && mates.length && rnd(S) < .45) {
        var grp = mates.filter(function (m) { return !has(m, 'private'); }).slice(0, 3).concat([g]);
        for (var i = 0; i < grp.length; i++) for (var j = i + 1; j < grp.length; j++) addTie(S, grp[i].id, grp[j].id, 1.5 + (has(grp[i], 'nosy') && has(grp[j], 'nosy') ? 2 : 0));
        grp.forEach(function (m) { m.morale = clamp(m.morale + .3, 0, 100); });
        if (S.depts[g.dept].align >= 50) S.depts[g.dept].align = clamp(S.depts[g.dept].align + .4, 0, 100);
      }
    });

    /* 6. people react */
    var bureauAt = {}, crowdAt = {};
    E.locIds(S).forEach(function (l) { bureauAt[l] = Math.max(0, E.policyCount(S, l) - D.FREE_POLICIES); crowdAt[l] = Math.min(6, E.crowding(S, l)); });   /* v0.13.1: counts up to 6 over, not 3 */
    var notices = 0, visited = S.branch && S.week - (S.branch.lastVisit || -9) <= (S.branch.far ? 3 : 4);
    ppl.forEach(function (p) {
      var m = mgrOf(S, p), direct = E.isMe(S, m), meff = direct ? E.ceoEff(S) : E.mgrEff(S, m), L = p.wk.load;
      var pl = locOf(S, p), away = pl !== 'hq', hy = pol(S, pl, 'hybrid'), ap = pol(S, pl, 'approvals'), ot = pol(S, pl, 'overtime'), bureau = bureauAt[pl] || 0;
      var perk = ben(S, 'meal') + ben(S, 'transport');
      var benM = ben(S, 'health') * 1.5 + ben(S, 'pf') * .6 + ben(S, 'wellness') * 1.5 + ben(S, 'leave') + perk * (p.lvl <= 2 ? .5 : .2);
      if (direct) { p.trustCeo += ((away && !visited ? 26 : 32) - p.trustCeo) * .03; p.trustMgr = p.trustCeo; }
      else { p.trustMgr += (30 + 55 * meff + tie(S, p.id, m.id) / 5 - p.trustMgr) * .1; p.trustCeo += ((away ? (visited ? 44 : 32) : 42) - p.trustCeo) * (away && !visited ? .035 : .02); }
      var gap = clamp(E.payGap(S, p), -.25, .25), coh = E.deptCoh(S, p.dept), dir = (E.deptAlign(S, p.dept) - .5) * 2;
      var q = posOf(S, p), allRoutine = q && q.tasks.every(function (t) { return t.auto; });
      var target = 56 + gap * 60 + (p.trustMgr - 50) * .18 + coh * dir * 8 + (coh - .5) * 6
        + (L > 1.15 ? -(L - 1.15) * 40 : L < .55 ? -3 : 0) + p.glow
        + benM + (pol(S, pl, 'flex') ? 3 : 0) + (hy ? 1 + hy * .5 : 0) - (ap === 2 ? 2.5 : ap ? 1.5 : 0) - (pol(S, pl, 'conduct') === 2 ? 1 : 0) + (upg(S, 'canteen', pl) ? 2 : 0) - (crowdAt[pl] || 0) * 1.5
        - bureau - S.meters.uncertainty / 12 + (S.meters.hrSvc - 60) / 8
        + (has(p, 'creative') && allRoutine ? -3 : 0) + (has(p, 'restless') ? -Math.min(6, (S.week - p.since) / 10) : 0) + (has(p, 'dedicated') ? 2 : 0) + (p.wk.fail >= 2 ? -2 : 0);
      p.morale = clamp(p.morale + (target - p.morale) * .16, 0, 100);
      p.glow *= .88;
      /* a failed task weighs on whoever owned it */
      var gain = 2.6 + Math.min(6, (p.wk.fail || 0) * 2) + Math.min(L, 1) + (L > 1 ? (L - 1) * 22 * (ot === 2 ? .3 : ot ? .5 : 1) * (tierOf(S, 'pln', pl) >= 2 ? .75 : 1) : 0) + S.meters.uncertainty / 50 + (has(p, 'gogetter') ? .6 : 0);
      if (has(p, 'worrier')) gain *= 1.4; if (has(p, 'easygoing')) gain *= .6;
      var rec = 4.5 + (upg(S, 'quiet', pl) ? 2 : 0) + (pol(S, pl, 'flex') ? 1 : 0) + hy * .5 + (has(p, 'easygoing') ? 1 : 0) + ben(S, 'leave') * .5 + ben(S, 'wellness') * 1.5;
      p.stress = clamp(p.stress + gain - rec * (p.stress / 45), 0, 100);
      if (p.sick > 0) p.sick--;
      else if (p.stress > 85 && rnd(S) < .22 * (ben(S, 'wellness') ? .7 : 1)) { p.sick = 1; p.stress -= 22; log(S, 'bad', p.name + ' is off sick next week: burned out.'); if (S.opts.stopBurnout) stop(S, 'burnout'); }
      p.k = clamp(p.k + .004 + (direct ? 0 : meff * .01), S.upgrades.hris ? .5 : 0, 1);
      p.tenure++; if (p.ramp > 0) p.ramp--;
      if (rnd(S) < .03 + (direct ? 0 : meff * .04)) { var out = reveal(S, p, 1); if (out.length && out[0].id) log(S, 'people', (direct ? 'You notice' : m.name + ' mentions') + ' that ' + p.name + ' is ' + revealText(p, out) + '.'); }
      if (!direct && q) {
        var weak = null; q.tasks.forEach(function (t) { if (!weak || sk(p, t.skill) - t.req < sk(p, weak.skill) - weak.req) weak = t; });
        if (weak) addXp(S, p, weak.skill, meff * 3 * growth(S, p) * (pol(S, pl, 'checkins') ? 1.3 : 1));
      }
      if (has(p, 'mentor')) deptMembers(S, p.dept).forEach(function (o) { if (o.id === p.id) return; var oq = posOf(S, o); if (oq && oq.tasks.length) addXp(S, o, oq.tasks[0].skill, .6); });
      /* a promotion review raises a hope: silence afterwards costs you */
      if (p.promoHope && S.week - p.promoHope >= 8) {
        var hp = p.promoOut ? 6 : 3;
        p.morale = clamp(p.morale - hp, 0, 100); p.glow -= hp; p.trustCeo = clamp(p.trustCeo - (p.promoOut ? 4 : 2), 0, 100); p.promoHope = 0;
        log(S, 'bad', p.name + ' was reviewed for promotion and has heard nothing since. They feel passed over.');
      }
      /* leaving */
      if (p.status === 'active' && notices < 1) {
        var qv = .002 + Math.max(0, 55 - p.morale) / 100 * .028 + Math.max(0, -E.payGap(S, p) - .05) * .1 + Math.max(0, p.stress - 75) / 100 * .03 + (p.trustMgr < 30 ? .006 : 0) + (p.flight || 0);
        if (has(p, 'restless')) qv *= 1.6; if (has(p, 'dedicated')) qv *= .5; qv *= [1, .86, .74][ben(S, 'health')] || 1; qv *= [1, .93, .86, .8][ben(S, 'pf')] || 1; if (p.ramp > 0) qv *= .5;
        if (rnd(S) < qv) {
          notices++; p.status = 'notice'; addUnc(S, 3);
          var nw = E.noticeWeeks ? E.noticeWeeks(S) : 2;   /* v0.10: 4 weeks of notice */
          pushBacklog(S, { kind: 'retention', pid: p.id, due: S.week + nw }); stop(S, 'left');
          log(S, 'bad', p.name + ' (' + (q ? q.title : '') + ') has resigned. You have ' + (nw === 4 ? 'four' : 'two') + ' weeks for a retention talk.');
        }
      }
    });

    /* 7. alignment per department */
    unitOrder(S).forEach(function (dept) {
      var hp = E.headPos(S, dept), h = hp ? holder(S, hp.id) : null, meff = working(h) ? E.mgrEff(S, h) : .15, a = S.depts[dept].align, sig = S.wk.signal[dept] || 0, ul = locOfUnit(S, dept);
      var d = (meff - .5) * 4 - .6 - S.meters.uncertainty / 60 + (S.meters.strategy - 50) / 28 + Math.min(3, sig) * .6 - (sig === 0 ? .25 : 0)
        + (pol(S, ul, 'checkins') ? .3 : 0) + ([0, .3, .5][ben(S, 'bonus')] || 0) - .1 * pol(S, ul, 'hybrid') + (h ? (h.trustCeo - 50) / 40 : -1) - (a - 50) * .07;
      S.depts[dept].align = clamp(a + d, 0, 100);
    });

    /* 8. ties fade; conflicts surface */
    for (var k in S.ties) { S.ties[k] *= .975; if (Math.abs(S.ties[k]) < .5) delete S.ties[k]; }
    var heads = unitOrder(S).map(function (d) { var hp = E.headPos(S, d); return hp ? holder(S, hp.id) : null; }).filter(working);
    for (var i = 0; i < heads.length; i++) for (var j = i + 1; j < heads.length; j++) addTie(S, heads[i].id, heads[j].id, (S.meters.rhythm - 50) / 25);
    (S.pairs || []).forEach(function (pr) {
      var a = S.people[pr[0]], b = S.people[pr[1]]; if (!working(a) || !working(b)) return;
      if (tie(S, a.id, b.id) > -45) return;
      var exists = S.backlog.some(function (x) { return x.kind === 'conflict' && ((x.pid === a.id && x.pid2 === b.id) || (x.pid === b.id && x.pid2 === a.id)); });
      if (exists) return;
      var ma = mgrOf(S, a), mb = mgrOf(S, b);
      if (ma.id === mb.id && !E.isMe(S, ma) && rnd(S) < E.mgrEff(S, ma) * .45) { S.ties[tkey(a.id, b.id)] = -15; log(S, 'people', ma.name + ' sorted out the friction between ' + a.name + ' and ' + b.name + '.'); return; }
      pushBacklog(S, { kind: 'conflict', pid: a.id, pid2: b.id, due: S.week + 3 });
      log(S, 'bad', a.name + ' and ' + b.name + ' are in open conflict. It needs mediation.');
    });
    S.backlog.forEach(function (x) {
      if (x.kind !== 'conflict') return;
      [S.people[x.pid], S.people[x.pid2]].forEach(function (p) { if (working(p)) { p.morale = clamp(p.morale - 1, 0, 100); p.stress = clamp(p.stress + 1.5, 0, 100); if (S.depts[p.dept]) S.depts[p.dept].align = clamp(S.depts[p.dept].align - .25, 0, 100); } });
    });

    E.verifyWeek(S);
    /* 9. backlog: overdue items cost you */
    S.backlog.slice().forEach(function (x) {
      if (x.due > S.week) return;
      var p = S.people[x.pid];
      if (x.kind === 'req1on1') { if (working(p)) { p.trustCeo = clamp(p.trustCeo - 10, 0, 100); p.morale = clamp(p.morale - 5, 0, 100); if (E.isMe(S, mgrOf(S, p)) && S.depts[p.dept]) S.depts[p.dept].align = clamp(S.depts[p.dept].align - 2, 0, 100); log(S, 'bad', p.name + ' asked for a 1:1 and never got one.'); } dropBacklog(S, x); }
      else if (x.kind === 'pay') { if (working(p)) { p.morale = clamp(p.morale - 7, 0, 100); p.flight = (p.flight || 0) + .02; log(S, 'bad', p.name + '\'s pay question was ignored.'); } dropBacklog(S, x); }
      else if (x.kind === 'conflict') { var p2 = S.people[x.pid2]; if (working(p) && working(p2)) { addTie(S, p.id, p2.id, -10); p.morale = clamp(p.morale - 3, 0, 100); p2.morale = clamp(p2.morale - 3, 0, 100); log(S, 'bad', 'The conflict between ' + p.name + ' and ' + p2.name + ' is getting worse.'); x.due = S.week + 3; } else dropBacklog(S, x); }
      else if (x.kind === 'retention') { if (p && p.status === 'notice') { log(S, 'bad', p.name + ' has left the company.'); depart(S, p, 'resigned'); } dropBacklog(S, x); }
      else if (x.kind === 'grievance') { if (working(p)) { p.morale = clamp(p.morale - 8, 0, 100); p.flight = (p.flight || 0) + .03; log(S, 'bad', p.name + '\'s complaint was never looked at.'); } S.meters.compliance = clamp(S.meters.compliance + 2, 0, 100); dropBacklog(S, x); }
      else if (x.kind === 'probation') { dropBacklog(S, x); if (working(p)) log(S, 'info', p.name + ' passed probation by default: no review was held.'); }
      else if (x.kind === 'support') { if (working(p)) { p.trustCeo = clamp(p.trustCeo - 4, 0, 100); log(S, 'bad', p.name + ' asked for your backing and never got an answer.'); } dropBacklog(S, x); }
      else if (x.kind === 'union') resolveUnion(S, x);
      else if (x.kind === 'payroll') { E.payLate(S); dropBacklog(S, x); }
    });

    E.runOrders(S);
    E.managerWeek(S);

    /* 10. new requests */
    ppl = people(S);
    ppl.forEach(function (p) {
      if (!working(p) || p.status !== 'active') return;
      var m = mgrOf(S, p), direct = E.isMe(S, m);
      if (!findBacklog(S, 'req1on1', p.id) && S.week - (p.lastOne == null ? -9 : p.lastOne) >= 3) {
        var od = pol(S, locOf(S, p), 'opendoor') && S.wk.mand['opendoor:' + locOf(S, p)];
        var pr = direct ? .07 + (p.morale < 50 ? .12 : 0) + (p.stress > 65 ? .1 : 0) + (p.trustCeo < 40 ? .06 : 0) : .01 + (p.morale < 45 ? .1 : 0) + (p.stress > 72 ? .08 : 0);
        if (has(p, 'krengjai')) pr *= .25;
        if (od) pr *= .5;
        if (rnd(S) < pr) {
          if (!direct && rnd(S) < E.mgrEff(S, m) * 1.1) { p.trustMgr = clamp(p.trustMgr + 4, 0, 100); p.morale = clamp(p.morale + 1.5, 0, 100); }
          else { pushBacklog(S, { kind: 'req1on1', pid: p.id, due: S.week + 2 }); log(S, 'people', p.name + (direct ? ' asks you for a 1:1.' : ' could not get time with ' + m.name + ' and asks you for a 1:1.')); }
        }
      }
      var gp = E.payGap(S, p);
      if (!findBacklog(S, 'pay', p.id) && gp < -.06 && rnd(S) < .05 + (-gp - .06) * .8) { pushBacklog(S, { kind: 'pay', pid: p.id, due: S.week + 3 }); log(S, 'people', p.name + ' wants to talk about pay: they are ' + Math.round(-gp * 100) + '% under the market.'); }
      if (p.hiredHere && p.tenure === 8) { pushBacklog(S, { kind: 'probation', pid: p.id, due: S.week + 2 }); log(S, 'people', p.name + ' is due a probation review.'); }
    });
    (S.pairs || []).forEach(function (pr) {
      var a = S.people[pr[0]], b = S.people[pr[1]]; if (!working(a) || !working(b)) return;
      if (tie(S, a.id, b.id) > -35 || rnd(S) > .05) return;
      var bad = (has(a, 'hothead') || has(a, 'gossip') || has(a, 'ego')) ? a : (has(b, 'hothead') || has(b, 'gossip') || has(b, 'ego')) ? b : null; if (!bad) return;
      var vic = bad === a ? b : a; if (findBacklog(S, 'grievance', vic.id) || has(vic, 'krengjai')) return;
      var hm = E.headPos(S, 'hr'), hmp = hm ? holder(S, hm.id) : null;
      if (working(hmp) && sk(hmp, 'erl') >= 3 && rnd(S) < .5) { addTie(S, a.id, b.id, 8); log(S, 'people', hmp.name + ' (HR) settled a complaint from ' + vic.name + ' about ' + bad.name + '.'); return; }
      if (bad.warnAt != null && S.week > bad.warnAt && S.week - bad.warnAt <= 52) bad.repeatAt = S.week;
      pushBacklog(S, { kind: 'grievance', pid: vic.id, pid2: bad.id, due: S.week + 3 }); log(S, 'bad', vic.name + ' has filed a complaint about ' + bad.name + (bad.repeatAt === S.week ? ', after a written warning in week ' + bad.warnAt : '') + '.');
    });
    var mo = 0, gapSum = 0; ppl.forEach(function (p) { mo += p.morale; gapSum += E.payGap(S, p); });
    var avgMorale = ppl.length ? mo / ppl.length : 50, avgGap = ppl.length ? gapSum / ppl.length : 0;
    if (S.week >= 10 && S.week > (S.unionCool || 0) && !findBacklog(S, 'union') && (avgMorale < 47 || avgGap < -.09 || S.meters.uncertainty > 70) && rnd(S) < .3) {
      pushBacklog(S, { kind: 'union', due: S.week + 2, blocks: 3 }); S.unionCool = S.week + 20; stop(S, 'event');
      log(S, 'bad', 'Staff representatives hand you a strike notice. It needs three blocks of talks within two weeks.');
    }

    /* 11. vacancies and candidates */
    S.order.forEach(function (id) {
      var q = S.pos[id]; if (id === 'ceo' || q.holder) return;
      var have = S.cands.filter(function (cd) { return cd.forPos === id; });
      var newest = -99; have.forEach(function (cd) { if (cd.since > newest) newest = cd.since; });
      /* a newly empty seat gets its first candidates by itself; after that the pool turns over every six weeks, or you ask for more */
      var first = q.candAt == null || q.openSince > q.candAt;
      if ((first && !have.length) || (have.length ? S.week - newest >= 6 : S.week - (q.candAt || 0) >= 6)) E.genCandidates(S, id);
    });

    /* 12. the outside world moves slowly */
    S.idx.pay *= 1.001; S.idx.price *= .9991;
    S.idx.demand = 1 + .09 * Math.sin(2 * Math.PI * (S.week + S.phase0) / 36);
    S.shocks.forEach(function (sh) { sh.weeks--; }); S.shocks = S.shocks.filter(function (sh) { return sh.weeks > 0; });
    S.meters.uncertainty = clamp(S.meters.uncertainty + 1.2 + (S.week - (S.lastTownhall || 0) > 8 ? 1.6 : 0)
      - S.meters.uncertainty * (.1 + .04 * E.commsShare(S) + tierBonus(S, 'com', .03, .04)), 0, 100);
    D.MACRO.forEach(function (m) {
      var st = S.macro[m.id]; if (st.done || st.week !== S.week) return; st.done = true; stop(S, 'event');
      if (m.id === 'slowdown') { S.shocks.push({ amt: -.16, weeks: 10 }); addUnc(S, 8); }
      if (m.id === 'pay_jump') S.idx.pay *= 1.06;
      if (m.id === 'tech_shift') S.digitalBar = 1;
      if (m.id === 'regulation') {
        S.meters.compliance = clamp(S.meters.compliance + 8, 0, 100);
        S.order.forEach(function (id) { var q = S.pos[id]; if (q.tpl === 'accountant') q.tasks.push({ id: id + ':' + q.tasks.length, name: 'New statutory report', skill: 'acc', req: 3, hrs: 4, link: 'pooled', with: null, kind: 'protect', amt: 2, target: 'compliance', auto: false, cover: null, also: [], hist: [], lastP: null }); });
      }
      log(S, 'event', m.title + ': ' + m.desc);
    });
    /* failed tasks land on your desk too */
    c.stress = clamp(c.stress + Math.min(5, acc.fail * .35), 0, 100);
    c.stress = clamp(c.stress - 6 * c.stress / 40, 0, 100);

    /* 13. record the week */
    ppl = people(S);
    var sm = 0, ss = 0; ppl.forEach(function (p) { sm += p.morale; ss += p.stress; });
    var cohS = 0, alS = 0, units = unitOrder(S), un = units.length; units.forEach(function (d) { cohS += E.deptCoh(S, d); alS += S.depts[d].align; });
    var H = { w: S.week, cash: Math.round(S.cash), rev: Math.round(delivered), cost: Math.round(cost + oneoff), sales: Math.round(sales), cap: Math.round(cap), backlog: Math.round(S.backlogTHB),
      morale: ppl.length ? sm / ppl.length : 0, stress: ppl.length ? ss / ppl.length : 0, coh: cohS / un, align: alS / un, sat: S.meters.sat, unc: S.meters.uncertainty,
      head: ppl.length, ok: acc.ok, fail: acc.fail, open: acc.open, leak: Math.round(acc.leak), demand: dem, price: S.idx.price, mpay: S.idx.pay };
    S.history.push(H);
    S.report = { week: S.week, rev: H.rev, cost: H.cost, oneoff: Math.round(oneoff), profit: H.rev - H.cost, sales: H.sales, cap: H.cap, ok: acc.ok, fail: acc.fail, open: acc.open, leak: H.leak, idle: idle, own: ownRes,
      deptRate: units.map(function (d) { return { dept: d, rate: acc.dn[d] ? (acc.dok[d] || 0) / acc.dn[d] : null }; }), strike: striking };
    S.report.backlog = H.backlog; S.report.lost = Math.round(acc.lost || 0); S.report.payroll = Math.round(payroll); S.report.fixed = Math.round(fixed + upkeep);
    S.report.movers = ppl.filter(function (p) { return p.wk.m0 != null && E.knows(S, p); }).map(function (p) { return { id: p.id, name: p.name, d: p.morale - p.wk.m0 }; }).sort(function (a, b) { return a.d - b.d; });
    H.op = Math.round(delivered - cost);
    E.diagWeek(S);
    E.weekMore(S);
    if (S.week % 4 === 0) {
      var last = S.history.slice(-4), mr = 0, mc = 0; last.forEach(function (h) { mr += h.rev; mc += h.cost; });
      S.months.push({ m: S.week / 4, rev: mr, cost: mc, profit: mr - mc, cash: Math.round(S.cash), head: ppl.length, morale: H.morale, align: H.align, coh: H.coh });
      if (mr > (S.bestMonth || 0)) S.bestMonth = mr;
      if (S.opts.stopMonth) stop(S, 'month');
      log(S, 'money', 'Month ' + (S.week / 4) + ' closed: revenue ' + money(mr) + ', costs ' + money(mc) + ', ' + (mr - mc >= 0 ? 'profit ' : 'loss ') + money(Math.abs(mr - mc)) + '.');
    }
    if (S.cash < -E.credit(S)) { S.over = { why: 'cash', week: S.week, score: E.score(S) }; log(S, 'bad', 'The company has run out of cash and credit.'); return; }
    if (S.week >= (S.len || 52)) { S.over = { why: S.len === 12 ? 'quarter' : 'year', week: S.week, score: E.score(S) }; log(S, 'good', S.len === 12 ? 'Your twelve weeks are complete.' : 'Year one is complete.'); return; }
    E.stressCut(S);
    S.week++;
    if (E.leadDue13) E.leadDue13(S);          /* v0.13: orders that are ready this week start working now */
    E.planWeek(S);
  };

  /* ---------- player actions outside the calendar ---------- */
  E.raise = function (S, pid, pct, quiet) {
    var p = S.people[pid]; if (!working(p)) return { err: 'Not available' };
    p.salary = Math.round(p.salary * (1 + pct) / 500) * 500; p.morale = clamp(p.morale + pct * 60, 0, 100); p.glow += pct * 100; p.lastRaise = S.week;
    deptMembers(S, p.dept).forEach(function (m) { if (m.id !== p.id && has(m, 'envious')) { m.morale = clamp(m.morale - 3, 0, 100); addTie(S, m.id, p.id, -5); } });
    if (!quiet) log(S, 'money', p.name + ' gets a ' + Math.round(pct * 100) + '% raise: now ' + money(p.salary) + ' a month.');
    return { ok: true };
  };
  E.hireFee = function (S, c) { return Math.round(c.ask * (E.taInSeat(S) ? .4 : 1)); };
  E.hire = function (S, cid, posId) {
    var c = S.cands.filter(function (x) { return x.id === cid; })[0]; if (!c) return { err: 'Candidate gone' };
    /* seats of the same kind in the same place share one pool of candidates */
    var open = E.candSeats(S, c), q = S.pos[posId && open.indexOf(posId) >= 0 ? posId : open[0]]; if (!q || q.holder) return { err: 'Seat is no longer vacant' };
    if (!c.interviewed) return { err: 'Interview ' + c.person.name + ' first. Book the interview on your calendar.' };
    var hl = locOfUnit(S, q.dept);
    if (E.headAt(S, hl) >= (E.deskLimit13 ? E.deskLimit13(S, hl) : E.officeCap(S, hl) + 2)) return { err: E.locName(S, hl) + ' is full (' + E.headAt(S, hl) + ' people, room for ' + E.officeCap(S, hl) + '). Move to a bigger office in Company Hub first.' };
    var fee = E.hireFee(S, c); S.cash -= fee; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + fee;
    var p = c.person; p.salary = c.ask; p.tenure = 0; p.ramp = 4; p.hiredHere = true; p.k = .45;
    S.people[p.id] = p; S.usedNames[p.name] = 1; E.seat(S, p, q.id);
    S.cands = S.cands.filter(function (x) { return x.id !== c.id; }); E.repool(S, q.id);
    S.hired++; E.refreshLoads(S);
    log(S, 'people', p.name + ' joins as ' + q.title + ' on ' + money(p.salary) + ' a month (hiring cost ' + money(fee) + ').');
    return { ok: true, pid: p.id };
  };
  E.exitCost = function (S, p) { return Math.round(p.hiredHere && p.tenure <= 10 ? p.salary * .25 : p.salary * 2); };
  E.fire = function (S, pid) {
    var p = S.people[pid]; if (!p || p.status === 'gone' || E.isMe(S, pid)) return { err: 'Not available' };
    var cost = E.exitCost(S, p); S.cash -= cost; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + cost;
    log(S, 'people', 'You release ' + p.name + ' (exit cost ' + money(cost) + ').');
    depart(S, p, 'released'); addUnc(S, 5); E.refreshLoads(S); S.stops = S.stops.filter(function (x) { return x !== 'left'; });
    return { ok: true };
  };
  E.canAssign = function (S, pid, posId) {
    var p = S.people[pid], q = S.pos[posId];
    if (!working(p) || !q || q.holder) return { err: 'That seat is not vacant' };
    if (p.status === 'notice') return { err: p.name + ' has resigned' };
    if (q.isMgr && !(p.promoReview && S.week - p.promoReview <= 8)) return { err: 'A manager seat needs a promotion review first. Book the block on your calendar.' };
    return { ok: true };
  };
  E.assign = function (S, pid, posId) {
    var chk = E.canAssign(S, pid, posId); if (chk.err) return chk;
    var p = S.people[pid], q = S.pos[posId], oldPos = p.pos, oldLvl = p.lvl, oldDept = p.dept, wasMgr = !!(posOf(S, p) && posOf(S, p).isMgr), up = q.lvl > oldLvl || (q.isMgr && !wasMgr), oldMgr = mgrOf(S, p), oldLoc = locOf(S, p);
    E.seat(S, p, posId);
    var mood = (oldDept !== p.dept || oldMgr.id !== mgrOf(S, p).id) ? E.moveMood(S, p, { oldMgr: oldMgr, newMgr: mgrOf(S, p), oldDept: oldDept, newDept: p.dept, reloc: oldLoc !== locOf(S, p), promoted: up }) : null;
    if (up) {
      p.promoHope = 0;
      if (!E.inWindow(S, oldLoc)) {
        /* an out-of-cycle promotion: peers ask why now */
        deptMembers(S, oldDept).forEach(function (m) { if (m.id !== p.id) { var d0 = has(m, 'envious') || has(m, 'ego') || has(m, 'gogetter') ? 2.5 : 1.2; m.morale = clamp(m.morale - d0, 0, 100); m.glow -= d0 * .5; } });
        if (S.depts[oldDept]) S.depts[oldDept].align = clamp(S.depts[oldDept].align - 2, 0, 100);
        log(S, 'info', 'The promotion of ' + p.name + ' falls outside the review period: the team asks why now.');
      }
      p.salary = Math.round(Math.max(p.salary * 1.1, D.POS[q.tpl].salary * .9) / 500) * 500; p.morale = clamp(p.morale + 8, 0, 100); p.glow += 6;
      deptMembers(S, oldDept).forEach(function (m) {
        if (m.id === p.id) return;
        if (has(m, 'envious')) { m.morale = clamp(m.morale - 5, 0, 100); addTie(S, m.id, p.id, -10); }
        else if (m.lvl >= oldLvl && m.tenure > p.tenure) m.morale = clamp(m.morale - 1.5, 0, 100);
      });
    }
    p.ramp = Math.max(1, (q.isMgr ? 6 : 3) - Math.min(4, p.groomed || 0));
    E.repool(S, posId);
    if (oldPos && oldPos !== posId && S.pos[oldPos] && !S.pos[oldPos].holder) E.takeover(S, oldPos, p.name + ' moved on', .45);
    addUnc(S, 3); E.refreshLoads(S);
    log(S, 'people', p.name + (up ? ' is promoted to ' : ' moves to ') + q.title + (up ? ' on ' + money(p.salary) + ' a month.' : '.') + (mood && mood.text ? ' ' + mood.text : ''));
    return { ok: true, mood: mood };
  };
  E.subtree = function (S, posId) { var out = [], st = [posId]; while (st.length) { var id = st.pop(); out.push(id); E.reportsOf(S, id).forEach(function (r) { st.push(r); }); } return out; };
  E.setManager = function (S, posId, newMgr) {
    var q = S.pos[posId]; if (!q || posId === 'ceo' || !S.pos[newMgr] || !S.pos[newMgr].isMgr) return { err: 'Pick a manager seat' };
    if (q.mgr === newMgr) return { err: 'Already reports there' };
    var m = newMgr, g = 0; while (m && g++ < 20) { if (m === posId) return { err: 'That would make a loop' }; m = S.pos[m].mgr; }
    var ids = E.subtree(S, posId), before = {};
    ids.forEach(function (id) { var h = holder(S, id); if (h) before[id] = { mgr: mgrOf(S, h), dept: h.dept, loc: locOf(S, h) }; });
    q.mgr = newMgr;
    if (newMgr !== 'ceo') {
      var dept = S.pos[newMgr].dept;
      ids.forEach(function (id) { var x = S.pos[id]; x.dept = dept; if (x.holder) S.people[x.holder].dept = dept; });
    }
    var notes = [];
    ids.forEach(function (id) {
      var h = holder(S, id), b0 = before[id]; if (!h || !b0) return;
      var md = E.moveMood(S, h, { oldMgr: b0.mgr, newMgr: mgrOf(S, h), oldDept: b0.dept, newDept: h.dept, reloc: b0.loc !== locOf(S, h), light: id !== posId });
      if (md && md.text && notes.length < 3) notes.push(md.text);
    });
    addUnc(S, 2); E.refreshLoads(S);
    log(S, 'people', q.title + ' now reports to ' + S.pos[newMgr].title + '.' + (notes.length ? ' ' + notes.join(' ') : ''));
    return { ok: true, notes: notes };
  };
  E.addPosition = function (S, tpl, mgr) {
    if (!D.POS[tpl] || !S.pos[mgr] || !S.pos[mgr].isMgr) return { err: 'Pick a manager seat to report to' };
    var key = 'x' + (++S.seq), q = E.makePosition(S, key, tpl, mgr);
    if (mgr !== 'ceo') q.dept = S.pos[mgr].dept;
    E.genCandidates(S, key);
    log(S, 'people', 'New position opened: ' + q.title + ', reporting to ' + S.pos[mgr].title + '. ' + q.tasks.length + ' tasks.', { ic: 'plus' });
    E.takeover(S, key, null, .3);
    return { ok: true, id: key };
  };
  E.closePosition = function (S, posId) {
    var q = S.pos[posId]; if (!q || q.holder || posId === 'ceo') return { err: 'Only a vacant seat can be closed' };
    if (E.reportsOf(S, posId).length) return { err: 'Move its reports first' };
    E.repool(S, posId);
    delete S.pos[posId]; S.order = S.order.filter(function (x) { return x !== posId; }); S.cands = S.cands.filter(function (x) { return x.forPos !== posId; });
    log(S, 'people', 'Position closed: ' + q.title + '.'); return { ok: true };
  };
  E.setCover = function (S, taskId, pid) {
    var f = E.findTask(S, taskId); if (!f) return { err: 'No such task' };
    f.task.cover = pid && working(S.people[pid]) ? pid : null; if (!f.task.cover) f.task.also = []; E.refreshLoads(S); return { ok: true };
  };
  E.policyCount = function (S, l) { var n = 0; D.POLICIES.forEach(function (P) { if (pol(S, l || 'hq', P.id)) n++; }); return n; };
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
  E.canBuy = function (S, id, l) {
    var u = D.UPGRADE[id]; l = l || 'hq';
    if (upg(S, id, l)) return { err: 'Already installed' };
    var on13 = E.ordered13 ? E.ordered13(S, 'up', id, l) : null; if (on13) return { err: 'On order: ready in week ' + on13.ready };
    if (u.req) for (var i = 0; i < u.req.length; i++) if (!S.upgrades[u.req[i]]) return { err: 'Needs ' + D.UPGRADE[u.req[i]].en + ' first' };
    if (u.reqPractice && tierOf(S, u.reqPractice) < 2) return { err: 'Needs the practice ' + D.SKILL[u.reqPractice].practice.en + ' (Trained)' };
    if (u.loc && (u.minOffice || 0) > loc(S, l).office) return { err: 'Needs a ' + D.OFFICES[u.minOffice].en.toLowerCase() + ' or bigger: there is no room for it here' };
    if (S.cash < u.cost) return { err: 'Not enough cash' };
    return { ok: true };
  };
  E.buyUpgrade = function (S, id, l) {
    l = l || 'hq'; var chk = E.canBuy(S, id, l); if (chk.err) return chk;
    var u = D.UPGRADE[id]; S.cash -= u.cost; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + u.cost;
    /* v0.13 lead times: paid now, working (and costing its upkeep) from the ready week; an order cannot be cancelled */
    var lead = E.leadOf13 ? E.leadOf13(S, 'up', id) : 0, where = u.loc && l !== 'hq' ? ' at ' + E.locName(S, l) : '';
    if (lead > 0) {
      E.order13(S, { k: 'up', id: id, l: l, w: S.week, ready: S.week + lead, cost: u.cost });
      log(S, 'money', 'Ordered' + where + ': ' + u.en + ' (' + money(u.cost) + '). Ready in week ' + (S.week + lead) + '; ' + money(u.upkeep) + ' a month from then.');
      return { ok: true, ready: S.week + lead };
    }
    E.installUpgrade13(S, id, l);
    log(S, 'money', 'Installed' + where + ': ' + u.en + ' (' + money(u.cost) + ', then ' + money(u.upkeep) + ' a month).');
    return { ok: true };
  };
  E.installUpgrade13 = function (S, id, l) {
    var u = D.UPGRADE[id]; l = l || 'hq';
    if (u.loc) loc(S, l).up[id] = true; else S.upgrades[id] = true;
    E.refreshLoads(S);
    if (id === 'hris') people(S).forEach(function (p) { p.k = Math.max(p.k, .5); });
  };
  /* who people talk about for a vacant manager seat: visibility, not ability */
  E.buzz = function (S, posId) {
    var q = S.pos[posId]; if (!q) return null;
    var best = null, bs = -1;
    deptMembers(S, q.dept).forEach(function (p) {
      if (!working(p) || p.lvl < q.lvl - 2 || p.status !== 'active') return;
      var friends = 0; for (var k in S.ties) if (S.ties[k] > 15 && (k.indexOf(p.id + '|') === 0 || k.split('|')[1] === p.id)) friends++;
      var v = p.d.e / 100 + (has(p, 'politician') ? .5 : 0) + friends / 10 + (has(p, 'private') ? -.3 : 0);
      if (v > bs) { bs = v; best = p; }
    });
    return best;
  };

  /* ---------- reading the company ---------- */
  E.summary = function (S) {
    var ppl = people(S), sm = 0, ss = 0; ppl.forEach(function (p) { sm += p.morale; ss += p.stress; });
    var coh = 0, al = 0, units = unitOrder(S), un = units.length; units.forEach(function (d) { coh += E.deptCoh(S, d); al += S.depts[d].align; });
    var last = S.history.slice(-4), rev = 0, cost = 0; last.forEach(function (h) { rev += h.rev; cost += h.cost; });
    var burn = last.length ? (cost - rev) / last.length : 0;
    return { head: ppl.length, morale: ppl.length ? sm / ppl.length : 0, stress: ppl.length ? ss / ppl.length : 0, coh: coh / un * 100, align: al / un,
      rev4: rev, cost4: cost, profit4: rev - cost, weeks: last.length, runway: burn > 0 ? (S.cash + E.credit(S)) / burn : null,
      payroll: E.payroll(S), benefits: E.benefitCost(S), rent: E.rent(S), upkeep: E.upkeep(S), vacancies: S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder; }).length };
  };
  E.alerts = function (S) {
    var out = [], sum = E.summary(S);
    if (sum.runway != null && sum.runway < 10) out.push({ sev: 'bad', text: 'Cash runs out in about ' + Math.max(0, Math.round(sum.runway)) + ' weeks at this rate.', go: 'results' });
    S.backlog.forEach(function (x) { if (x.due <= S.week) out.push({ sev: 'bad', text: 'Due this week: ' + E.backlogTitle(S, x) + '.', go: 'calendar' }); });
    if (sum.vacancies) out.push({ sev: 'warn', text: sum.vacancies + ' vacant seat' + (sum.vacancies > 1 ? 's' : '') + ': their tasks fail every week until covered or filled.', go: 'recruit' });
    if (S.meters.uncertainty > 55) out.push({ sev: 'warn', text: 'Uncertainty is high. A town hall (2 blocks) would help.', go: 'calendar' });
    unitOrder(S).forEach(function (d) { if (S.depts[d].align < 38) out.push({ sev: 'warn', text: E.unit(S, d).en + ' is drifting out of alignment.', go: 'org' }); });
    E.locIds(S).forEach(function (l) { var cr = E.crowding(S, l); if (cr > 0) out.push({ sev: 'warn', text: E.locName(S, l) + ' is ' + cr + ' over its ' + E.officeCap(S, l) + ' desks: morale and task odds suffer.', go: 'company-hub' }); });
    if (S.branch && S.week - (S.branch.lastVisit || S.branch.opened) > (S.branch.far ? 4 : 6)) out.push({ sev: 'warn', text: 'You have not visited ' + S.branch.en + ' for ' + (S.week - (S.branch.lastVisit || S.branch.opened)) + ' weeks: their trust in you is fading.', go: 'calendar' });
    people(S).forEach(function (p) { if (E.knows(S, p) && E.shownStress(S, p) > 80) out.push({ sev: 'warn', text: p.name + ' is close to burnout.', go: 'directory' }); if (p.sick > 0 && p.offWhy === 'start') out.push({ sev: 'info', text: p.name + (p.startW13 ? ' starts in week ' + p.startW13 + '.' : ' starts next week.'), go: 'org' }); else if (p.sick > 0) out.push({ sev: 'warn', text: p.name + (p.offWhy === 'family' ? ' is away this week: a family emergency.' : p.offWhy === 'rest' ? ' is at home resting this week.' : ' is off sick this week.'), go: 'org' }); });
    var own = E.ownPlanned(S); D.CEO_TASKS.forEach(function (ct) { if (own[ct.id] < ct.need) out.push({ sev: 'warn', text: 'Own work short this week: ' + ct.name + ' (' + own[ct.id] + ' of ' + ct.need + ' blocks).', go: 'calendar' }); });
    if (E.me(S).stress > 75) out.push({ sev: 'warn', text: 'You are exhausted: everything you do personally works less well. Leave free blocks.', go: 'calendar' });
    if (S.meters.compliance > 60) out.push({ sev: 'warn', text: 'Compliance risk is high: expect inspections to go badly.', go: 'org' });
    if (S.strike > 0) out.push({ sev: 'bad', text: 'Strike this week: Sales and Delivery are not working.', go: 'results' });
    return out;
  };
  E.backlogTitle = function (S, x) {
    var n = function (id) { return S.people[id] ? S.people[id].name : 'someone'; };
    switch (x.kind) {
      case 'req1on1': return n(x.pid) + ' asks for a 1:1';
      case 'pay': return n(x.pid) + ' wants a pay talk';
      case 'conflict': return 'Conflict: ' + n(x.pid) + ' and ' + n(x.pid2);
      case 'retention': return n(x.pid) + ' has resigned' + (x.tried ? ' (talk failed)' : '');
      case 'grievance': return 'Complaint: ' + n(x.pid) + ' about ' + n(x.pid2);
      case 'probation': return 'Probation review: ' + n(x.pid);
      case 'union': return 'Strike notice: union talks (' + x.done + ' of ' + x.blocks + ' held)';
      case 'payroll': return 'Payroll for month ' + x.month + ': review and approve';
      case 'support': if (x.what === 'headcount') return n(x.pid) + ' asks for another ' + (D.POS[x.tpl] ? D.POS[x.tpl].title : 'seat') + ' on the team';
        return n(x.pid) + ' asks you to back ' + ({ recog: 'a recognition bonus for ', raise: 'a 5% raise for ', promote: 'a step up for ' }[x.what] || '') + n(x.pid2);
    }
    return x.kind;
  };
  E.backlogBlock = function (S, x, opt) {
    opt = opt || {};
    switch (x.kind) {
      case 'req1on1': return { t: 'one', pid: x.pid };
      case 'pay': return { t: 'pay', pid: x.pid, grant: !!opt.grant };
      case 'conflict': return { t: 'mediate', pid: x.pid, pid2: x.pid2 };
      case 'retention': return { t: 'retain', pid: x.pid, counter: !!opt.counter };
      case 'grievance': return { t: 'grieve', item: x.id, pid: x.pid, pid2: x.pid2 };
      case 'probation': return { t: 'probation', pid: x.pid };
      case 'union': return { t: 'union' };
    }
    return null;
  };
  E.backlogPlanned = function (S, x) {
    var b = E.backlogBlock(S, x), n = 0; if (!b) return 0;
    S.cal.forEach(function (c, i) { if (!c || i < E.minIndex(S)) return; if (c.t === b.t && (b.t === 'union' || (b.t === 'grieve' ? c.item === x.id : c.pid === b.pid))) n++; });
    return n;
  };
  E.score = function (S) {
    var sum = E.summary(S), h = S.history, first = h.slice(0, 4), last = h.slice(-4), r0 = 0, r1 = 0;
    first.forEach(function (x) { r0 += x.rev; }); last.forEach(function (x) { r1 += x.rev; });
    var growthPct = r0 ? r1 / r0 - 1 : 0;
    var biz = clamp(40 + (S.cash - 3000000) / 100000 + growthPct * 50 + (S.meters.sat - 60) * .4, 0, 100);
    var stay = S.startHead ? 1 - S.left / (S.startHead + S.hired) : 1;
    var tiers = 0; for (var k in S.practices) tiers += S.practices[k].tier - 1;
    var ppl = clamp(sum.morale * .45 + sum.align * .25 + sum.coh * .15 + stay * 15 + tiers * 1.2 - 12, 0, 100);
    return { business: Math.round(biz), people: Math.round(ppl), cash: Math.round(S.cash), growth: growthPct, stay: stay, tiers: tiers, objective: E.objective(S) };
  };

  E.addXpTo = addXp; E.pushBacklog = pushBacklog; E.stopRun = stop; E.chooseEvent = chooseEvent; E.newItem = newItem; E.placeEvent = placeEvent;
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
