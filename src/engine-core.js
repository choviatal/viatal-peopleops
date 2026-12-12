/* People Ops v0.4 - simulation engine, part 1: state, people, tasks, culture, odds. No DOM in here. */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = {};

  /* ---------- small helpers ---------- */
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function rnd(S) {
    S.rs = (S.rs + 0x6D2B79F5) | 0; var t = S.rs;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function ri(S, a, b) { return a + Math.floor(rnd(S) * (b - a + 1)); }
  function pick(S, arr) { return arr[Math.floor(rnd(S) * arr.length)]; }
  function gauss(S) { return (rnd(S) + rnd(S) + rnd(S) + rnd(S) - 2) / 0.58; }
  function tkey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  function tie(S, a, b) { return S.ties[tkey(a, b)] || 0; }
  function addTie(S, a, b, v) { var k = tkey(a, b); S.ties[k] = clamp((S.ties[k] || 0) + v, -100, 100); }
  /* problems with their own way of being settled (a talk, mediation, a diagnosis) are not open to a quick fix */
  var NOFIX = /has resigned|has left the company|[Ss]trike|open conflict|filed a complaint|Something is wrong|diagnosis|run out of cash|off sick|was not approved/;
  function log(S, type, text, meta) {
    var e = { n: (S.nLog = (S.nLog || 0) + 1), w: S.week, d: Math.min(S.day, 4), t: type, x: String(text).replace(/\.\.(?!\.)/g, '.') }, k;
    if (S.day >= 5) e.end = 1;
    if (meta) for (k in meta) e[k] = meta[k];
    if (S.ctx) { if (!e.ic && S.ctx.ic) e.ic = S.ctx.ic; if (!e.pid && S.ctx.pid) e.pid = S.ctx.pid; }
    /* who and which team a line is about, so a 1:1 can pick it up and a problem can be handed to someone */
    if (!e.pid && type !== 'money') { for (k in S.people) { var pp = S.people[k]; if (!E.isMe(S, k) && pp.name && e.x.indexOf(pp.name) >= 0) { if (!e.pid) e.pid = k; else if (!e.pid2 && k !== e.pid) { e.pid2 = k; break; } } } }
    if (type === 'bad' && NOFIX.test(e.x)) e.nofix = 1;
    if (!e.ic) { for (var ri0 = 0; ri0 < D.LOG_RULES.length; ri0++) if (D.LOG_RULES[ri0][0].test(e.x)) { e.ic = D.LOG_RULES[ri0][1]; break; } }
    if (!e.ic) e.ic = D.LOG_IC[type] || 'info';
    S.feed.push(e);
    if (S.feed.length > 600) S.feed.splice(0, S.feed.length - 600);
  }
  function money(n) { return '฿' + Math.round(n).toLocaleString('en-US'); }

  /* ---------- people ---------- */
  function sk(p, id) { var s = p.skills[id]; return s ? s.l : 0; }
  function has(p, tr) { return p.traits.indexOf(tr) >= 0; }
  function active(p) { return p && p.status !== 'gone'; }
  function working(p) { return p && p.status !== 'gone' && !(p.sick > 0); }
  function people(S) { var out = []; for (var k in S.people) if (active(S.people[k]) && !E.isMe(S, k)) out.push(S.people[k]); return out; }
  function posOf(S, p) { return p.pos ? S.pos[p.pos] : null; }
  function holder(S, posId) { var q = S.pos[posId]; return q && q.holder ? S.people[q.holder] : null; }
  function mgrOf(S, p) {
    var q = posOf(S, p); if (!q) return E.me(S);
    var m = q.mgr, guard = 0;
    while (m && guard++ < 12) { var h = holder(S, m); if (h && active(h)) return h; m = S.pos[m] ? S.pos[m].mgr : null; }
    return E.me(S);
  }
  function reportsOf(S, posId) { return S.order.filter(function (id) { return S.pos[id] && S.pos[id].mgr === posId; }); }
  function deptMembers(S, dept) { return people(S).filter(function (p) { return p.dept === dept; }); }
  function headPos(S, dept) {
    /* v0.13.1: with two heads in one department, the one who was there first is the head; if that seat is empty, the other one is */
    for (var i = 0, first = null; i < S.order.length; i++) { var q = S.pos[S.order[i]]; if (q.dept === dept && q.isMgr && q.mgr === 'ceo') { if (q.holder) return q; first = first || q; } }
    return first;
  }
  function directReports(S) { return people(S).filter(function (p) { return E.isMe(S, mgrOf(S, p)); }); }

  /* ---------- units and locations: a unit is a department or a branch; a location is head office or a branch ---------- */
  function unitOrder(S) { return S.branch ? D.DEPT_ORDER.concat([S.branch.id]) : D.DEPT_ORDER.slice(); }
  function unit(S, id) {
    if (D.DEPTS[id]) return D.DEPTS[id];
    if (S && S.branch && S.branch.id === id) return S.branch;
    return { en: id, th: '', color: '#172629', tint: '#EEF2F1' };
  }
  function locOfUnit(S, dept) { return S.branch && dept === S.branch.id ? S.branch.id : 'hq'; }
  function locOf(S, p) { return p ? locOfUnit(S, p.dept) : 'hq'; }
  function loc(S, id) { return S.locs[id] || S.locs.hq; }
  function locIds(S) { return S.branch ? ['hq', S.branch.id] : ['hq']; }
  function locName(S, l) { return l === 'hq' || !S.branch ? 'Head office' : S.branch.en; }
  /* a policy's value at a location: 0 = off, otherwise the dial value (1 when the policy has no dial) */
  function pol(S, l, id) {
    var L = loc(S, l);
    /* v0.5: a branch follows head office unless it holds an exception for this policy */
    if (l && l !== 'hq' && S.locs && S.locs.hq && !(L.exc && L.exc[id])) L = S.locs.hq;
    if (!L.pol[id]) return 0; var P = D.POLICY[id]; return P.set ? (L.set[id] || P.set.def) : 1;
  }
  function up(S, id, l) { var u = D.UPGRADE[id]; return u && u.loc ? !!loc(S, l).up[id] : !!S.upgrades[id]; }
  function ben(S, id) { return S.benefits[id] || 0; }
  function locPeople(S, l) { return people(S).filter(function (p) { return locOf(S, p) === l; }); }
  function famOf(q) { return q.fam || q.dept; }
  function rolled(S, skillId, l) { return !l || l === 'hq' || !!(loc(S, l).roll && loc(S, l).roll[skillId] >= .999); }

  function scoreTrait(tr, d) {
    var s = 0, w = tr.w;
    for (var k in w) s += w[k] * ((d[k] - 50) / 50);
    return s;
  }
  /* v0.6: pairs that cannot live in one person */
  var TRAIT_CLASH = [['calm', 'hothead'], ['calm', 'worrier'], ['gogetter', 'slacker'], ['dedicated', 'slacker'], ['carrier', 'slacker'], ['meticulous', 'slacker'],
    ['friendly', 'private'], ['nosy', 'private'], ['gossip', 'private'], ['easygoing', 'stickler'], ['easygoing', 'worrier'], ['dedicated', 'restless'],
    ['straight', 'politician'], ['straight', 'krengjai'], ['krengjai', 'hothead'], ['krengjai', 'ego']];
  var TONE_W = [['good', .42], ['bad', .26], ['mixed', .32]];
  function clashes(a, b) { return TRAIT_CLASH.some(function (x) { return (x[0] === a && x[1] === b) || (x[1] === a && x[0] === b); }); }
  function traitsFromDials(S, d) {
    /* one random number per trait, as before, so the rest of the game draws the same numbers */
    var r = D.TRAITS.map(function () { return rnd(S); }), n = r[0] < .5 ? 2 : 3, out = [];
    for (var k = 0; k < n; k++) {
      var tr = r[1 + k], tone = tr < TONE_W[0][1] ? 'good' : tr < TONE_W[0][1] + TONE_W[1][1] ? 'bad' : 'mixed';
      var pool = D.TRAITS.filter(function (t) { return out.indexOf(t.id) < 0 && !out.some(function (o) { return clashes(o, t.id); }); });
      var inTone = pool.filter(function (t) { return t.tone === tone; }); if (inTone.length) pool = inTone;
      if (!pool.length) break;
      var ws = pool.map(function (t) { return Math.exp(1.5 * scoreTrait(t, d)); }), sum = 0; ws.forEach(function (w) { sum += w; });
      var x = r[4 + k] * sum, j = 0; while (j < pool.length - 1 && x > ws[j]) { x -= ws[j]; j++; }
      out.push(pool[j].id);
    }
    return out;
  }
  E.traitClash = clashes; E.drawTraits = traitsFromDials;
  function randomDials(S) {
    var d = {}; ['o', 'c', 'e', 'a', 's'].forEach(function (k) { d[k] = Math.round(clamp(52 + gauss(S) * 19, 4, 96)); });
    return d;
  }
  function makeSkills(S, tpl, bias) {
    var skills = {}, T = D.POS[tpl];
    T.tasks.forEach(function (t) {
      var r = rnd(S), delta = r < .2 - bias * .15 ? -1 : r < .72 - bias * .2 ? 0 : 1;
      var l = clamp(t.req + delta, 1, 5);
      if (!skills[t.skill] || skills[t.skill].l < l) skills[t.skill] = { l: l, xp: 0 };
    });
    var core = D.SKILLS.filter(function (s) { return s.cat === 'core' && !skills[s.id]; });
    var extra = ri(S, 1, 2);
    for (var i = 0; i < extra && core.length; i++) {
      var c = core.splice(Math.floor(rnd(S) * core.length), 1)[0];
      skills[c.id] = { l: ri(S, 1, 3), xp: 0 };
    }
    if (T.mgr) {
      ['coa', 'com', 'dec'].forEach(function (id) { if (!skills[id] && rnd(S) < .7) skills[id] = { l: ri(S, 1, 3), xp: 0 }; });
    } else if (rnd(S) < .18) {
      var ls = pick(S, ['coa', 'led', 'cfm']); if (!skills[ls]) skills[ls] = { l: ri(S, 1, 2), xp: 0 };
    }
    return skills;
  }
  function takeName(S) {
    var pool = D.NAMES.filter(function (n) { return !S.usedNames[n]; });
    var n = pool.length ? pick(S, pool) : 'Person ' + (++S.seq);
    S.usedNames[n] = 1; return n;
  }
  function makePerson(S, tpl, opt) {
    opt = opt || {};
    var T = D.POS[tpl], id = 'p' + (++S.seq);
    var d = opt.d || randomDials(S);
    var p = {
      id: id, name: opt.name || takeName(S), pos: null, dept: T.dept, lvl: T.lvl,
      d: d, traits: opt.traits || traitsFromDials(S, d), seen: [], misread: [], k: opt.k == null ? .25 : opt.k,
      skills: {}, salary: Math.round(T.salary * (opt.pay || (.93 + rnd(S) * .14)) / 500) * 500, base: T.salary,
      morale: Math.round(clamp(62 + gauss(S) * 8, 35, 85)), stress: Math.round(clamp(34 + gauss(S) * 10, 8, 70)),
      trustMgr: Math.round(clamp(55 + gauss(S) * 10, 20, 85)), trustCeo: Math.round(clamp(48 + gauss(S) * 9, 20, 80)),
      potential: Math.round(clamp(1 + gauss(S) * .22, .55, 1.5) * 100) / 100,
      tenure: opt.tenure == null ? ri(S, 20, 260) : opt.tenure, ramp: 0, sick: 0, status: 'active',
      glow: 0, groomed: 0, promoReview: 0, observed: false, leadFail: false, lastRecog: -9, since: 0,
      wk: { ok: 0, fail: 0, pos: 0, neg: 0, load: 0 }
    };
    if (opt.skills) { for (var k in opt.skills) p.skills[k] = { l: opt.skills[k], xp: 0 }; }
    else p.skills = makeSkills(S, tpl, opt.bias || 0);
    S.usedNames[p.name] = 1;
    return p;
  }

  /* ---------- positions and tasks ---------- */
  function makePosition(S, key, tpl, mgr) {
    var T = D.POS[tpl];
    var q = { id: key, tpl: tpl, title: T.title, th: T.th, dept: T.dept, fam: T.fam || T.dept, lvl: T.lvl, mgr: mgr, isMgr: !!T.mgr, holder: null, tasks: [], openSince: S.week };
    q.tasks = T.tasks.map(function (t, i) {
      return { id: key + ':' + i, name: t.name, skill: t.skill, req: t.req, hrs: t.hrs, link: t.link, with: t.with, kind: t.kind, amt: t.amt,
        target: t.target, auto: t.auto, cover: null, also: [], hist: [], lastP: null };
    });
    S.pos[key] = q; S.order.push(key);
    return q;
  }
  function seat(S, p, posId) {
    var q = S.pos[posId];
    if (p.pos && S.pos[p.pos] && S.pos[p.pos].holder === p.id) { S.pos[p.pos].holder = null; S.pos[p.pos].openSince = S.week; }
    q.holder = p.id; p.pos = posId; p.dept = q.dept; p.lvl = q.lvl; p.base = D.POS[q.tpl].salary; p.since = S.week;
    q.tasks.forEach(function (t) { t.cover = null; t.also = []; });
  }
  function findTask(S, taskId) {
    var posId = taskId.split(':')[0], q = S.pos[posId]; if (!q) return null;
    for (var i = 0; i < q.tasks.length; i++) if (q.tasks[i].id === taskId) return { pos: q, task: q.tasks[i] };
    return null;
  }
  function doerOf(S, q, t) {
    if (t.cover && working(S.people[t.cover])) return S.people[t.cover];
    var h = holder(S, q.id); if (working(h)) return h;
    for (var i = 0; t.also && i < t.also.length; i++) if (working(S.people[t.also[i]])) return S.people[t.also[i]];
    return null;
  }
  /* everyone who shares a task: whoever leads it, plus the people you added */
  function sharers(S, q, t) {
    var out = [], lead = t.cover || q.holder;
    if (lead) out.push(lead);
    (t.also || []).forEach(function (id) { if (out.indexOf(id) < 0 && active(S.people[id])) out.push(id); });
    return out;
  }
  /* the person on the other side of a hand-off or back-and-forth task */
  function contactOf(S, q, t) {
    if (!t.with) return null;
    var best = null, bs = -1, myLoc = locOfUnit(S, q.dept), myFam = famOf(q);
    for (var i = 0; i < S.order.length; i++) {
      var o = S.pos[S.order[i]]; if (o.id === q.id || famOf(o) !== t.with || !o.holder) continue;
      var back = o.tasks.some(function (x) { return x.with === myFam; });
      var sc = (locOfUnit(S, o.dept) === myLoc ? 4 : 0) + (back ? 2 : 0) + ((i + q.id.length) % 2 === 0 ? 1 : 0);
      if (sc > bs) { bs = sc; best = o; }
    }
    if (!best) best = headPos(S, t.with);
    return best && best.holder ? S.people[best.holder] : null;
  }
  function hourMult(S, t, l) {
    var a = pol(S, l, 'approvals'), m = a === 2 ? 1.06 : a ? 1.03 : 1;
    if (t.link === 'sequential' && pol(S, l, 'handover') === 2) m *= 1.04;
    if (t.auto && S.upgrades.it3) return m * .5;
    if (t.auto && S.upgrades.it2) return m * .7;
    return m;
  }
  function loadOf(S, p) {
    var h = 0;
    for (var i = 0; i < S.order.length; i++) {
      var q = S.pos[S.order[i]];
      for (var j = 0; j < q.tasks.length; j++) {
        var t = q.tasks[j];
        if (t.also && t.also.length) { var sh = sharers(S, q, t); if (sh.indexOf(p.id) >= 0) h += t.hrs * hourMult(S, t, locOfUnit(S, q.dept)) * (sh.length > 1 ? 1.1 / sh.length : 1); }
        else if (t.cover ? t.cover === p.id : q.holder === p.id) h += t.hrs * hourMult(S, t, locOfUnit(S, q.dept));
      }
    }
    /* work your own calendar creates for them this week */
    if (E.extras) E.extras(S, p).forEach(function (x) { h += x.hrs; });
    /* v0.5: too many management meetings, and the orders you hand to managers, cost their hours */
    if (S.mgmtDrag === S.week) { var qd = posOf(S, p); if (qd && qd.isMgr) h += 2.5; }
    if (E.orderHrs) h += E.orderHrs(S, p);
    /* v0.5.1: a relief seat takes overflow off its team */
    if (S.relief && S.relief[p.id]) h += S.relief[p.id];
    /* v0.6: a course this week takes its hours out of the work week */
    if (p.trainWk === S.week && p.trainHrs) h += p.trainHrs;
    return h / 40;
  }

  /* ---------- skill progression (company level): 1 Gut feel, 2 Trained, 3 Embedded ---------- */
  function enablerFor(S, skillId) {
    var s = D.SKILL[skillId], best = null;
    people(S).forEach(function (p) {
      if (sk(p, skillId) >= 3 && (!s.also || sk(p, s.also) >= 2)) { if (!best || sk(p, skillId) > sk(best, skillId)) best = p; }
    });
    return best;
  }
  /* Trained needs someone in the company who holds the skill. Without them it runs at half strength.
     At a branch a Trained practice applies only once rolled out there. Embedded applies everywhere. */
  function tierOf(S, skillId, l) {
    var pr = S.practices[skillId]; if (!pr) return 1;
    if (pr.tier >= 3) return 3;
    if (pr.tier === 2 && rolled(S, skillId, l)) return enablerFor(S, skillId) ? 2 : 1;
    return 1;
  }
  function tierBonus(S, skillId, a, b, l) {
    var t = tierOf(S, skillId, l); if (t === 3) return b; if (t === 2) return a;
    var pr = S.practices[skillId];
    return pr && pr.tier === 2 && rolled(S, skillId, l) ? a / 2 : 0;
  }

  /* ---------- culture ---------- */
  function deptCoh(S, dept) {
    var m = deptMembers(S, dept); if (m.length < 2) return .5;
    var sum = 0, n = 0;
    for (var i = 0; i < m.length; i++) for (var j = i + 1; j < m.length; j++) { sum += tie(S, m[i].id, m[j].id); n++; }
    return clamp(.5 + (sum / n) / 80, 0, 1);
  }
  function deptAlign(S, dept) { return S.depts[dept] ? S.depts[dept].align / 100 : .5; }
  function teamMult(S, dept, link) {
    if (!S.depts[dept]) return 1;
    var w = link === 'reciprocal' ? 1 : link === 'sequential' ? .6 : .25;
    var coh = deptCoh(S, dept), dir = (deptAlign(S, dept) - .5) * 2;
    return 1 + w * (.3 * coh * dir + .05 * (coh - .5) * 2);
  }
  function mgrEff(S, m) {
    if (E.isMe(S, m)) return ceoEff(S);
    var e = .25 * sk(m, 'led') / 5 + .25 * sk(m, 'coa') / 5 + .2 * sk(m, 'com') / 5 + .15 * sk(m, 'int') / 5 + .15 * (m.d.a + m.d.s) / 200;
    if (has(m, 'ego')) e -= .05; if (has(m, 'mentor')) e += .08; if (has(m, 'calm')) e += .04; if (has(m, 'hothead')) e -= .08;
    if (m.stress > 75) e *= .85; if (m.ramp > 0) e *= .8; if (m.leadFail) e *= .8;
    return clamp(e, 0, 1);
  }
  function ceoEff(S) {
    var c = E.me(S);
    var e = .3 * sk(c, 'led') / 5 + .25 * sk(c, 'coa') / 5 + .2 * sk(c, 'com') / 5 + .25 * sk(c, 'int') / 5;
    e = e * .8 + .2 * S.meters.rhythm / 100;
    if (c.stress > 75) e *= .85;
    return clamp(e, 0, 1);
  }
  function mgrMult(S, p) {
    var m = mgrOf(S, p), eff;
    if (E.isMe(S, m)) eff = .5 * ceoEff(S) + .5 * p.trustCeo / 100;
    else eff = .6 * mgrEff(S, m) + .4 * p.trustMgr / 100;
    return .86 + .28 * eff;
  }
  /* v0.13: effort comes from the hidden people engine (T1, src/engine-theory.js). The v0.12 formula stays for the player's own record and as a fallback. */
  function effortMult(S, p) { return E.effort13 && !isMe(S, p) ? E.effort13(S, p) : effortOld(S, p); }
  function effortOld(S, p) {
    var x = 1 + (p.d.c - 50) / 400 + (p.morale - 60) / 250 - Math.max(0, p.stress - 65) / 200;
    if (has(p, 'dedicated')) x += .04; if (has(p, 'easygoing')) x -= .04; if (has(p, 'gogetter')) x += .03;
    if (has(p, 'slacker') && !p.observed) x -= .08;
    x += [0, .02, .035][ben(S, 'bonus')] || 0; x -= .01 * ben(S, 'leave');
    return clamp(x, .7, 1.2);
  }

  /* ---------- routine task odds: every task rolls, the right person can reach 100% ---------- */
  function taskOdds(S, q, t, p) {
    var parts = [];
    if (!p) return { p: 0, parts: [['Nobody is doing this task', -1]] };
    if (t.auto && S.upgrades.it3) return { p: 1, auto: true, parts: [['Automation: completes without a roll', 0]] };
    var l = locOfUnit(S, q.dept);
    var lvl = sk(p, t.skill), req = t.req + (t.skill === 'dig' ? S.digitalBar : 0), gap = lvl - req;
    var base = gap >= 1 ? 1 : gap === 0 ? .96 : gap === -1 ? .72 : gap === -2 ? .48 : .25;
    if (lvl === 0) base = Math.min(base, .2);
    var x = base;
    function add(label, v) { if (Math.abs(v) >= .005) { parts.push([label, v]); x += v; } }
    parts.push([D.SKILL[t.skill].en + ' level ' + lvl + ' vs ' + req + ' needed', base]);
    add('Practice: ' + D.SKILL[t.skill].practice.en, tierBonus(S, t.skill, .05, .08, l));
    if (has(p, 'meticulous')) add('Meticulous', .08);
    if (has(p, 'stickler')) add('Stickler', .04);
    if (has(p, 'worrier')) add('Worrier (careful)', .02);
    if (has(p, 'slacker') && !p.observed) add('Slacker, nobody watching', -.1);
    if (has(p, 'creative')) add(t.skill === 'prb' ? 'Idea Machine' : (t.auto ? 'Idea Machine, bored by routine' : ''), t.skill === 'prb' ? .05 : (t.auto ? -.03 : 0));
    if (p.stress > 70) add('High stress', -Math.min(.15, (p.stress - 70) / 200));
    if (p.morale < 40) add('Low morale', -(40 - p.morale) / 250);
    var L = p.wk.load || 0;
    if (L > 1.1) { var pen = (L - 1.1) * .45, ot = pol(S, l, 'overtime'); if (tierOf(S, 'pln', l) >= 2) pen *= .5; if (ot) pen *= ot === 2 ? 1.5 : 1.3; add('Overloaded', -pen); }
    if (p.wk.moved) add('Moved their own work for your meeting', -.05 * p.wk.moved);
    /* what you did with your own time last week */
    var ofx = S.ownFx || {};
    if (ofx.strategy) add('Your strategy work last week', .01 * ofx.strategy);
    if (ofx.clients && (t.kind === 'sell' || t.target === 'client')) add('Your key client work last week', .03 * ofx.clients);
    if (ofx.bank && t.target === 'cash') add('Your bank and investor work last week', .03 * ofx.bank);
    if (ofx.mgmt && t.link !== 'pooled') add('Your management meeting last week', .03 * ofx.mgmt);
    if (S.ownBuff && S.ownBuff.mgmt && t.link !== 'pooled') add('Extra management time last week', .02 * Math.min(3, +S.ownBuff.mgmt || 1));
    var crowd = E.crowding ? E.crowding(S, l) : 0;
    if (crowd > 0) add('Office is overcrowded', -Math.min(.12, .02 * crowd));   /* v0.13.1: counts up to 6 over, not 3 */
    if (p.ramp > 0) add('Still new in the seat', -.12);
    if (q.holder !== p.id) {
      add('Not their own seat\'s task', -.05);
      if (p.dept !== q.dept) { add('Outside their own team', -.03); var sm = holder(S, q.mgr); if (sm && sm.id !== p.id && !E.isMe(S, sm)) add('Relationship with ' + sm.name, tie(S, p.id, sm.id) / 100 * .06); }
    }
    var mates = sharers(S, q, t).filter(function (id) { return id !== p.id && working(S.people[id]); });
    if (mates.length) {
      var sup = 0, tv = 0; mates.forEach(function (id) { var m8 = S.people[id]; sup += clamp(.03 + (sk(m8, t.skill) - req) * .03, -.03, .08); tv += tie(S, p.id, id); });
      add('Shared with ' + mates.map(function (id) { return S.people[id].name; }).join(', '), sup / mates.length);
      add(tv >= 0 ? 'They get on' : 'They do not get on', tv / mates.length / 100 * .14);
      if (has(p, 'private')) add('Prefers to work alone', -.03);
    }
    if (p.talked >= S.week) add('Talked it through in your 1:1', .03);
    if (S.depts[q.dept] && S.depts[q.dept].boost >= S.week) add('A problem here was put right', .03);
    if (t.link !== 'pooled') {
      var c = contactOf(S, q, t);
      if (c && c.id !== p.id) add('Relationship with ' + c.name, tie(S, p.id, c.id) / 100 * .08);
      if (pol(S, l, 'flex')) add('Flexible hours', -.02);
      if (t.link === 'sequential') { var hvr = pol(S, l, 'handover'); if (hvr) add('Handover standard', hvr === 2 ? .08 : .03); if (S.upgrades.it2) add('Workflow system', .06); }
      if (t.link === 'reciprocal') { if (up(S, 'rooms', l)) add('Meeting rooms', .04); add('Management rhythm', (S.meters.rhythm - 50) / 500); }
    }
    if (t.skill === 'dig' && S.upgrades.it1) add('Basic IT system', .05);
    if (t.skill === 'sel' && S.upgrades.crm) add('CRM', .04);
    var ap = pol(S, l, 'approvals');
    if (t.target === 'cash' && ap) add(ap === 2 ? 'Strict approval rules' : 'Approval rules', ap === 2 ? .08 : .05);
    if (t.hist.length && t.hist[t.hist.length - 1] === 0) add('Root cause review', tierBonus(S, 'prb', .08, .1, l));
    return { p: clamp(x, .03, 1), parts: parts };
  }
  function taskQuality(S, q, t, p) {
    var gap = sk(p, t.skill) - (t.req + (t.skill === 'dig' ? S.digitalBar : 0));
    var base = gap >= 2 ? 1.15 : gap === 1 ? 1.08 : gap === 0 ? 1 : gap === -1 ? .85 : .7;
    return base * effortMult(S, p) * teamMult(S, q.dept, t.link) * mgrMult(S, p);
  }

  /* ---------- key moments: odds depend on who is in the room ---------- */
  function momentScore(S, p, skill) {
    var s = clamp(.12 + .17 * sk(p, skill), 0, 1);
    s *= 1 - Math.max(0, p.stress - 65) / 120;
    if (p.ramp > 0) s *= .85;
    if (!E.isMe(S, p)) { if (has(p, 'gogetter')) s += .05; if (has(p, 'ego')) s += .04; if (has(p, 'worrier')) s -= .03; }
    return clamp(s, .02, 1);
  }
  function combine(type, arr) {
    if (!arr.length) return 0;
    var min = 1, max = 0, sum = 0; arr.forEach(function (v) { if (v < min) min = v; if (v > max) max = v; sum += v; });
    var avg = sum / arr.length;
    return type === 'conj' ? .65 * min + .35 * avg : type === 'disj' ? .75 * max + .25 * avg : avg;
  }
  function eventCast(S, item) {
    var ev = item.def || D.EVENT[item.ev], cast = [], seenPos = {};
    var lead = item.mode === 'delegate' && item.delegate && working(S.people[item.delegate]) ? S.people[item.delegate] : E.me(S);
    cast.push({ p: lead, role: E.isMe(S, lead) ? 'You' : 'Sent in your place' });
    (ev.team || []).forEach(function (tpl) {
      for (var i = 0; i < S.order.length; i++) {
        var q = S.pos[S.order[i]]; if (q.tpl !== tpl || seenPos[q.id]) continue;
        seenPos[q.id] = 1;
        var h = holder(S, q.id);
        if (h && h.id === lead.id) return;
        cast.push(working(h) ? { p: h, role: q.title } : { p: null, role: q.title, vacant: !h });
        return;
      }
    });
    (item.extra || []).forEach(function (pid) { var x = S.people[pid]; if (working(x) && x.id !== lead.id) cast.push({ p: x, role: 'Involved' }); });
    return cast;
  }
  function eventOdds(S, item) {
    var ev = item.def || D.EVENT[item.ev], cast = eventCast(S, item);
    var scores = cast.map(function (c) { return c.p ? momentScore(S, c.p, ev.skill) : .2; });
    var extra = 0, notes = [];
    function add(label, v) { if (Math.abs(v) >= .005) { notes.push([label, v]); extra += v; } }
    add('Preparation blocks', (item.prep || 0) * .06);
    add('Practice: ' + D.SKILL[ev.skill].practice.en, tierBonus(S, ev.skill, .06, .09));
    if (item.mode === 'delegate') { add('You are not in the room', -.04); add('Delegation Framework', tierBonus(S, 'led', .06, .09)); }
    var ts = 0, tn = 0;
    for (var i = 0; i < cast.length; i++) for (var j = i + 1; j < cast.length; j++) if (cast[i].p && cast[j].p && !E.isMe(S, cast[i].p) && !E.isMe(S, cast[j].p)) { ts += tie(S, cast[i].p.id, cast[j].p.id); tn++; }
    if (tn) add('How the people involved get on', ts / tn / 100 * .1);
    var lead = cast[0].p;
    if (E.isMe(S, lead)) { var tr = 0, n2 = 0; cast.forEach(function (c) { if (c.p && !E.isMe(S, c.p)) { tr += c.p.trustCeo; n2++; } }); if (n2) add('Their trust in you', (tr / n2 - 50) / 100 * .12); }
    if (item.scale != null) add('Talks held so far', -(1 - item.scale) * .5);
    var ofx = S.ownFx || {}, grp = { cus: 'clients', neg: 'clients', sel: 'clients', fin: 'bank', acc: 'bank' }[ev.skill];
    if (grp === 'clients' && ofx.clients) add('Your key client work last week', .04 * ofx.clients);
    if (grp === 'bank' && ofx.bank) add('Your bank and investor work last week', .05 * ofx.bank);
    function oddsWith(arr) { return clamp(.1 + .95 * combine(ev.type, arr) - (ev.diff || 0) + extra, .04, .97); }
    var odds = oddsWith(scores);
    var parts = cast.map(function (c, i) {
      var alt = scores.slice(); alt[i] = .63;
      return { pid: c.p ? c.p.id : null, name: c.p ? c.p.name : 'Vacant seat', role: c.role, lvl: c.p ? sk(c.p, ev.skill) : 0, delta: odds - oddsWith(alt), vacant: !c.p };
    });
    var kSum = 0, kn = 0; cast.forEach(function (c) { if (c.p && !E.isMe(S, c.p)) { kSum += c.p.k; kn++; } });
    var width = .02 + .22 * (1 - (kn ? kSum / kn : 1)) * (tierOf(S, 'ana') >= 2 ? .45 : 1);
    var u = item.noise == null ? .5 : item.noise;
    return { odds: odds, lo: clamp(odds - width * (.4 + .6 * u), .01, .99), hi: clamp(odds + width * (.4 + .6 * (1 - u)), .01, .99), parts: parts, notes: notes, type: ev.type, skill: ev.skill };
  }

  /* ---------- knowledge: what the player can see ---------- */
  function reveal(S, p, n) {
    var out = [];
    if (p.misread && p.misread.length) { var wrong = p.misread.shift(); out.push({ wrong: wrong }); n--; }
    var hidden = p.traits.filter(function (t) { return p.seen.indexOf(t) < 0; });
    while (n-- > 0 && hidden.length) { var t = hidden.splice(Math.floor(rnd(S) * hidden.length), 1)[0]; p.seen.push(t); out.push({ id: t }); }
    return out;
  }
  function revealText(p, out) {
    return out.map(function (o) {
      return o.wrong ? 'Not ' + D.TRAIT[o.wrong].en + ' after all' : D.TRAIT[o.id].en + ' (' + D.TRAIT[o.id].th + ')';
    }).join(', ');
  }
  function knows(S, p) { return !!S.upgrades.hris || p.k >= .5; }
  function shownStress(S, p) {
    if (has(p, 'krengjai') && (E.jInterOf13 ? E.jInterOf13(p) : p.trustCeo) < 55 && !S.upgrades.hris) return Math.round(p.stress * .55);
    return Math.round(p.stress);
  }
  /* people compare the whole package with the market, not the salary alone */
  function rewards(S, p) {
    var pct = 0, head = 0;
    D.BENEFITS.forEach(function (b) { if (!b.cash) return; var L = b.levels[ben(S, b.id)] || b.levels[0]; pct += L.pct || 0; head += L.head || 0; });
    return p.salary * (1 + pct) + head;
  }
  /* what people expect differs by branch city */
  function locPay(S, p) { return S.branch && S.branch.pay && locOf(S, p) !== 'hq' ? S.branch.pay : 1; }
  function payGap(S, p) { return rewards(S, p) / (p.base * S.idx.pay * locPay(S, p) * (1 + D.MARKET_BENEFITS)) - 1; }
  function addUnc(S, v) {
    if (v > 0) v *= 1 - tierBonus(S, 'adp', .3, .4);
    S.meters.uncertainty = clamp(S.meters.uncertainty + v, 0, 100);
  }
  function applyFx(S, fx) {
    if (!fx) return;
    if (fx.cash) { S.cash += fx.cash; S.wkAcc.oneoff -= fx.cash; }
    if (fx.compliance) S.meters.compliance = clamp(S.meters.compliance + fx.compliance, 0, 100);
    if (fx.uncertainty) addUnc(S, fx.uncertainty);
    if (fx.sat) S.meters.sat = clamp(S.meters.sat + fx.sat, 0, 100);
    if (fx.bank) S.meters.bank = clamp(S.meters.bank + fx.bank, 0, 100);
    if (fx.backlog) S.backlogTHB = Math.max(0, S.backlogTHB + fx.backlog);
    if (fx.morale) people(S).forEach(function (p) { p.morale = clamp(p.morale + fx.morale, 0, 100); });
    if (fx.deptMorale) deptMembers(S, fx.deptMorale[0]).forEach(function (p) { p.morale = clamp(p.morale + fx.deptMorale[1], 0, 100); });
    if (fx.demand) S.shocks.push({ amt: fx.demand[0], weeks: fx.demand[1] });
  }
  function fxText(fx) {
    var out = [];
    if (!fx) return '';
    if (fx.cash) out.push((fx.cash > 0 ? '+' : '') + money(fx.cash) + ' cash');
    if (fx.backlog) out.push((fx.backlog > 0 ? '+' : '') + money(fx.backlog) + ' of signed work');
    if (fx.sat) out.push('client satisfaction ' + (fx.sat > 0 ? '+' : '') + fx.sat);
    if (fx.compliance) out.push('compliance risk ' + (fx.compliance > 0 ? '+' : '') + fx.compliance);
    if (fx.uncertainty) out.push('uncertainty ' + (fx.uncertainty > 0 ? '+' : '') + fx.uncertainty);
    if (fx.bank) out.push('bank trust ' + (fx.bank > 0 ? '+' : '') + fx.bank);
    if (fx.morale) out.push('morale ' + (fx.morale > 0 ? '+' : '') + fx.morale + ' for everyone');
    if (fx.deptMorale) out.push(D.DEPTS[fx.deptMorale[0]].en + ' morale ' + (fx.deptMorale[1] > 0 ? '+' : '') + fx.deptMorale[1]);
    if (fx.demand) out.push('demand +' + Math.round(fx.demand[0] * 100) + '% for ' + fx.demand[1] + ' weeks');
    return out.join(', ');
  }

  /* ---------- candidates ---------- */
  function taInSeat(S) { return people(S).some(function (p) { var q = posOf(S, p); return q && q.tpl === 'ta_specialist'; }); }
  function genCandidates(S, posId, extra) {
    var q = S.pos[posId]; if (!q || q.holder) return;
    /* a candidate you have interviewed waits up to 10 weeks; the rest of the pool turns over */
    if (!extra) S.cands = S.cands.filter(function (c) { return c.forPos !== posId || (c.interviewed && S.week - c.since < 10); });
    var kept = S.cands.filter(function (c) { return c.forPos === posId; }).length;
    var n = extra || Math.max(1, 3 + (taInSeat(S) ? 1 : 0) - kept), bias = taInSeat(S) ? .5 : 0;
    q.candAt = S.week;
    var awayC = S.branch && locOfUnit(S, q.dept) !== 'hq', brPay = awayC && S.branch.pay ? S.branch.pay : 1;
    if (awayC && S.branch.pool) n = Math.max(1, n + S.branch.pool);
    for (var i = 0; i < n; i++) {
      var p = makePerson(S, q.tpl, { bias: bias + (rnd(S) - .5) * .8, tenure: 0, k: .1 });
      delete S.usedNames[p.name];
      var claimed = {};
      for (var k in p.skills) claimed[k] = Math.min(5, p.skills[k].l + (rnd(S) < .35 ? 1 : 0));
      var sum = 0, cnt = 0; for (var k2 in p.skills) { sum += p.skills[k2].l; cnt++; }
      var ask = Math.round(D.POS[q.tpl].salary * S.idx.pay * brPay * (.9 + (sum / cnt - 2) * .09 + rnd(S) * .1) / 500) * 500;
      S.cands.push({ id: 'c' + (++S.seq), forPos: posId, person: p, claimed: claimed, ask: ask, interviewed: false, since: S.week, busy: [] });
    }
  }

  /* ---------- new game ---------- */
  function newGame(seed) {
    seed = (seed == null ? Math.floor(Math.random() * 2147483647) : seed) | 0;
    var S = {
      v: 10, usable: 20, usableNext: null, orders: [], ownBuff: {}, seed: seed, rs: seed, focus: [], insights: [], diag: [], ownFx: {}, fixes: [], series: [], payrun: null, evlog: [], workPrev: null, nLog: 0, seq: 0, week: 1, day: 0, phase: 'plan', over: null,
      cash: D.START_CASH || 3000000, backlogTHB: D.START_BACKLOG || 1300000, strike: 0,
      idx: { demand: 1, pay: 1, price: 1 }, digitalBar: 0, shocks: [], phase0: 0,
      meters: { sat: 68, compliance: 18, uncertainty: 15, strategy: 60, keyClient: 64, bank: 60, rhythm: 58, hrSvc: 66 },
      depts: { sales: { align: 58 }, delivery: { align: 55 }, fin: { align: 60 }, hr: { align: 62 } },
      people: {}, pos: {}, order: [], ties: {}, usedNames: {}, cands: [],
      practices: {}, upgrades: {}, benefits: {}, branch: null, objective: null, bestMonth: 0,
      locs: { hq: { office: 0, pol: {}, set: {}, up: {}, roll: {} } },
      cal: [], tpl: [], bumped: [], inbox: [], backlog: [], pending: null, urgent: null, lastResults: [],
      feed: [], history: [], months: [], macro: {}, cool: {}, starters: [],
      wk: { own: {}, townhall: 0, signal: {} }, wkAcc: { oneoff: 0 }, report: null,
      startHead: 0, left: 0, hired: 0, opts: { stopMonth: true, stopBurnout: true, stopBacklog: true }
    };
    S.phase0 = rnd(S) * 36;
    D.SKILLS.forEach(function (s) { S.practices[s.id] = { tier: 1, learn: 0, embed: 0, paid: {} }; });
    for (var bk in D.START_BENEFITS) S.benefits[bk] = D.START_BENEFITS[bk];
    var ceo = { id: 'ceo', name: 'You', pos: 'ceo', dept: 'exec', lvl: 6, d: { o: 55, c: 60, e: 55, a: 55, s: 60 }, traits: [], seen: [], misread: [], k: 1,
      skills: {}, salary: 0, base: 0, morale: 70, stress: 30, trustMgr: 100, trustCeo: 100, potential: 1, tenure: 100, ramp: 0, sick: 0, status: 'active', wk: { load: 0 } };
    var cs = { led: 3, str: 3, com: 3, dec: 3, int: 2, coa: 2, cus: 2, fin: 2, neg: 2, ana: 2, pln: 2, cfm: 1 };
    for (var k in cs) ceo.skills[k] = { l: cs[k], xp: 0 };
    S.people.ceo = ceo;
    S.pos.ceo = { id: 'ceo', tpl: 'ceo', title: D.POS.ceo.title, th: D.POS.ceo.th, dept: 'exec', lvl: 6, mgr: null, isMgr: true, holder: 'ceo', tasks: [] };
    S.order.push('ceo'); S.playerSeat = 'ceo';
    D.START_ORG.forEach(function (row) { makePosition(S, row[0], row[1], row[2]); });
    D.START_ORG.forEach(function (row) {
      if (D.START_VACANT[row[0]]) return;
      var a = D.AUTHORED[row[0]];
      var p = makePerson(S, row[1], a ? { name: a.name, d: a.d, traits: a.traits, skills: a.skills } : null);
      S.people[p.id] = p; seat(S, p, row[0]); p.since = 0;
    });
    /* starting relationships: mild goodwill inside teams, two sore spots */
    var all = people(S);
    for (var i = 0; i < all.length; i++) for (var j = i + 1; j < all.length; j++) {
      var a2 = all[i], b2 = all[j];
      if (a2.dept === b2.dept) S.ties[tkey(a2.id, b2.id)] = Math.round(clamp(9 + gauss(S) * 12, -30, 45));
    }
    function pid(key) { return S.pos[key] ? S.pos[key].holder : null; }
    function setTie(a, b, v) { if (pid(a) && pid(b)) S.ties[tkey(pid(a), pid(b))] = v; }
    setTie('pm1', 'hs', -34); setTie('c2', 'c3', -22); setTie('ac1', 'fo', 38);
    S.startHead = all.length;
    directReports(S).forEach(function (p) { p.loadSeen = 0; });
    Object.keys(D.START_VACANT).forEach(function (k) { if (S.pos[k]) genCandidates(S, k); });
    S.tpl = []; for (var b = 0; b < 20; b++) S.tpl.push(null);
    S.tpl[0] = { t: 'own', task: 'strategy' }; S.tpl[1] = { t: 'own', task: 'mgmt' }; S.tpl[4] = { t: 'own', task: 'clients' };
    S.tpl[8] = { t: 'own', task: 'strategy' }; S.tpl[12] = { t: 'own', task: 'clients' }; S.tpl[16] = { t: 'own', task: 'bank' };
    D.MACRO.forEach(function (m) { S.macro[m.id] = { week: ri(S, m.from, m.to), done: false }; });
    log(S, 'info', 'You take over as CEO of ' + D.COMPANY.en + ': ' + all.length + ' people, four departments, ' + money(S.cash) + ' in the bank.');
    E.planWeek(S);
    return S;
  }

  E.clamp = clamp; E.rnd = rnd; E.ri = ri; E.pick = pick; E.gauss = gauss; E.tie = tie; E.addTie = addTie; E.tkey = tkey; E.log = log; E.money = money;
  E.sk = sk; E.has = has; E.active = active; E.working = working; E.people = people; E.posOf = posOf; E.holder = holder; E.mgrOf = mgrOf;
  E.reportsOf = reportsOf; E.deptMembers = deptMembers; E.headPos = headPos; E.directReports = directReports;
  E.makePerson = makePerson; E.makePosition = makePosition; E.seat = seat; E.findTask = findTask; E.sharers = sharers; E.doerOf = doerOf; E.contactOf = contactOf;
  E.loadOf = loadOf; E.hourMult = hourMult; E.enablerFor = enablerFor; E.tierOf = tierOf; E.tierBonus = tierBonus;
  /* ---------- the player is a seat (v0.13) ----------
     Until v0.12 the rules said 'ceo' wherever they meant "the player". The player now holds S.playerSeat. In this build that is always the CEO seat,
     so nothing a player sees changes; a later scenario can put the player in a manager's seat without a rewrite.
     meId: the person in the player's seat. me: their record. isMe: is this person (or id) the player. */
  function meId(S) { if (E.SEAT_FIXED) return 'ceo';   /* test switch: the old hard-coded answer, to prove the hook changes nothing */
    var q = S.pos && S.pos[S.playerSeat || 'ceo']; return (q && q.holder) || 'ceo'; }
  function me(S) { return S.people[meId(S)]; }
  function isMe(S, x) { return (x && typeof x === 'object' ? x.id : x) === meId(S); }
  E.meId = meId; E.me = me; E.isMe = isMe; E.effortOld13 = effortOld;
  E.deptCoh = deptCoh; E.deptAlign = deptAlign; E.teamMult = teamMult; E.mgrEff = mgrEff; E.ceoEff = ceoEff; E.mgrMult = mgrMult; E.effortMult = effortMult;
  E.taskOdds = taskOdds; E.taskQuality = taskQuality; E.momentScore = momentScore; E.eventCast = eventCast; E.eventOdds = eventOdds;
  E.reveal = reveal; E.revealText = revealText; E.knows = knows; E.shownStress = shownStress; E.payGap = payGap; E.addUnc = addUnc; E.applyFx = applyFx; E.fxText = fxText;
  E.taInSeat = taInSeat; E.genCandidates = genCandidates; E.newGame = newGame; E.locPay = locPay;
  E.unitOrder = unitOrder; E.unit = unit; E.locOfUnit = locOfUnit; E.locOf = locOf; E.loc = loc; E.locIds = locIds; E.locName = locName;
  E.pol = pol; E.up = up; E.ben = ben; E.locPeople = locPeople; E.famOf = famOf; E.rolled = rolled; E.rewards = rewards;

  root.PO = E;
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
