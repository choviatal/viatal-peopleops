/* v0.13 (Build 9) rule checks, without a browser: lead times, the player seat hook, the hidden people engine, the report facts, the bots.
   Run: node test/theory.js [lead|seat|engine|report|bots|docs|save|all]   Every block prints its own line; the last line is THEORY OK. */
'use strict';
var assert = require('assert'), fs = require('fs'), path = require('path');
var BL = require('./baseline.js'), E = BL.E, B = BL.B, D = require('../src/data.js');
var n = 0, only = process.argv[2] || 'all';
function ok(c, m) { n++; assert(c, m); }
function want(k) { return only === 'all' || only === k; }
function game(seed, len, obj) { var S = E.newGame(seed); E.setLength(S, len || 12); E.setObjective(S, obj || 'people'); return S; }
function week(S, bot) { BL.week(S, bot || B.sensible); }
function people(S) { return Object.keys(S.people).map(function (k) { return S.people[k]; }).filter(function (p) { return !E.isMe(S, p) && p.status !== 'gone'; }); }

/* ---------- lead times (section 4) ---------- */
if (want('lead')) (function () {
  var L = E.LEAD13, names = [];
  Object.keys(D.UPGRADE).forEach(function (id) { ok(L.up[id] >= 1 && L.up[id] <= 4, 'every upgrade has a lead time of 1 to 4 weeks: ' + id); });
  ok(L.office[1] === 3 && L.office[2] === 4 && L.branch === 4 && L.max === 4, 'office moves 3 and 4 weeks, a branch 4, nothing above 4');
  var table = { it1: 1, it2: 2, crm: 2, hris: 2, lms: 2, it3: 3, rooms: 1, pantry: 2, quiet: 2, trainroom: 2, canteen: 3 };
  Object.keys(table).forEach(function (id) { ok(L.up[id] === table[id], 'lead time as in the prompt table: ' + id); });
  /* every upgrade: paid on order, no effect and no upkeep before the ready week, both from that week */
  Object.keys(D.UPGRADE).forEach(function (id) {
    var S = game(77 + names.length), u = D.UPGRADE[id]; names.push(u.en);
    S.cash = 9e6; S.locs.hq.office = 2; (u.req || []).forEach(function (r) { S.upgrades[r] = true; }); if (u.reqPractice) S.practices[u.reqPractice].tier = 3;
    var cash0 = S.cash, keep0 = E.upkeep(S), r = E.buyUpgrade(S, id);
    ok(r.ok && r.ready === S.week + L.up[id], id + ': ordered, ready in ' + L.up[id] + ' week(s)');
    ok(S.cash === cash0 - u.cost, id + ': the cost is paid on order');
    ok(!E.up(S, id, 'hq') && E.upkeep(S) === keep0, id + ': no effect and no upkeep on the order day');
    ok(E.canBuy(S, id).err && /week/.test(E.canBuy(S, id).err), id + ': cannot be ordered twice, and the answer names the week');
    var g = 0; while (S.week < r.ready && g++ < 40) { ok(!E.up(S, id, 'hq') && E.upkeep(S) === keep0, id + ': still nothing in week ' + S.week); week(S, B.nothing); if (S.over) break; }
    if (!S.over) ok(S.week === r.ready && E.up(S, id, 'hq') && E.upkeep(S) === keep0 + u.upkeep, id + ': effect and upkeep both start in the ready week');
  });
  /* office move and branch */
  var S = game(5); S.cash = 9e6; var rent0 = E.rent(S), cap0 = E.officeCap(S, 'hq'), r = E.upgradeOffice(S, 'hq');
  ok(r.ok && r.ready === S.week + 3 && E.rent(S) === rent0 && E.officeCap(S, 'hq') === cap0 && E.canUpgradeOffice(S, 'hq').err, 'medium office: paid now, same rent and room until the move');
  while (S.week < r.ready && !S.over) week(S, B.nothing);
  ok(S.over || (E.officeCap(S, 'hq') > cap0 && E.rent(S) > rent0), 'medium office: room and rent change in the move week');
  S = game(6); S.cash = 9e6; var rent1 = E.rent(S); r = E.openBranch(S, 0);
  ok(r.ok && r.ready === S.week + 4 && !S.branch && E.rent(S) === rent1 && E.canOpenBranch(S, 1).err, 'branch: paid now, no branch and no rent for 4 weeks');
  while (S.week < r.ready && !S.over) week(S, B.nothing);
  ok(S.over || (S.branch && S.locs.br1 && E.rent(S) > rent1), 'branch: it opens, with its rent, in the ready week');
  /* hiring: staff exactly 1 week, senior 1 to 3, manager 2 to 4 */
  var seen = { staff: {}, senior: {}, manager: {} };
  for (var s = 1; s <= 60; s++) {
    var G = game(900 + s); G.cash = 9e6;
    G.cands.forEach(function (c, i) { var q = G.pos[c.forPos]; if (!q || q.holder) return; q.lvl = [2, 4, 5, 1, 3][(s + i) % 5]; c.interviewed = true; var h = E.hire(G, c.id); if (!h.ok) return; var p = G.people[h.pid], w = p.startW13 - G.week, b = E.hireBand13(q.lvl); seen[b][w] = 1; ok(!E.working(p) && w <= 4, 'a hire is not at work before the first day, and waits 4 weeks at most'); });
  }
  ok(Object.keys(seen.staff).join() === '1', 'staff hires start exactly 1 week after the offer: ' + Object.keys(seen.staff));
  ok(Object.keys(seen.senior).every(function (w) { return +w >= 1 && +w <= 3; }) && Object.keys(seen.senior).length >= 2, 'senior hires start 1 to 3 weeks after: ' + Object.keys(seen.senior));
  ok(Object.keys(seen.manager).every(function (w) { return +w >= 2 && +w <= 4; }) && Object.keys(seen.manager).length >= 2, 'manager hires start 2 to 4 weeks after: ' + Object.keys(seen.manager));
  /* leaving: works the notice, or leaves now; for cause leaves the same week */
  S = game(41); var p = people(S).filter(function (x) { return E.working(x); })[0], cash = S.cash, T = E.letGoTerms(S, p);
  r = E.fire(S, p.id, 'notice');
  ok(r.ok && p.status === 'notice' && p.leaveAt === S.week + 4 && S.cash === cash - T.severance, 'let go with notice: works 4 more weeks, severance paid, no month in place of notice');
  var w0 = S.week; while (S.week < w0 + 4 && !S.over) { ok(p.status !== 'gone', 'still here in week ' + S.week); week(S, B.nothing); }
  week(S, B.nothing); ok(S.over || p.status === 'gone', 'and gone after the last day');
  S = game(42); p = people(S).filter(function (x) { return E.working(x); })[0]; r = E.fire(S, p.id, 'pay'); ok(r.ok !== false && p.status === 'gone', 'let go now: leaves the same week, as before');
  S = game(43); p = people(S).filter(function (x) { return E.working(x); })[0]; var mis0 = E.misconductOf; E.misconductOf = function () { return { at: 1, warnAt: 1 }; };
  r = E.fire(S, p.id, 'notice'); E.misconductOf = mis0; ok(p.status === 'gone', 'dismissed for cause: leaves the same week, even if notice was picked');
  console.log('lead times ok: ' + names.length + ' upgrades, office, branch, hires, leaving');
})();

/* ---------- the player seat hook (section 5) ---------- */
if (want('seat')) (function () {
  var same = 0;
  for (var s = 1; s <= 20; s++) {
    var a = BL.play(s * 7919 + 13, B.sensible, 12, 'people'); E.SEAT_FIXED = true; var b = BL.play(s * 7919 + 13, B.sensible, 12, 'people'); E.SEAT_FIXED = false;
    var ca = BL.clean(a), cb = BL.clean(b);
    if (JSON.stringify(ca) === JSON.stringify(cb) && JSON.stringify(E.report10(ca)) === JSON.stringify(E.report10(cb))) same++;
    ok(a.playerSeat === 'ceo' && E.meId(a) === 'ceo' && E.me(a) === a.people.ceo && E.isMe(a, 'ceo') && E.isMe(a, a.people.ceo), 'the player holds the CEO seat');
  }
  ok(same === 20, 'seat hook: with the player in the CEO seat, 20 seeds give the same state and report as the hard-coded check: ' + same + ' of 20');
  console.log('seat hook ok: 20 of 20 seeds identical');
})();


/* ---------- the hidden people engine: formulas (section 2) ---------- */
if (want('engine')) (function () {
  var S = game(4242, 12, 'people'), W = E.W13, t;
  for (var i = 0; i < 3; i++) week(S);
  var ps = people(S).filter(function (p) { return E.working(p) && p.status === 'active'; }), p = ps[0], q = ps[1];
  ok(ps.every(function (x) { return ['ach', 'aff', 'pow'].indexOf(x.motive) >= 0 && x.jDist != null && x.jProc != null && x.jInter != null && x.hyg && x.motivator != null && Array.isArray(x.promises) && x.target; }), 'every person carries the hidden values');
  ps.forEach(function (x) { ok(Math.abs(x.trustCeo - (W.T2.wDist * x.jDist + W.T2.wProc * x.jProc + W.T2.wInter * x.jInter)) < 1e-6, 'trust in the top seat is the blend of the three meters: ' + x.name); });
  ps.forEach(function (x) { var e = E.effortMult(S, x); ok(e >= W.T1.lo - 1e-9 && e <= W.T1.hi + 1e-9 && x.effE >= 0 && x.effE <= 1 && x.effI >= 0 && x.effI <= 1 && x.effV >= W.T1.vFloor - 1e-9 && x.effV <= 1, 'effort and its three parts stay inside their bounds: ' + x.name); });
  /* E: a harder target lowers the belief that it can be done; coaching raises it */
  var e0 = (E.setTarget13(S, p.id, 'steady'), E.eff13(S, p), p.effE), e1 = (E.setTarget13(S, p.id, 'stretch'), E.eff13(S, p), p.effE), e2 = (E.setTarget13(S, p.id, 'extreme'), E.eff13(S, p), p.effE);
  ok(e0 >= e1 && e1 >= e2 && e0 > e2, 'a harder target lowers effE: ' + [e0, e1, e2].map(function (v) { return v.toFixed(3); }).join(' > '));
  p.coachW13 = S.week; E.eff13(S, p); ok(p.effE >= e2 && (e2 >= 1 || p.effE > e2), 'coaching in the last 4 weeks raises effE'); p.coachW13 = null;
  /* I: the promise record */
  ok(E.promiseRecord13(0, 0) === .5 && E.promiseRecord13(1, 0) === 2 / 3 && E.promiseRecord13(4, 2) === 5 / 8, 'the promise record is (kept + 1) / (kept + broken + 2)');
  E.promise13(S, q.id, 'dayoff', S.week + 2); ok(E.openPromises13(S, q.id).length === 1 && E.promise13(S, q.id, 'dayoff', S.week + 2).err, 'a promise is open, and the same one cannot be made twice');
  var i0 = (E.eff13(S, q), q.effI), ji = q.jInter; E.giveDayOff13(S, q.id);
  ok(E.openPromises13(S, q.id).length === 0 && q.promises[0].state === 'kept' && q.jInter > ji - 1e-9 && q.off13 === S.week + 1, 'the day off given by the due week keeps the promise');
  E.eff13(S, q); ok(q.effI > i0, 'a kept promise raises effI');
  E.promise13(S, q.id, 'raise', S.week + 1); var i1 = q.effI, fl = q.sting13 || 0; week(S); week(S);
  ok(q.promises.some(function (x) { return x.what === 'raise' && x.state === 'broken'; }) && q.effI < i1 && (q.sting13 || 0) > fl, 'a promise past its due week is broken: effI falls and it is remembered');
  E.promise13(S, q.id, 'promo', S.week + 3); E.promiseNo13(S, q.id, 'promo'); ok(q.promises.filter(function (x) { return x.what === 'promo'; })[0].state === 'kept', 'an explained no keeps the promise');
  /* fair rules: only an unexplained inconsistent decision costs */
  var A = game(77, 12, 'people'); week(A); var a = people(A)[0], jp = function () { return people(A).reduce(function (s2, x) { return s2 + x.jProc; }, 0); }, j0 = jp();
  E.case13(A, 'dayoff', 'yes', a.id, false); ok(jp() === j0, 'the first case of a kind costs nothing');
  E.case13(A, 'dayoff', 'yes', a.id, false); ok(jp() === j0, 'the same answer again costs nothing');
  E.case13(A, 'dayoff', 'no', a.id, true); ok(jp() === j0, 'a different answer with the reason given costs nothing');
  E.case13(A, 'dayoff', 'yes', a.id, false); ok(jp() < j0, 'a different answer with no reason lowers fair-rules trust');
  /* asking the team */
  var j1 = jp(), on0 = E.pol(A, 'hq', 'flex'); E.togglePolicy(A, 'flex', 'hq'); ok(jp() < j1 && E.pol(A, 'hq', 'flex') !== on0, 'a policy changed without asking lowers fair-rules trust');
  var j2 = jp(), r = E.consult13(A, 'togglePolicy', 'hybrid', 'hq'), h0 = E.pol(A, 'hq', 'hybrid');
  ok(r.ok && E.pol(A, 'hq', 'hybrid') === h0 && A.cal.some(function (b) { return b && b.t === 'consult13'; }), 'asking first books one block and changes nothing yet');
  week(A); ok(E.pol(A, 'hq', 'hybrid') !== h0 && A.th13.ev.some(function (e) { return e.k === 'pol' && e.asked; }), 'the change is made once the team has been asked');
  ok(D.POLICY.appeal && D.POLICY.appeal.th, 'the Appeal process policy exists, with its Thai name');
  /* news */
  var N = game(91, 12, 'people'); week(N); N.backlog.slice().forEach(function (b) { if (b.kind === 'news13') E.deliver13(N, b.id, 'message'); }); var sum = function () { return people(N).reduce(function (s2, x) { return s2 + x.jInter; }, 0); };
  function tell(how) { E.news13(N, 1, 'Test news ' + how + '.', 'k' + how + N.week); var x = N.backlog.filter(function (b) { return b.kind === 'news13' && E.newsOf13(N, b.news).bad; }).pop(), b0 = sum(); E.deliver13(N, x.id, how); if (how !== 'message') week(N); return sum() - b0; }
  var dm = tell('message'); ok(dm < 0, 'bad news by message only lowers fair treatment: ' + dm.toFixed(1));
  ok(people(N).every(function (x) { return !E.working(x) || (x.sting13 || 0) > 0; }), 'and is remembered by everyone at work');
  E.news13(N, 1, 'Explained.', 'kx'); var xx = N.backlog.filter(function (b) { return b.kind === 'news13' && E.newsOf13(N, b.news).bad; }).pop(), rr = E.deliver13(N, xx.id, 'explain');
  ok(rr.ok && N.cal.some(function (b) { return b && b.t === 'townhall'; }) && E.newsOf13(N, xx.news).state === 'explain', 'explaining books a town hall (2 blocks)');
  E.news13(N, 1, 'Short.', 'ks'); var xs = N.backlog.filter(function (b) { return b.kind === 'news13' && E.newsOf13(N, b.news).bad; }).pop(); E.deliver13(N, xs.id, 'short');
  ok(N.cal.some(function (b) { return b && b.t === 'announce13'; }) && E.spanOf({ t: 'announce13' }) === 1, 'a short announcement books 1 block');
  week(N); ok(N.th13.ev.filter(function (e) { return e.k === 'news' && e.bad; }).map(function (e) { return e.how; }).sort().join() === 'explain,message,short', 'each way of telling is recorded as it happened');
  /* complaints */
  var C = game(55, 12, 'people'); week(C); var c = people(C)[2]; C.backlog = C.backlog.filter(function (x) { return x.kind !== 'complain13'; });
  E.pushBacklog(C, { kind: 'complain13', pid: c.id, c: 'tools', v: 0, due: 999, due13: C.week + 3, tries: 0 }); var cx = C.backlog.filter(function (x) { return x.kind === 'complain13'; })[0];
  ok(E.answer13(C, cx.id, 'recog').match === false && C.backlog.indexOf(cx) >= 0 && E.answer13(C, cx.id, 'recog').err, 'the wrong kind of fix leaves the complaint open, and cannot be tried twice');
  ok(E.answer13(C, cx.id, 'tools').match === true && C.backlog.indexOf(cx) < 0, 'the matching fix closes it');
  E.pushBacklog(C, { kind: 'complain13', pid: c.id, c: 'grow', v: 0, due: 999, due13: C.week + 3, tries: 0 }); var cg = C.backlog.filter(function (x) { return x.kind === 'complain13'; })[0], m0 = c.motivator;
  ok(E.answer13(C, cg.id, 'space').match === false && E.answer13(C, cg.id, 'lead').match === true && c.motivator > m0, 'a growth complaint is answered by a growth fix, not by comfort');
  /* a day off asked for by the person */
  E.pushBacklog(C, { kind: 'dayoff13', pid: c.id, due: 999, due13: C.week + 1 }); var dx = C.backlog.filter(function (x) { return x.kind === 'dayoff13'; })[0];
  ok(E.dayoffAns13(C, dx.id, 'later').ok && E.openPromises13(C, c.id).some(function (x) { return x.what === 'dayoff'; }), 'a day off put off becomes a promise');
  /* drivers */
  var cnt = { ach: 0, aff: 0, pow: 0 }; for (var s = 1; s <= 20; s++) people(game(s * 31, 12)).forEach(function (x) { cnt[x.motive]++; });
  ok(cnt.ach > 20 && cnt.aff > 20 && cnt.pow > 20, 'all three drivers occur: ' + JSON.stringify(cnt));
  var hp = people(C).filter(function (x) { return !x.motiveSeen; })[0]; ok(E.hint13(C, hp, null) && hp.motiveSeen && E.HINT13[hp.motive].indexOf(E.hintText13(C, hp)) >= 0, 'a hint is a soft line, never the tag');
  /* comfort is not an engine: morale above the neutral point adds nothing */
  var m = people(C).filter(function (x) { return E.working(x); })[0]; m.morale = 61; var hi1 = E.effortMult(C, m); m.morale = 95; var hi2 = E.effortMult(C, m); m.morale = 30; var lo = E.effortMult(C, m);
  ok(Math.abs(hi1 - hi2) < 1e-9 && lo < hi1, 'morale above ' + W.T4.morale + ' adds no effort; below it still costs');
  console.log('engine ok: effort, promises, fair rules, asking first, news, complaints, days off, drivers');
})();

/* ---------- the report (section 3): every row of the lens table, from events only ---------- */
if (want('report')) (function () {
  var src = fs.readFileSync(path.join(__dirname, '..', 'src', 'engine-report13.js'), 'utf8'), body = src.slice(src.indexOf('E.facts13 = '), src.indexOf('var report0'));
  var HIDDEN = ['jDist', 'jProc', 'jInter', 'effE', 'effI', 'effV', 'hyg', 'motivator', 'rew13', 'trustCeo', 'motive', 'sting13', 'fix13'];
  HIDDEN.forEach(function (k) { ok(!new RegExp('\\.' + k + '\\b').test(body), 'the report facts never read the hidden value ' + k); });
  var need = { deleg: ['target13', 'order13'], judge: ['answer13', 'move13'], dev: ['coach13', 'recog13'], rel: ['news13', 'comfort13'], fair: ['promise13', 'share13', 'case13', 'ask13'] };
  var S = BL.play(4242, B.handsOn, 12, 'people'), R = E.report9(S), R10 = E.report10(S);
  ok(R.lenses.length === 6 && R.lenses.map(function (l) { return l.id; }).join() === 'time,deleg,judge,dev,rel,fair', 'six lenses, the same six');
  Object.keys(need).forEach(function (l) { var L = R.lenses.filter(function (x) { return x.id === l; })[0]; need[l].forEach(function (k) { var f = L.facts.filter(function (x) { return x.k === k; })[0]; ok(f && typeof f.t === 'string' && f.t.length > 10 && Array.isArray(f.refs), 'lens ' + l + ' carries the fact ' + k); }); });
  function fact(l, k) { return R.lenses.filter(function (x) { return x.id === l; })[0].facts.filter(function (x) { return x.k === k; })[0]; }
  ok(/^Promises made \d+, kept \d+, broken \d+, still open \d+\.$/.test(fact('fair', 'promise13').t) && fact('fair', 'promise13').of > 0, 'promises: ' + fact('fair', 'promise13').t);
  ok(/^Bad news told \d+ times?: explained with questions \d+, short announcement \d+, message only \d+/.test(fact('rel', 'news13').t), 'bad news: ' + fact('rel', 'news13').t);
  ok(/^\d+ of \d+ (answer|answers) to a complaint matched/.test(fact('judge', 'answer13').t), 'complaints: ' + fact('judge', 'answer13').t);
  ok(/^\d+ of \d+ stretch or extreme targets? went to/.test(fact('deleg', 'target13').t), 'targets: ' + fact('deleg', 'target13').t);
  ok(/The same kind of case was decided differently from the last one \d+ times?/.test(fact('fair', 'case13').t), 'cases: ' + fact('fair', 'case13').t);
  /* counted from events: the same numbers come out when every hidden value is wiped before the report is built */
  var W2 = JSON.parse(JSON.stringify(S)); Object.keys(W2.people).forEach(function (id) { var p = W2.people[id]; HIDDEN.forEach(function (k) { if (k !== 'trustCeo') delete p[k]; }); });
  var F1 = E.facts13(S, R.lastW), F2 = E.facts13(W2, R.lastW); ok(JSON.stringify(F1) === JSON.stringify(F2), 'the facts are the same with every hidden value removed');
  /* a driver match counts only once the hint was found */
  var G = game(808, 12, 'people'); week(G); var g = people(G)[0]; g.motiveSeen = false; G.th13.ev.push({ k: 'recog', pid: g.id, seen: 0, match: 1, w: 1, d: 0 }); G.th13.ev.push({ k: 'recog', pid: g.id, seen: 1, match: 1, w: 1, d: 1 });
  var fr = E.facts13(G, 12).dev.filter(function (x) { return x.k === 'recog13'; })[0]; ok(fr.n === 1 && fr.of === 1, 'recognition counts as a match only when the driver was already known: ' + fr.t);
  /* the floor on 20 seeds: each 12-week game deals the four new moments, and every lens has enough to go on */
  var miss = [], lensMiss = [];
  for (var s = 1; s <= 20; s++) {
    var Y = BL.play(s * 7919 + 13, B.handsOn, 12, 'people'); if (Y.over && Y.over.why === 'cash') continue;
    var c = E.floorCount9(Y, 12); ['bad13', 'cmp13', 'cmf13', 'grw13'].forEach(function (k) { if (c[k] < E.FLOOR9[k]) miss.push(s + ':' + k); });
    E.report9(Y).lenses.forEach(function (L) { if (!L.ok) lensMiss.push(s + ':' + L.id); });
  }
  ok(!miss.length, 'every 12-week game deals bad news, a peer comparison, a comfort complaint and a growth complaint: misses ' + miss.join(' '));
  ok(!lensMiss.length, 'every lens has enough decisions to read on 20 seeds: misses ' + lensMiss.join(' '));
  /* lead times in the report */
  var Lq = game(606, 12, 'people'); week(Lq); E.buyUpgrade(Lq, 'it1', 'hq'); week(Lq); week(Lq);
  var fo = E.facts13(Lq, 12).deleg.filter(function (x) { return x.k === 'order13'; })[0]; ok(fo.n === 1 && /ordered week 2, ready week 3/.test(fo.refs[0].x), 'an order shows when it was ordered and when it was ready: ' + fo.refs[0].x);
  console.log('report ok: ' + Object.keys(need).reduce(function (a, k) { return a + need[k].length; }, 0) + ' facts on five lenses, from events only');
})();

/* ---------- no theory name where a player can see it ---------- */
if (want('words')) (function () {
  var acorn = require('acorn'), BAN = /vroom|expectancy|instrumentality|valence|mcclelland|herzberg|hygiene|motivator|justice|distributive|procedural|interactional|hackman/i;
  var bjs = fs.readFileSync(path.join(__dirname, '..', 'build.js'), 'utf8'), dir = path.join(__dirname, '..', 'src');
  var files = fs.readdirSync(dir).filter(function (f) { return /\.js$/.test(f) && f !== 'theory-registry.js' && !/three|entry/.test(f); }), hits = [], nstr = 0;
  ok(bjs.indexOf('theory-registry') < 0, 'the registry with the theory names is not in any build list');
  files.forEach(function (f) {
    var ast = acorn.parse(fs.readFileSync(path.join(dir, f), 'utf8'), { ecmaVersion: 2022 });
    (function walk(n, key) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(function (x) { walk(x); }); return; }
      if (n.type === 'Literal' && typeof n.value === 'string') { nstr++; if (BAN.test(n.value)) hits.push(f + ': ' + n.value.slice(0, 60)); }
      if (n.type === 'TemplateElement' && BAN.test(n.value.raw)) hits.push(f + ': ' + n.value.raw.slice(0, 60));
      for (var k in n) if (k !== 'type' && n[k] && typeof n[k] === 'object') walk(n[k], k); })(ast);
  });
  ok(!hits.length, 'no theory word in any text the game can show (' + nstr + ' strings in ' + files.length + ' files): ' + hits.slice(0, 5).join(' | '));
  ['style.css', 'office.css'].forEach(function (f) { var p = path.join(dir, f); if (fs.existsSync(p)) ok(!BAN.test(fs.readFileSync(p, 'utf8')), 'no theory word in ' + f); });
  /* the report and the journal of played games */
  var S = BL.play(4242, B.handsOn, 12, 'people'), txt = JSON.stringify(E.report10(S)) + JSON.stringify(S.feed.map(function (f) { return f.x; })) + JSON.stringify(S.journal.map(function (j) { return j.x; }));
  ok(!BAN.test(txt), 'no theory word in the report, the log or the journal of a played game');
  /* what is sent to a browser: comments are stripped, so no author name travels either */
  var pub = path.join(__dirname, '..', 'bundles');
  if (fs.existsSync(path.join(pub, 'game.js'))) ['game.js', 'pitch.js', 'admin.js'].forEach(function (f) { var t = fs.readFileSync(path.join(pub, f), 'utf8'); ok(!/vroom|mcclelland|herzberg|hackman|colquitt|expectancy theory|two-factor|acquired needs/i.test(t), 'the built ' + f + ' carries no theory name'); });
  console.log('words ok: ' + nstr + ' strings checked');
})();

/* ---------- the docs are written from the registry ---------- */
if (want('docs')) (function () {
  var doc = require('../scripts/theory-doc.js'), REG = require('../src/theory-registry.js');
  ok(fs.existsSync(doc.file) && fs.readFileSync(doc.file, 'utf8') === doc.build(), 'docs/THEORY-ENGINE.md matches the registry and the weights (run node scripts/theory-doc.js)');
  Object.keys(E.THEORY).forEach(function (id) { ok(REG[id] && REG[id].name && REG[id].source, 'the registry names ' + id + ' and its source'); });
  ok(E.THEORY.T5.deferred && ['T1', 'T2', 'T3', 'T4'].every(function (id) { return Object.keys(E.THEORY[id].weights).length > 3; }), 'T1 to T4 carry weights; T5 is deferred');
  var src = fs.readFileSync(path.join(__dirname, '..', 'src', 'engine-theory.js'), 'utf8'); ['T1 ', 'T2 ', 'T3 ', 'T4 '].forEach(function (t) { ok(src.indexOf('/* ---------- ' + t) >= 0, 'the rules file has a comment block for ' + t.trim()); });
  var bjs = fs.readFileSync(path.join(__dirname, '..', 'build.js'), 'utf8'); ok(/ONLINE_PITCH[^;]*LIVE/.test(bjs) && /ONLINE_GAME[^;]*LIVE/.test(bjs), 'pitch mode and the tester game are built from the same list of rule files');
  console.log('docs ok');
})();

/* ---------- an unfinished save from v0.12 loads, takes the new rules and plays on ---------- */
if (want('save')) (function () {
  var S = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'v012-save-week5.json'), 'utf8')), w0 = S.week, trust = {}, ups = JSON.stringify(S.upgrades);
  ok(!S.th13 && w0 === 5, 'the fixture is a v0.12 save at week 5');
  Object.keys(S.people).forEach(function (id) { trust[id] = S.people[id].trustCeo; });
  E.migrate13(S);
  var ps = people(S);
  ok(ps.every(function (p) { return Math.abs(p.jDist - trust[p.id]) < 1e-9 && Math.abs(p.jProc - trust[p.id]) < 1e-9 && Math.abs(p.jInter - trust[p.id]) < 1e-9 && Math.abs(p.trustCeo - trust[p.id]) < 1e-6; }), 'all three meters start at the trust the person had');
  var S2 = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'v012-save-week5.json'), 'utf8')); E.migrate13(S2);
  ok(ps.every(function (p) { return p.motive && p.motive === S2.people[p.id].motive; }), 'drivers come from the person\'s own dials on a fixed seed: the same every time the save is opened');
  ok(JSON.stringify(S.upgrades) === ups && !E.ordersOpen13(S).length, 'what was bought stays ready');
  for (var i = 0; i < 4; i++) week(S);
  ok(S.week === w0 + 4 && !S.over && S.th13.ev.length > 0, 'it plays on 4 more weeks without error');
  var R = E.report10(S); ok(R && E.report9(S).lenses.length === 6, 'and its report opens');
  var done = BL.play(31, B.sensible, 12, 'people'), snap = JSON.stringify(done); delete done.th13; var d2 = JSON.parse(JSON.stringify(done)); E.migrate13(d2);
  ok(done.over && !d2.th13, 'a finished run is left as it is');
  console.log('save ok: a v0.12 save at week ' + w0 + ' migrates and plays to week ' + S.week);
})();

/* ---------- v0.13.1: departments, heads, desks ---------- */
if (want('org')) (function () {
  var S = game(4242, 12, 'people'); week(S);
  ok(D.DEPTS.co.en === 'CEO Office' && D.DEPTS.co.th === 'สำนักงานประธานบริหาร' && D.DEPTS.it.th === 'ฝ่ายไอที' && D.POS.it_mgr.title === 'IT Manager' && D.POS.it_mgr.th === 'ผู้จัดการฝ่ายไอที' && D.POS.it_mgr.salary === 90000 && D.POS.it_mgr.tasks.length === 5 && D.POLICY.appeal.th === 'กระบวนการอุทธรณ์', 'the new groups, the IT Manager and the Thai names as agreed');
  var G = E.openGroups13(S);
  ok(G.map(function (g) { return g.dept; }).join() === 'co,sales,delivery,fin,hr,it', 'the jobs to open come in sections: ' + G.map(function (g) { return g.dept; }).join());
  ok(G[0].jobs.join() === 'secretary' && G[1].jobs[0] === 'head_sales' && G[2].jobs[0] === 'head_delivery' && G[3].jobs[0] === 'fin_mgr' && G[4].jobs[0] === 'hr_mgr' && G[5].jobs.join() === 'it_mgr,it_specialist' && G[4].jobs.indexOf('admin_it') > 0, 'each section starts with its head job; Admin & IT Officer stays in HR & Admin');
  ok(E.defaultMgr13(S, 'ae') === 'hs' && E.defaultMgr13(S, 'consultant') === 'hd' && E.defaultMgr13(S, 'accountant') === 'fm' && E.defaultMgr13(S, 'hr_officer') === 'hm', 'a new seat reports to the head of its department by default');
  ok(E.defaultMgr13(S, 'secretary') === 'ceo' && E.defaultMgr13(S, 'it_specialist') === 'ceo' && E.defaultMgr13(S, 'head_sales') === 'ceo', 'CEO Office, IT without a manager, and any head job report to the CEO');
  var a = E.addPosition(S, 'secretary', 'ceo'), b = E.addPosition(S, 'it_specialist', 'ceo'), c = E.addPosition(S, 'it_specialist', 'hm');
  ok(S.pos[a.id].dept === 'co' && S.pos[b.id].dept === 'it' && S.pos[c.id].dept === 'hr', 'Secretary: CEO Office. IT Specialist under the CEO: IT. Under the HR Manager: HR & Admin');
  E.setManager(S, b.id, 'hm'); ok(S.pos[b.id].dept === 'hr', 'an IT seat moved under the HR Manager becomes HR & Admin');
  E.setManager(S, b.id, 'ceo'); ok(S.pos[b.id].dept === 'it', 'moved back to the CEO it is IT again');
  var m = E.addPosition(S, 'it_mgr', 'hm');
  ok(m.ok && S.pos[m.id].mgr === 'ceo' && S.pos[m.id].dept === 'it' && S.pos[m.id].isMgr && !S.pos[m.id].second13 && E.defaultMgr13(S, 'it_specialist') === m.id, 'the first IT Manager is a normal head: reports to the CEO, no penalty, and IT seats now default to it');
  function fill(G2, id) { var cd = G2.cands.filter(function (x) { return x.forPos === id; })[0]; if (!cd) { E.genCandidates(G2, id, 2); cd = G2.cands.filter(function (x) { return x.forPos === id; })[0]; } cd.interviewed = true; var r = E.hire(G2, cd.id, id), np = G2.people[r.pid]; np.sick = 0; np.offWhy = null; return np; }
  var itm = fill(S, m.id); S.meeting = null; var M = E.meeting(S);
  ok(M.rows.some(function (r) { return r.d === 'it' && r.p === itm.id; }) && E.MEET_TEAMS.length === 4, 'the IT Manager reports for IT in the management meeting');
  /* a second head */
  var hs = S.people[S.pos.hs.holder], j0 = hs.jInter, d0 = hs.jDist, st0 = hs.sting13 || 0, mo = hs.morale;
  var h2 = E.addPosition(S, 'head_sales', 'hd');
  ok(h2.ok && S.pos[h2.id].mgr === 'ceo' && S.pos[h2.id].dept === 'sales' && S.pos[h2.id].second13 === S.week, 'a second Head of Sales can be opened: it reports to the CEO and stays in Sales');
  ok(hs.jInter < j0 && hs.jDist < d0 && (hs.sting13 || 0) > st0 && hs.morale < mo, 'the head already there takes it as being passed over');
  ok(E.headPos(S, 'sales').id === 'hs', 'the one who was there first is the head');
  var al0 = S.depts.sales.align; E.org13Week(S); ok(S.depts.sales.align === al0, 'no weekly cost while the second seat is empty');
  var n2 = fill(S, h2.id); ok(E.tie(S, n2.id, hs.id) <= -25, 'the two heads start with a strained relationship: ' + E.tie(S, n2.id, hs.id));
  al0 = S.depts.sales.align; var un0 = S.meters.uncertainty; E.org13Week(S);
  ok(Math.abs(S.depts.sales.align - (al0 - E.W13.ORG.twoAlign)) < 1e-9 && S.meters.uncertainty > un0, 'two heads in one department: alignment slips and uncertainty rises every week');
  for (var i = 0; i < 6 && !S.over; i++) week(S);
  ok(S.week >= 7 || S.over, 'a company with a CEO Office, an IT team with its manager and two heads of Sales plays on without error to week ' + S.week);
  var keep = S.pos.hs.holder; S.pos.hs.holder = null; ok(E.headPos(S, 'sales').id === h2.id, 'if the first head\'s seat empties, the other one is the head'); S.pos.hs.holder = keep;
  /* desks */
  var X = game(77, 12, 'people'); week(X);
  ok(E.officeCap(X, 'hq') === 24 && E.deskLimit13(X, 'hq') === 30, 'small office: built for 24, desks up to 30');
  var k = 0, r; while ((r = E.addPosition(X, 'consultant', 'hd')).ok && k++ < 60) { /* open seats until refused */ }
  ok(E.desksAt13(X, 'hq') === 30 && /no room for another desk/.test(r.err || ''), 'opening a seat is refused once the office has desks for a quarter over its capacity: ' + (r.err || ''));
  X.locs.hq.office = 1; ok(E.deskLimit13(X, 'hq') === 47, 'medium office: 38, desks up to 47'); X.locs.hq.office = 2; ok(E.deskLimit13(X, 'hq') === 75, 'large office: 60, desks up to 75'); X.locs.hq.office = 0;
  ok(E.crowdCost13(0) === 0 && E.crowdCost13(1) === 15 && E.crowdCost13(2) === 30 && E.crowdCost13(3) === 55 && E.crowdCost13(6) === 130, 'each person over capacity: 15 points for the first two, 25 for each one after');
  var c0 = E.crowding, px = people(X)[0], sp0 = (E.hyg13(X), px.hyg.space); E.crowding = function () { return 3; }; E.hyg13(X); var sp3 = px.hyg.space; E.crowding = c0; E.hyg13(X);
  ok(sp3 >= Math.min(100, sp0 + 55) - 1e-9, 'three people over capacity raise the unmet need for space by 55 points (to the cap of 100): ' + sp0 + ' -> ' + sp3);
  ok(E.crowdLeave13(0) === 0 && E.crowdLeave13(3) === 0 && E.crowdLeave13(4) > 0 && Math.abs(E.crowdLeave13(6) - 3 * E.crowdLeave13(4)) < 1e-12, 'a packed office makes people leave only from 4 over capacity, and more with each person after that');
  var fl0 = (E.week13(X), px.fl13 || 0); E.crowding = function () { return 5; }; E.week13(X); var fl5 = px.fl13 || 0; E.crowding = c0;
  ok(Math.abs((fl5 - fl0) - E.crowdLeave13(5)) < 1e-6 || fl5 > fl0, 'five over capacity raises the weekly chance of leaving for a person there: ' + fl0.toFixed(4) + ' -> ' + fl5.toFixed(4));
  /* a save from before this build */
  var O = game(505, 12, 'people'); week(O); var s1 = E.addPosition(O, 'secretary', 'ceo'), t1 = E.addPosition(O, 'it_specialist', 'ceo'), t2 = E.addPosition(O, 'it_specialist', 'hm');
  O.pos[s1.id].dept = 'hr'; O.pos[t1.id].dept = 'hr'; delete O.org13; delete O.depts.co; delete O.depts.it; E.org13(O);
  ok(O.pos[s1.id].dept === 'co' && O.pos[t1.id].dept === 'it' && O.pos[t2.id].dept === 'hr' && O.depts.co && O.depts.it, 'an older save: a Secretary or IT Specialist under the CEO joins the new group; one under the HR Manager stays');
  console.log('org ok: sections, default manager, CEO Office, IT and its manager, a second head, desk limits, crowding, older saves');
})();

/* ---------- v0.13.1: a promise is about something specific ---------- */
if (want('promise')) (function () {
  var S = game(4242, 12, 'people'); week(S); week(S);
  var ps = people(S).filter(function (x) { return E.working(x) && x.status === 'active'; }), p = ps[1], q = ps[3], l0 = E.loadOf, over = {};
  E.loadOf = function (S2, x) { return over[x.id] != null ? over[x.id] : l0.apply(this, arguments); };
  try {
    ok(Object.keys(E.PROMISE13).sort().join() === 'ask,dayoff,fix,load,promo,raise,teamload,train,vacancy' && Object.keys(E.TARGET13).join() === 'steady,stretch,extreme', 'the kinds of promise, and the three targets (the top one is Extreme)');
    /* nothing hidden: a workload the player has not seen is not offered */
    S.upgrades.hris = false; p.loadSeen = null; over[p.id] = 1.3;
    ok(!E.promiseOffers13(S, p).stats.some(function (x) { return x.v === 'load'; }), 'a workload the player has not seen carries no tick box');
    p.loadSeen = 1.3; var off = E.promiseOffers13(S, p);
    ok(off.stats.some(function (x) { return x.v === 'load' && x.what === 'load'; }), 'a workload seen to be over full hours can carry a promise');
    /* workload: judged in the due week */
    ok(E.promise13(S, p.id, 'load', S.week + 1).ok && E.promise13(S, p.id, 'load', S.week + 1).err && !E.promiseOffers13(S, p).stats.some(function (x) { return x.v === 'load'; }), 'the promise is open, cannot be made twice, and its tick box is gone');
    over[p.id] = .95; week(S); week(S);     /* made in week w, due in week w + 1: judged when that week closes */
    ok(p.promises.filter(function (x) { return x.what === 'load'; })[0].state === 'kept', 'workload at or under full hours in the due week: kept');
    over[q.id] = 1.3; q.loadSeen = 1.3; E.promise13(S, q.id, 'load', S.week + 1); week(S); week(S);
    ok(q.promises.filter(function (x) { return x.what === 'load'; })[0].state === 'broken', 'still over full hours in the due week: broken');
    /* a problem in the log */
    E.log(S, 'bad', 'Test problem one.', { pid: p.id }); var n1 = S.feed[S.feed.length - 1].n; E.log(S, 'bad', 'Test problem two.', { pid: p.id }); var n2 = S.feed[S.feed.length - 1].n;
    off = E.promiseOffers13(S, p); ok(off.log[n1] && off.log[n1].what === 'fix' && off.log[n2], 'a problem from the last weeks can carry a promise');
    E.oneTopic(S, p, { k: 'log', v: n1, label: 'Test problem one', pr: { what: 'fix', ref: n1, due: 2 } }); E.promise13(S, p.id, 'fix', S.week + 1, { ref: 987654 });   /* a line nobody will put right */
    ok(p.promises.filter(function (x) { return x.what === 'fix' && x.state === 'open'; }).length === 2, 'the tick box on a 1:1 topic makes the promise about that very line; two problems, two promises');
    E.entry(S, n1).fixed = S.week; week(S); week(S);
    var f1 = p.promises.filter(function (x) { return x.ref === n1; })[0], f2 = p.promises.filter(function (x) { return x.ref === 987654; })[0];
    ok(f1.state === 'kept' && f2.state === 'broken', 'put right: kept. Not put right by the due week: broken');
    /* their complaint */
    S.backlog = S.backlog.filter(function (x) { return x.kind !== 'complain13'; });
    E.pushBacklog(S, { kind: 'complain13', pid: p.id, c: 'tools', v: 0, due: 999, due13: S.week + 3, tries: 0 }); var cx = S.backlog.filter(function (x) { return x.kind === 'complain13'; })[0];
    off = E.promiseOffers13(S, p); ok(off.asks.some(function (x) { return x.id === cx.id && x.what === 'ask'; }), 'their open complaint can carry a promise');
    E.promise13(S, p.id, 'ask', S.week + 2, { ref: cx.id }); E.answer13(S, cx.id, 'recog'); ok(p.promises.filter(function (x) { return x.what === 'ask'; })[0].state === 'open', 'the wrong answer does not keep it');
    E.answer13(S, cx.id, 'tools'); ok(p.promises.filter(function (x) { return x.what === 'ask'; })[0].state === 'kept', 'the matching answer keeps it');
    /* pay, training: the talking point with its tick box */
    var r = ps[4]; E.oneTopic(S, r, { k: 'stat13', v: 'pay', label: 'Pay', pr: { what: 'raise', due: 2 } }); ok(E.openPromises13(S, r.id).some(function (x) { return x.what === 'raise' && x.dueWeek === S.week + 2; }), 'a pay review promised in a 1:1 about their pay');
    E.promiseNo13(S, r.id, 'raise'); ok(r.promises.filter(function (x) { return x.what === 'raise'; })[0].state === 'kept', 'a no with the reason keeps a pay promise');
    E.promise13(S, r.id, 'train', S.week + 2); S.cal = S.cal.map(function () { return null; }); E.addBlock(S, { t: 'coach', pid: r.id, skill: 'com' }); week(S, function () {});   /* a week with only this block on the calendar */
    ok(r.promises.filter(function (x) { return x.what === 'train'; })[0].state === 'kept', 'a coaching block keeps a training promise');
    /* the team: fewer overloaded, a seat filled */
    var t = ps.filter(function (x) { return E.posOf(S, x) && E.posOf(S, x).dept === 'delivery' && !E.posOf(S, x).isMgr; })[0], mate = ps.filter(function (x) { return x !== t && E.posOf(S, x) && E.posOf(S, x).dept === 'delivery'; })[0];
    over = {}; over[mate.id] = 1.4; off = E.promiseOffers13(S, t); ok(off.dash.workload && off.dash.workload.what === 'teamload', 'the team\'s workload on the dashboard can carry a promise when someone in the team is overloaded');
    E.promise13(S, t.id, 'teamload', S.week + 1); over[mate.id] = .9; ps.forEach(function (x) { if (over[x.id] == null) over[x.id] = .9; }); week(S); week(S);
    ok(t.promises.filter(function (x) { return x.what === 'teamload'; })[0].state === 'kept', 'fewer overloaded people in the team in the due week: kept');
    var seat = E.addPosition(S, 'consultant', 'hd'); off = E.promiseOffers13(S, t); ok(off.dash.vacancies && off.dash.vacancies.what === 'vacancy', 'an open seat in their team can carry a promise');
    E.promise13(S, t.id, 'vacancy', S.week + 3); var cd = S.cands.filter(function (x) { return x.forPos === seat.id; })[0]; cd.interviewed = true; E.hire(S, cd.id, seat.id); week(S);
    ok(t.promises.filter(function (x) { return x.what === 'vacancy'; })[0].state === 'kept', 'the seat filled: kept');
    ok(!E.promiseOffers13(S, t).dash.cash && !E.promiseOffers13(S, t).dash.revenue, 'cash and profit carry no tick box');
    /* the target switch */
    E.oneTopic(S, t, { k: 'target13', v: 'extreme', label: 'Extreme target' }); ok(t.target === 'extreme', 'the 1:1 agrees an Extreme target');
    var fx = S.th13.ev.filter(function (e) { return e.k === 'kept'; }).length, bx = S.th13.ev.filter(function (e) { return e.k === 'broken'; }).length, rep = E.facts13(S, 12).fair.filter(function (x) { return x.k === 'promise13'; })[0];
    ok(rep.n === fx && new RegExp('kept ' + fx + ', broken ' + bx).test(rep.t), 'the report counts them: ' + rep.t);
  } finally { E.loadOf = l0; }
  console.log('promise ok: workload, a problem, a complaint, pay, training, the team, an open seat');
})();

/* ---------- the bots (the test list of Build 9) ---------- */
if (want('bots')) (function () {
  var rows = [];
  function tot(name, bot, len) { var r = { name: name, resign: 0, eff: 0, tasks: 0, surv: 0, comp: 0, proc: 0, pct: 0, weeks: 0 };
    for (var s = 1; s <= 20; s++) { var S = BL.play(s * 7919 + 13, bot, len || 52, 'revenue'), ps = people(S).filter(function (p) { return E.working(p); });
      r.resign += S.th13.ev.filter(function (e) { return e.k === 'resign'; }).length; r.eff += ps.reduce(function (a, p) { return a + E.effortMult(S, p); }, 0) / Math.max(1, ps.length) / 20;
      r.tasks += S.history.reduce(function (a, h) { return a + (h.ok || 0); }, 0) / 20; r.surv += S.over && S.over.why === 'cash' ? 0 : 1; r.comp += S.th13.ev.filter(function (e) { return e.k === 'complaint'; }).length;
      r.proc += people(S).reduce(function (a, p) { return a + p.jProc; }, 0) / Math.max(1, people(S).length) / 20; r.pct += E.objective(S).pct / 20; r.weeks += (S.over ? S.over.week : S.week) / 20; }
    rows.push(r); return r; }
  var keep = tot('promise keeper', B.keeper), brk = tot('promise breaker', B.breaker);
  ok(brk.eff < keep.eff && brk.resign > keep.resign, 'the promise breaker ends with lower effort and more resignations than the keeper: ' + brk.eff.toFixed(3) + ' < ' + keep.eff.toFixed(3) + ', ' + brk.resign + ' > ' + keep.resign);
  var ca = tot('comfort rooms bought', B.comfortAll), cn = tot('no comfort rooms', B.comfortNone);
  ok(ca.comp < cn.comp && ca.tasks <= cn.tasks * 1.01, 'buying comfort brings fewer complaints but no more output: ' + ca.comp + ' < ' + cn.comp + ', ' + ca.tasks.toFixed(0) + ' <= ' + cn.tasks.toFixed(0));
  var ex = tot('explains bad news', B.withNews(B.explainer, 4)), ms = tot('message only', B.withNews(B.messenger, 4));
  ok(ms.resign > ex.resign, 'message only brings more resignations than explaining why: ' + ms.resign + ' > ' + ex.resign);
  var bb = tot('by the book', B.byBook), cc = tot('case by case, reasons given', B.caseByCase), cs = tot('case by case, no reasons', B.caseSilent);
  ok(Math.abs(bb.proc - cc.proc) < 3 && cs.proc < Math.min(bb.proc, cc.proc) - 3, 'by the book and case by case with reasons end with similar fair-rules trust; without reasons it is lower: ' + [bb.proc, cc.proc, cs.proc].map(function (v) { return v.toFixed(1); }).join(' / '));
  var no = tot('does nothing', B.nothing); ok(no.surv === 0, 'doing nothing goes under within the year on every seed: ' + (20 - no.surv) + ' of 20, average week ' + no.weeks.toFixed(0));
  var ho = tot('hands-on', B.handsOn), de = tot('delegating', B.delegating), base = { handsOn: .852, delegating: .89 };
  ok(ho.surv === 20 && de.surv === 20, 'both styles survive the year on every seed: hands-on ' + ho.surv + ', delegating ' + de.surv + ' of 20');
  ok(ho.pct >= base.handsOn - .005 && de.pct >= base.delegating - .005, 'neither ends below the v0.12 objective progress on the same seeds: hands-on ' + (ho.pct * 100).toFixed(1) + '% (v0.12 sensible 85.2%), delegating ' + (de.pct * 100).toFixed(1) + '% (v0.12 builder 89%)');
  console.log('| Bot | Survived | Avg end week | Resignations (20 games) | Effort at end | Tasks landed | Complaints | Fair-rules trust | Objective |'); console.log('|---|---|---|---|---|---|---|---|---|');
  rows.forEach(function (r) { console.log('| ' + [r.name, r.surv + ' of 20', r.weeks.toFixed(0), r.resign, r.eff.toFixed(3), r.tasks.toFixed(0), r.comp, r.proc.toFixed(1), (r.pct * 100).toFixed(1) + '%'].join(' | ') + ' |'); });
  console.log('bots ok');
})();

if (require.main === module) console.log('THEORY OK: ' + n + ' checks');
module.exports = { ok: ok, want: want, game: game, week: week, people: people, count: function () { return n; } };
