/* Action smoke test (v0.4): calls every player action once and checks nothing throws and the state stays sane. */
'use strict';
var D = require('../src/data.js'), E = require('../src/engine-core.js'); require('../src/engine-week.js'); require('../src/engine-hub.js'); require('../src/engine-insight.js'); require('../src/engine-more.js'); require('../src/engine-v5.js');
var assert = require('assert');
function week(S) { var w = S.week, g = 0; while (!S.over && S.week === w && g++ < 12) { var r = E.runDay(S); if (r.pending) E.respondEvent(S, r.pending, 'attend'); } }
function sane(S) {
  assert(isFinite(S.cash), 'cash'); for (var k in S.meters) assert(isFinite(S.meters[k]) && S.meters[k] >= 0 && S.meters[k] <= 100, 'meter ' + k + ' ' + S.meters[k]);
  E.people(S).forEach(function (p) { ['morale', 'stress', 'trustCeo', 'trustMgr', 'k', 'salary', 'glow'].forEach(function (f) { assert(isFinite(p[f]), p.name + ' ' + f + ' ' + p[f]); }); assert(S.pos[p.pos] && S.pos[p.pos].holder === p.id, 'seat ' + p.name); assert(Array.isArray(p.busy), 'busy ' + p.name); });
  E.unitOrder(S).forEach(function (d) { assert(isFinite(S.depts[d].align), 'align ' + d); assert(E.unit(S, d).en, 'unit name ' + d); });
  S.cal.forEach(function (b) { assert(E.describeBlock(S, b).label, 'label'); });
  JSON.parse(JSON.stringify(S));
}
function count(S, t, id) { return S.cal.filter(function (b) { return b && b.t === t && (!id || b.id === id); }).length; }
var S = E.newGame(42); sane(S);
var hs = S.people[S.pos.hs.holder], sc2 = S.people[S.pos.sc2.holder], c2 = S.people[S.pos.c2.holder], c3 = S.people[S.pos.c3.holder], hm = S.people[S.pos.hm.holder];

// 1. no interview, no hire
var ta0 = S.cands.filter(function (c) { return c.forPos === 'ta'; })[0];
var r = E.hire(S, ta0.id); assert(r.err && /Interview/.test(r.err), 'hire blocked before interview: ' + JSON.stringify(r));

// 2. availability: an interview cannot land on the candidate's busy slot; a staff block can, with a warning
var busyC = ta0.busy[0]; assert(E.canPlace(S, { t: 'interview', cid: ta0.id }, busyC).err, 'candidate busy slot refused');
E.clearWeek(S); assert(E.setBlock(S, busyC, { t: 'interview', cid: ta0.id }) === false, 'setBlock refuses candidate busy slot');
var busyP = hs.busy[0]; assert(E.canPlace(S, { t: 'one', pid: hs.id }, busyP).warn, 'staff busy slot warns');
var sm = E.slotMap(S, { t: 'one', pid: hs.id }); assert(sm[busyP] === 'busy', 'slot map marks busy');

// 3. calendar blocks of every kind
E.clearWeek(S);
[{ t: 'own', task: 'strategy' }, { t: 'train', skill: 'cfm' }, { t: 'walk', dept: 'delivery' }, { t: 'recog', pid: sc2.id }, { t: 'coach', pid: hs.id, skill: 'led' },
 { t: 'review', pid: c2.id }, { t: 'promo', pid: sc2.id }, { t: 'interview', cid: ta0.id }, { t: 'townhall' }, { t: 'learn', skill: 'coa', how: 'peer' }, { t: 'learn', skill: 'tal', how: 'online' },
 { t: 'pay', pid: c3.id, grant: true }, { t: 'pay', pid: c2.id, grant: false }, { t: 'mediate', pid: c2.id, pid2: c3.id }, { t: 'union' }, { t: 'embed', skill: 'coa' }].forEach(function (b) { assert(E.addBlock(S, b) >= 0, 'add ' + b.t); });
assert(E.setBlock(S, busyP, null) !== undefined);
// book a 1:1 exactly on the busy slot: they move their work
var prev = S.cal[E.headOf(S, busyP)]; E.setBlock(S, busyP, null); assert(E.setBlock(S, busyP, { t: 'one', pid: hs.id }), 'book into busy slot'); if (prev) assert(E.addBlock(S, prev) >= 0, 're-add ' + prev.t);
var cash0 = S.cash, m0 = c2.morale;
week(S); sane(S);
assert(hs.wk && S.feed.some(function (f) { return /moved their own work/.test(f.x); }), 'clash logged');
assert(S.feed.some(function (f) { return /outside the review period/.test(f.x); }), 'review outside the period is awkward');
assert(S.practices.tal.paid.online, 'online course paid'); assert(S.feed.some(function (f) { return /Online course booked/.test(f.x); }), 'course fee logged');
assert(sc2.promoReview === 1 && sc2.promoHope === 1 && sc2.promoOut === true, 'promo review recorded with hope');
assert(ta0.interviewed, 'interviewed');
console.log('week 1 feed:\n  ' + S.feed.map(function (f) { return f.x; }).join('\n  '));

// 4. learn from a peer fully, then embed; learn by course fully = Trained at half strength without a holder
/* v0.5.1: from our own people takes 8 blocks: 1 in week 1, then 2 + 2 + 1 + 1 + 1 */
for (var i = 0; i < 5; i++) { E.clearWeek(S); E.addBlock(S, { t: 'learn', skill: 'coa', how: 'peer' }); if (i < 2) E.addBlock(S, { t: 'learn', skill: 'coa', how: 'peer' }); E.addBlock(S, { t: 'learn', skill: 'tal', how: 'online' }); week(S); if (i === 3) assert.strictEqual(E.tierOf(S, 'coa'), 1, 'seven blocks are not enough'); }
assert.strictEqual(E.tierOf(S, 'coa'), 2, 'coaching trained: ' + JSON.stringify(S.practices.coa));
assert.strictEqual(S.practices.tal.tier, 2, 'tal trained by course: ' + JSON.stringify(S.practices.tal));
assert(!E.enablerFor(S, 'tal') && E.tierOf(S, 'tal') === 1 && E.tierBonus(S, 'tal', .1, .2) === .05, 'course-only practice runs at half strength');
for (i = 0; i < 3; i++) { E.clearWeek(S); E.addBlock(S, { t: 'embed', skill: 'coa' }); week(S); }
assert.strictEqual(E.tierOf(S, 'coa'), 3, 'coaching embedded');
assert(E.courseCost(S, 'onsite') === 120000 && E.courseCost(S, 'online') === 35000, 'course prices');

// 5. policies: fixed blocks on the calendar, dials, bureaucracy count
E.togglePolicy(S, 'comms'); assert(E.pol(S, 'hq', 'comms') === 1); assert(count(S, 'mand', 'comms') === 1, 'weekly update is on the calendar');
var mi = S.cal.findIndex(function (b) { return b && b.t === 'mand'; });
assert(E.setBlock(S, mi, null) === false && S.cal[mi].t === 'mand', 'a fixed block cannot be cancelled');
E.clearWeek(S); assert(count(S, 'mand', 'comms') === 1, 'clear week keeps fixed blocks');
var free = E.nextFree(S, 0); r = E.moveBlock(S, mi, free === mi ? free + 1 : free); assert(r.ok && count(S, 'mand', 'comms') === 1, 'a fixed block can be moved');
E.togglePolicy(S, 'opendoor'); assert(count(S, 'mand', 'opendoor') === 1);
E.togglePolicy(S, 'hybrid'); assert(E.pol(S, 'hq', 'hybrid') === 2, 'hybrid default 2 days'); E.setPolicy(S, 'hybrid', 4); assert(E.pol(S, 'hq', 'hybrid') === 4);
E.togglePolicy(S, 'overtime'); E.setPolicy(S, 'overtime', 2); E.togglePolicy(S, 'approvals'); E.setPolicy(S, 'approvals', 2); E.togglePolicy(S, 'flex'); E.togglePolicy(S, 'checkins'); E.setPolicy(S, 'checkins', 4);
assert(E.windows(S, 'hq').length === 4, 'quarterly review windows'); assert(E.policyCount(S, 'hq') === 7);
week(S); sane(S);
assert(S.feed.every(function (f) { return !/weekly update did not happen/.test(f.x); }), 'weekly update held');
E.togglePolicy(S, 'opendoor'); assert(count(S, 'mand', 'opendoor') === 0, 'switching a policy off removes its block');

// 6. benefits
var b0 = E.benefitCost(S); assert(b0 > 40000 && b0 < 90000, 'starting benefits cost ' + b0);
var mBefore = c3.morale; r = E.setBenefit(S, 'meal', 2); assert(r.ok && c3.morale > mBefore && E.benefitCost(S) > b0);
mBefore = c3.morale; r = E.setBenefit(S, 'health', 0); assert(r.ok && c3.morale < mBefore - 2, 'a cut hurts'); E.setBenefit(S, 'health', 2); E.setBenefit(S, 'bonus', 1); E.setBenefit(S, 'wellness', 1); E.setBenefit(S, 'training', 2); E.setBenefit(S, 'leave', 1);
assert(E.courseCost(S, 'onsite') === 84000, 'training budget cuts course cost: ' + E.courseCost(S, 'onsite'));
assert(Math.abs(E.payGap(S, c3)) < .5);

// 7. office size gates amenities and headcount
S.cash += 6e6;
assert(E.canBuy(S, 'pantry').err && /medium office/.test(E.canBuy(S, 'pantry').err), 'pantry needs a medium office: ' + JSON.stringify(E.canBuy(S, 'pantry')));
r = E.buyUpgrade(S, 'rooms'); assert(r.ok && E.up(S, 'rooms', 'hq'));
assert(E.officeCap(S, 'hq') === 24 && E.headAt(S, 'hq') === E.locPeople(S, 'hq').length + 1, 'hq ' + E.headAt(S, 'hq'));
r = E.upgradeOffice(S, 'hq'); assert(r.ok && E.officeCap(S, 'hq') === 38 && E.rent(S) === 70000);
r = E.buyUpgrade(S, 'pantry'); assert(r.ok); r = E.buyUpgrade(S, 'quiet'); assert(r.ok); assert(E.canBuy(S, 'canteen').err, 'canteen needs large');
assert(E.canBuy(S, 'it2').err); r = E.buyUpgrade(S, 'it1'); assert(r.ok);

// 8. org actions with mood
r = E.addPosition(S, 'team_lead_delivery', 'hd'); assert(r.ok, 'add position'); var tl = r.id;
assert(S.cands.some(function (c) { return c.forPos === tl; }), 'candidates for new seat'); assert(S.pos[tl].tasks.length === 4, 'tasks generated');
var blocked = E.assign(S, c3.id, tl); assert(blocked.err, 'promotion blocked without review: ' + JSON.stringify(blocked));
E.clearWeek(S); E.addBlock(S, { t: 'promo', pid: sc2.id }); week(S);
var inW = E.inWindow(S, 'hq'); console.log('promotion in week', S.week, inW ? '(inside the review period)' : '(outside the review period)');
r = E.assign(S, sc2.id, tl); assert(r.ok, 'promote ' + JSON.stringify(r)); assert(S.pos.sc2.holder === null && S.pos[tl].holder === sc2.id); assert(!sc2.promoHope, 'hope answered');
assert(S.feed.some(function (f) { return /falls outside the review period/.test(f.x); }) === !inW, 'out-of-cycle promotion noted only outside the period');
r = E.setManager(S, 'c1', tl); assert(r.ok && Array.isArray(r.notes)); r = E.setManager(S, 'hd', tl); assert(r.err, 'loop refused');
var c1p = S.people[S.pos.c1.holder], md = E.moveMood(S, c1p, { oldMgr: sc2, newMgr: hs, oldDept: 'delivery', newDept: 'sales', reloc: false }); assert(md && isFinite(md.d), 'move mood');
r = E.setCover(S, S.pos.sc2.tasks[0].id, c3.id); assert(r.ok); assert(E.loadOf(S, c3) > 1.2, 'cover adds load ' + E.loadOf(S, c3));
if (S.pos.c2.holder) { r = E.fire(S, S.pos.c2.holder); assert(r.ok, 'release whoever holds c2: ' + JSON.stringify(r)); } assert(!S.pos.c2.holder); /* the first holder may have left on their own by now */
r = E.closePosition(S, 'c2'); assert(r.ok); assert(!S.pos.c2);
var taC = S.cands.filter(function (c) { return c.forPos === 'ta'; }); assert(taC.length >= 3, 'candidate pool'); assert(taC.some(function (c) { return c.id === ta0.id; }), 'an interviewed candidate waits for you (week ' + S.week + ')');
r = E.hire(S, ta0.id); assert(r.ok, 'hire after interview ' + JSON.stringify(r));
r = E.raise(S, c3.id, .1); assert(r.ok);
week(S); sane(S);

// 9. branch: own org, own policies, own office, practices rolled out
assert(E.objective(S) === null); E.setObjective(S, 'branch'); assert(E.objective(S).pct === 0 || E.objective(S).pct > 0);
r = E.openBranch(S, 0); assert(r.ok && S.branch && S.depts.br1 && S.locs.br1, 'branch opened'); assert(E.openBranch(S, 1).err);
assert(E.unitOrder(S).length === 5 && E.unit(S, 'br1').en === 'Chiang Mai branch');
var bpos = S.order.filter(function (id) { return S.pos[id].dept === 'br1'; }); assert(bpos.length === 6, 'six branch seats');
assert(bpos.every(function (id) { return S.cands.some(function (c) { return c.forPos === id; }); }), 'candidates for every branch seat');
var guard = 0;
while (bpos.some(function (id) { return !S.pos[id].holder; }) && guard++ < 12) {
  E.clearWeek(S);
  bpos.forEach(function (id) { if (S.pos[id].holder) return; var cs = S.cands.filter(function (c) { return c.forPos === id; }); var d = cs.filter(function (c) { return c.interviewed; })[0]; if (d) { var hr = E.hire(S, d.id); assert(hr.ok, JSON.stringify(hr)); } else if (cs[0]) E.addBlock(S, { t: 'interview', cid: cs[0].id }); });
  week(S);
}
assert(E.locPeople(S, 'br1').length === 6, 'branch staffed: ' + E.locPeople(S, 'br1').length);
var bm = S.people[S.pos[bpos[0]].holder], bae = S.people[S.pos[bpos[1]].holder], bco = S.people[S.pos[bpos[3]].holder];
assert(E.locOf(S, bm) === 'br1' && E.mgrOf(S, bae).id === bm.id && E.headPos(S, 'br1').id === bpos[0]);
var ct = E.contactOf(S, S.pos[bpos[1]], S.pos[bpos[1]].tasks.filter(function (t) { return t.with === 'delivery'; })[0] || { with: 'delivery' });
assert(ct && E.locOf(S, ct) === 'br1', 'branch seller works with branch delivery: ' + (ct && ct.name));
// v0.5: the branch follows head office; what it sets differently is an exception
assert(E.pol(S, 'br1', 'comms') === 1 && E.pol(S, 'hq', 'comms') === 1 && !E.isException(S, 'br1', 'comms'), 'the branch follows head office');
E.placeMand(S); assert(S.cal.filter(function (b) { return b && b.t === 'mand' && b.id === 'comms'; }).length === 1, 'one weekly update for both, not two');
E.togglePolicy(S, 'comms', 'br1'); assert(E.pol(S, 'br1', 'comms') === 0 && E.isException(S, 'br1', 'comms') && E.pol(S, 'hq', 'comms') === 1, 'an exception at the branch');
E.togglePolicy(S, 'comms', 'br1'); assert(E.pol(S, 'br1', 'comms') === 1 && !E.isException(S, 'br1', 'comms'), 'setting it the same as head office clears the exception');
var hqOt = E.pol(S, 'hq', 'overtime'), wantOt = hqOt === 2 ? 1 : 2; E.policyLevel(S, 'overtime', wantOt, 'br1'); assert(E.pol(S, 'br1', 'overtime') === wantOt && E.isException(S, 'br1', 'overtime') && E.pol(S, 'hq', 'overtime') === hqOt, 'a different overtime limit at the branch only: ' + [hqOt, wantOt, E.pol(S, 'br1', 'overtime')]);
E.policyLevel(S, 'overtime', 0, 'br1'); E.followHq(S, 'br1', 'overtime'); assert(!E.isException(S, 'br1', 'overtime'), 'follow head office on one policy');
E.policyLevel(S, 'approvals', 1, 'br1');
E.copyPolicies(S, 'hq', 'br1'); assert(E.pol(S, 'br1', 'hybrid') === 4 && !E.isException(S, 'br1', 'approvals') && E.policyCount(S, 'br1') === E.policyCount(S, 'hq'), 'the branch follows head office again');
assert(E.tierOf(S, 'coa', 'br1') === 3, 'embedded practice applies at the branch'); assert(E.tierBonus(S, 'tal', .1, .2, 'br1') === 0, 'trained practice not rolled out yet');
E.clearWeek(S); assert(E.addBlock(S, { t: 'rollout', skill: 'tal', loc: 'br1' }) >= 0);
assert(E.addBlock(S, { t: 'visit' }) >= 0); assert(S.cal.filter(function (b) { return b && b.t === 'cont'; }).length >= 2, 'visit and roll-out are double blocks'); assert(E.addBlock(S, { t: 'one', pid: bm.id }) >= 0);
week(S); sane(S);
assert(E.rolled(S, 'tal', 'br1') && E.tierBonus(S, 'tal', .1, .2, 'br1') === .05, 'rolled out'); assert(S.branch.lastVisit === S.week - 1, 'visit recorded');
assert(E.canBuy(S, 'pantry', 'br1').err, 'branch office too small for a pantry'); r = E.buyUpgrade(S, 'rooms', 'br1'); assert(r.ok && E.up(S, 'rooms', 'br1'));
assert(E.officeCap(S, 'br1') === 12 && E.rentOf(S, 'br1') === S.branch.rent && S.branch.rent === D.BRANCH.cities.filter(function (x) { return x.en === S.branch.city; })[0].rent);
r = E.setManager(S, 'c3', bpos[0]); assert(r.ok && c3.dept === 'br1', 'relocation'); console.log('relocation:', r.notes.join(' ') || '(no strong reaction)');
var ob = E.objective(S); assert(ob.lines.length === 3 && ob.lines[0][2] && ob.lines[1][2], 'branch objective tracked: ' + JSON.stringify(ob));

// 10. event handling: delegate and skip and prep
guard = 0; while (!S.inbox.length && guard++ < 30) week(S);
if (S.inbox.length) {
  var it = S.inbox[0], o = E.eventOdds(S, it); console.log('event', (it.def || D.EVENT[it.ev]).title, 'odds', o.odds.toFixed(2), 'range', o.lo.toFixed(2), o.hi.toFixed(2), o.parts.map(function (p) { return p.name + ' ' + (p.delta * 100).toFixed(0) + '%'; }).join(', '));
  var nm = count(S, 'mand');
  var del = E.delegates(S, it); assert(del.length, 'delegates'); E.respondEvent(S, it.id, 'delegate', del[0].id);
  assert(!S.cal.some(function (b) { return b && b.t === 'event'; }), 'blocks freed on delegate');
  E.respondEvent(S, it.id, 'attend'); assert(S.cal.some(function (b) { return b && b.t === 'event'; }), 'blocks placed'); assert(count(S, 'mand') === nm, 'an event moves fixed blocks, it does not delete them');
  E.addBlock(S, { t: 'prep', item: it.id });
  week(S); assert(it.done, 'event resolved'); console.log('  result', S.lastResults.map(function (x) { return x.title + ': ' + x.word; }).join('; '));
}
// 11. automation removes the dice from automatable routine tasks
S.cash += 5e6; S.practices.dig.tier = 3; E.buyUpgrade(S, 'it2'); r = E.buyUpgrade(S, 'it3'); assert(r.ok, JSON.stringify(r));
var q = S.pos.sc, t = q.tasks[1]; assert(t.auto); var od = E.taskOdds(S, q, t, E.doerOf(S, q, t)); assert(od.auto && od.p === 1, 'automation');
// 11b. v0.3 rules on a fresh company
var T = E.newGame(7);
var hs2 = T.people[T.pos.hs.holder], ae = T.people[T.pos.ae1.holder], ae2 = T.people[T.pos.ae2.holder], hd2 = T.people[T.pos.hd.holder];
E.clearWeek(T);
assert(E.spanOf({ t: 'townhall' }) === 2 && E.spanOf({ t: 'one' }) === 1);
assert(E.setBlock(T, 1, { t: 'townhall' })); assert(T.cal[0].t === 'townhall' && T.cal[1].t === 'cont', 'a double block sits in one half of the day');
assert(E.moveBlock(T, 1, 3).ok && T.cal[2].t === 'townhall' && T.cal[3].t === 'cont' && !T.cal[0] && !T.cal[1], 'a double moves as one');
E.setBlock(T, 5, { t: 'own', task: 'bank' }); assert(E.moveBlock(T, 2, 4).err, 'a double needs a free pair'); assert(E.moveBlock(T, 5, 3).err, 'a single cannot land on a double');
assert(E.slotMap(T, { t: 'visit' })[4] === 'taken' && E.slotMap(T, { t: 'townhall' }, 2)[2] === 'free');
assert(E.setBlock(T, 3, null) && !T.cal[2] && !T.cal[3], 'clearing one half clears both');
E.clearWeek(T); hs2.traits = ['ego']; hs2.seen = []; var t0 = hs2.trustCeo, pids = [ae.id, ae2.id];
assert(E.skipRisk(T, ae).id === hs2.id && !E.skipRisk(T, hs2));
assert(E.addBlock(T, { t: 'coffee', pids: pids }) >= 0); assert(E.blockPeople(T, { t: 'coffee', pids: pids }).length === 2);
assert(E.extras(T, ae).some(function (x) { return /Coffee chat/.test(x.name); }), 'a coffee chat adds work for the people in it');
var l0 = E.loadOf(T, hs2); E.addBlock(T, { t: 'townhall' }); assert(E.loadOf(T, hs2) > l0 && E.extras(T, hs2).some(function (x) { return /town hall/.test(x.name); }), 'a town hall adds preparation work');
E.setBlock(T, T.cal.findIndex(function (b) { return b && b.t === 'townhall'; }), null); assert(E.loadOf(T, hs2) === l0, 'removing the block removes the work');
E.toggleFocus(T, 'productivity'); E.toggleFocus(T, 'vacancies'); E.toggleFocus(T, 'morale'); assert(T.focus.length === 2 && T.focus.indexOf('productivity') < 0, 'two focus points at most');
assert(!E.loadKnown(T, ae) && E.loadKnown(T, hs2), 'workload is known only for people you deal with');
week(T);
assert(T.feed.some(function (f) { return /Coffee chat with/.test(f.x); }), 'coffee chat ran');
assert(hs2.trustCeo < t0 && T.feed.some(function (f) { return /went over their head/.test(f.x); }), 'a skip-level chat upsets a Big Ego manager');
assert(T.insights.length >= 1 && T.feed.some(function (f) { return f.t === 'insight'; }), 'focus brings back insights: ' + JSON.stringify(T.insights));
assert(E.loadKnown(T, ae), 'the chat showed you their workload'); assert(Object.keys(T.ownFx).length === 4, 'own work sets next week odds');
var od2 = E.taskOdds(T, T.pos.ae1, T.pos.ae1.tasks[0], ae); assert(od2.parts.some(function (x) { return /last week/.test(x[0]); }), 'own work shows in task odds');
assert(E.blurb(T, ae).text && E.blurb(T, hs2).tone, 'notes on people');
var itx = { id: 'eX', ev: 'big_deal', day: 2, slot: 2, mode: 'attend', delegate: null, prep: 0, noise: .5, done: false }; T.inbox.push(itx);
E.respondEvent(T, 'eX', 'bundle', ae.id); assert(itx.mode === 'attend' && itx.extra[0] === ae.id && T.cal.some(function (b) { return b && b.t === 'event'; }), 'tag along: you go and bring someone');
assert(E.eventCast(T, itx).some(function (c) { return c.p && c.p.id === ae.id; }), 'the tag-along counts in the odds'); assert(E.extras(T, ae).some(function (x) { return /Join you/.test(x.name); }));
week(T); assert(itx.done, 'event resolved with a tag-along');
T.history.slice(-3).forEach(function (h) { h.op = -1; }); while (T.history.length < 4) T.history.unshift(T.history[0]);
E.diagWeek(T); var dg = T.diag.filter(function (d) { return d.kind === 'revenue' && !d.done; })[0]; assert(dg, 'losing money three weeks running opens a problem');
E.clearWeek(T); E.addBlock(T, { t: 'diag', id: dg.id }); E.addBlock(T, { t: 'diag', id: dg.id }); week(T);
assert(dg.clues.length >= 1 && dg.belief && dg.acc > 0, 'digging in produces clues: ' + JSON.stringify(dg));
if (!dg.done) { assert(E.assignDiag(T, dg.id, hd2.id).ok); assert(E.extras(T, hd2).some(function (x) { return /Find out/.test(x.name); }), 'an assigned problem is extra work'); var g2 = 0; while (!dg.done && g2++ < 8) week(T); }
assert(dg.done && dg.clues.length === 3, 'diagnosis completes with three clues'); console.log('diagnosis:', dg.clues.join(' | '), '| believed', dg.belief, 'truth', dg.truth);
var g3 = 0; while (!T.backlog.some(function (x) { return x.kind === 'support'; }) && g3++ < 40 && !T.over) week(T);
var sp = T.backlog.filter(function (x) { return x.kind === 'support'; })[0]; assert(sp, 'a manager asks for backing');
assert(/asks you to back/.test(E.backlogTitle(T, sp)) && E.backlogBlock(T, sp) === null && E.backlogPlanned(T, sp) === 0);
var r5 = E.decide(T, sp.id, true); assert(r5.ok && !T.backlog.some(function (x) { return x.id === sp.id; }), 'decided');
assert(T.feed.some(function (f) { return f.t === 'team'; }), 'managers act on their own teams'); sane(T);
console.log('v0.3 feed sample:\n  ' + T.feed.filter(function (f) { return f.t === 'insight' || f.t === 'team'; }).slice(0, 8).map(function (f) { return f.x; }).join('\n  '));

// 11c. v0.4 rules
var U = E.newGame(4242); U.objective = 'revenue'; var uc = U.people.ceo, d1 = E.directReports(U)[0], d1q = E.posOf(U, d1), team1 = E.reportsOf(U, d1q.id).map(function (id) { return E.holder(U, id); }).filter(Boolean);
assert(U.v === 5 && U.fixes && U.series, 'v0.5 state');
uc.stress = 70; E.clearWeek(U); assert(E.addBlock(U, { t: 'relax' }) >= 0 && E.describeBlock(U, { t: 'relax' }).label === 'Relax');
var sr = E.addSeries(U, d1.id, 1, 4, { k: 'dash', v: 'workload', label: 'Workload' }); E.planMore(U);
var oneAt = U.cal.findIndex(function (b) { return b && b.t === 'one' && b.pid === d1.id && b.series === sr.id; }); assert(oneAt >= 0 && U.cal[oneAt].topic.v === 'workload', 'a series books itself with its topic');
assert(E.describeBlock(U, U.cal[oneAt]).sub === 'Workload' && E.describeBlock(U, U.cal[oneAt]).rep, 'the block shows its topic');
var tp = E.topicsFor(U, d1); assert(tp.dash.some(function (x) { return x.v === 'cash'; }) && tp.dash.some(function (x) { return x.v === 'objective'; }), 'cash and objective can be a topic');
E.toggleFocus(U, 'cash'); E.toggleFocus(U, 'objective'); assert(U.focus.join() === 'cash,objective', 'cash and objective can be a focus');
week(U);
assert(U.feed.some(function (f) { return /You take a break/.test(f.x) && f.ic === 'smile'; }), 'relax ran and carries its icon');
assert(U.feed.some(function (f) { return /^Workload, from /.test(f.x) && f.ic === 'one' && f.pid === d1.id; }) || d1.traits.indexOf('krengjai') >= 0, 'the 1:1 talked about its topic');
assert(U.feed.every(function (f) { return f.n > 0; }) && U.feed.some(function (f) { return f.ic === 'one'; }), 'log lines carry an id and the icon of their action');
assert(typeof E.insightOn(U, 'cash', { all: true }) === 'string' && /Objective \d+% of the way/.test(E.insightOn(U, 'objective', { all: true })), 'cash and objective bring back facts');
assert(U.cal.some(function (b) { return b && b.t === 'one' && b.pid === d1.id && b.series === sr.id; }), 'next week the series is on the calendar again');
E.stopSeries(U, sr.id); assert(!E.seriesFor(U, d1.id) && !U.cal.some(function (b) { return b && b.series; }), 'a series can be stopped');
var s2 = E.addSeries(U, d1.id, 2, 0, null); E.planWeek(U); assert(U.cal.some(function (b) { return b && b.series === s2.id; }), 'every two weeks: on in the first week');
E.clearWeek(U); week(U); assert(!U.cal.some(function (b) { return b && b.series === s2.id; }), 'every two weeks: off in the second'); E.stopSeries(U, s2.id);
if (E.working(d1)) { var s3 = E.addSeries(U, d1.id, 1, 6, null); E.clearWeek(U); U.cal[6] = { t: 'event', item: 'zz' }; E.planMore(U); var at3 = U.cal.findIndex(function (b) { return b && b.series === s3.id; }); assert(at3 >= 0 && at3 !== 6, 'a repeating 1:1 books itself around an event: ' + at3); U.cal[6] = null; U.cal[at3] = null; E.stopSeries(U, s3.id); }
// something in their team
assert(team1.length >= 2, 'a head has a team');
E.log(U, 'bad', 'Word reaches you: ' + team1[0].name + ' has been talking ' + team1[1].name + ' down.');
var te = U.feed[U.feed.length - 1]; assert(te.pid && te.pid2 && E.fixable(U, te), 'a line knows who it is about, and a problem can be put right');
var tt = E.topicsFor(U, d1).team.filter(function (x) { return x.v === te.n; })[0]; assert(tt && tt.team, 'a 1:1 can be about something in their team');
E.clearWeek(U); E.addBlock(U, { t: 'one', pid: d1.id, topic: tt }); week(U);
assert(te.talked && U.feed.some(function (f) { return /takes it up in the team|hears you out on/.test(f.x); }), 'the team topic was raised');
// putting problems right
E.log(U, 'bad', 'Finance: 3 of 9 tasks failed, ' + E.money(24000) + ' leaked.', { dept: 'fin', kind: 'tasks', amt: 24000 }); var fe = U.feed[U.feed.length - 1];
E.log(U, 'bad', d1.name + ' has resigned. You have two weeks for a retention talk.'); assert(!E.fixable(U, U.feed[U.feed.length - 1]), 'problems with their own route cannot be quick-fixed');
var solver = E.holder(U, E.headPos(U, 'fin').id);
assert(E.fixKind(fe) === 'money' && E.fixOdds(U, solver, fe) > E.fixOdds(U, team1[0], fe) && E.fixAssign(U, fe.n, solver.id).ok && E.fixAssign(U, fe.n, solver.id).err, 'assign once');
assert(E.extras(U, solver).some(function (x) { return /^Put right/.test(x.name) && x.hrs === 4 && x.src; }) && E.fixPending(U, fe.n).owner === solver.id, 'fixing is extra work for them');
var cash0 = U.cash; E.clearWeek(U); week(U);
assert(fe.fixed || fe.tried === 1, 'the fix was tried'); if (fe.fixed) assert(U.feed.some(function (f) { return /put it right/.test(f.x) && /recovered/.test(f.x); }) && U.depts.fin.boost >= U.week - 1, 'a fix wins something back');
E.log(U, 'bad', 'Delivery: 2 of 8 tasks failed.', { dept: 'delivery', kind: 'tasks' }); var fe2 = U.feed[U.feed.length - 1];
E.clearWeek(U); assert(E.addBlock(U, { t: 'fix', n: fe2.n }) >= 0 && /^Put right: Delivery/.test(E.describeBlock(U, { t: 'fix', n: fe2.n }).label) && !E.fixable(U, fe2) && E.fixable(U, fe2, true)); week(U);
assert(fe2.fixed || fe2.tried === 1, 'you can fix it yourself with one block');
// extra-work report
E.clearWeek(U); E.addBlock(U, { t: 'townhall' }); week(U);
assert(U.report.workIn.some(function (x) { return /town hall/.test(x.name) && x.src === 'Town hall on your calendar' && x.who.length >= 1; }), 'the week reports work that started, and why: ' + JSON.stringify(U.report.workIn));
E.clearWeek(U); week(U); assert(U.report.workOut.some(function (x) { return /town hall/.test(x.name); }) && !U.report.workIn.some(function (x) { return /town hall/.test(x.name); }), 'and work that ended');
// payroll: found by you, missed, and not approved
function toPayroll() { var g = 0; while (!U.payrun && g++ < 6 && !U.over) { E.clearWeek(U); week(U); } assert(U.payrun && U.backlog.some(function (x) { return x.kind === 'payroll'; }) && U.week % 4 === 0, 'payroll arrives every four weeks: week ' + U.week); }
toPayroll(); var fh = E.holder(U, E.headPos(U, 'fin').id), someone = team1[1];
assert(/Payroll for month/.test(E.backlogTitle(U, U.backlog.filter(function (x) { return x.kind === 'payroll'; })[0])) && E.payCatch(U) > 0 && E.payCatch(U) < 1);
U.payrun.issues = [{ k: 'bank', pid: someone.id, who: someone.name, text: 'Bank details missing for ' + someone.name, amt: 0, flagged: false }, { k: 'dup', pid: someone.id, who: someone.name, text: 'Allowance entered twice', amt: 5000, flagged: true }];
E.clearWeek(U); var pc = E.addBlock(U, { t: 'paycheck' }); assert(pc >= 0 && E.fixedAt(U, pc), 'the check block stays once booked'); assert(E.payCheck(U) === 1 && U.payrun.issues.every(function (i) { return i.flagged; }), 'checking line by line finds what Finance missed');
assert(E.payApprove(U).ok && !U.backlog.some(function (x) { return x.kind === 'payroll'; }) && E.extras(U, fh).some(function (x) { return x.name === 'Fix 2 payroll gaps' && x.hrs === 4; }), 'approved: Finance fixes the gaps');
var wkp = U.week; week(U); assert(!U.payrun, 'run closed'); assert(!U.feed.some(function (f) { return f.w === wkp && /paid late|paid twice/.test(f.x); }), 'a checked run goes out clean');
toPayroll(); U.payrun.issues = [{ k: 'bank', pid: someone.id, who: someone.name, text: 'x', amt: 0, flagged: false }]; var m0 = someone.morale; E.payApprove(U); E.clearWeek(U); week(U);
assert(U.feed.some(function (f) { return f.t === 'bad' && /was paid late: bank details/.test(f.x) && f.pid === someone.id; }), 'a gap nobody caught goes out wrong');
toPayroll(); E.clearWeek(U); week(U); assert(U.feed.some(function (f) { return /Payroll was not approved in time/.test(f.x) && f.nofix; }) && !U.backlog.some(function (x) { return x.kind === 'payroll'; }), 'not approving pays everyone late');
// recruitment by opening
var tplA = U.pos.ae1.tpl, n0 = E.openings(U).length, pa = E.addPosition(U, tplA, 'hs').id, pb = E.addPosition(U, tplA, 'hs').id;
var og = E.openings(U).filter(function (g) { return g.seats.indexOf(pa) >= 0; })[0]; assert(og && og.seats.indexOf(pb) >= 0 && og.cands.length >= 4, 'two seats of the same kind in the same place are one opening');
assert(U.feed.some(function (f) { return /is open: /.test(f.x) && f.ic === 'swap'; }), 'a new seat: the team picks up some, all or none of its work');
var nc = og.cands.length; assert(E.rejectCand(U, og.cands[0].id).ok && E.openings(U).filter(function (g) { return g.key === og.key; })[0].cands.length === nc - 1, 'reject');
assert(E.requestMore(U, og.key).ok && E.requestMore(U, og.key).err && E.openings(U).filter(function (g) { return g.key === og.key; })[0].more, 'request more, once'); E.clearWeek(U); week(U);
og = E.openings(U).filter(function (g) { return g.key === og.key; })[0]; assert(og.cands.length > nc - 1 && !og.more, 'they arrive the week after: ' + og.cands.length);
var hc = og.cands[0]; hc.interviewed = true; U.cash += 2000000; var hr5 = E.hire(U, hc.id, pb); assert(hr5.ok && U.pos[pb].holder === hr5.pid && !U.pos[pa].holder, 'hire into the seat you choose');
og = E.openings(U).filter(function (g) { return g.key === og.key; })[0]; assert(og && og.seats.length === 1 && og.cands.length >= 1 && og.cands.every(function (c) { return c.forPos === pa; }), 'the rest of the pool stays for the twin seat');
// handing tasks out, and the takeover when someone goes
var qh = U.pos.ae1, tk = qh.tasks.slice(0, 2).map(function (t) { return t.id; }), fit5 = E.people(U).filter(function (p) { return E.working(p) && p.status === 'active' && p.pos !== 'ae1'; }), pa1 = fit5[0], pa2 = fit5[1];
var ra = E.assignTasks(U, tk, [pa1.id, pa2.id]); assert(ra.ok && E.sharers(U, qh, qh.tasks[0]).length === 2 && E.sharers(U, qh, qh.tasks[1]).length === 2, 'several tasks to several people: ' + JSON.stringify(qh.tasks[0]));
var lead = E.doerOf(U, qh, qh.tasks[0]), od5 = E.taskOdds(U, qh, qh.tasks[0], lead), tie5 = E.tie(U, pa1.id, pa2.id);
assert(od5.parts.some(function (x) { return /^Shared with/.test(x[0]); }), 'sharing shows in the odds: ' + JSON.stringify(od5.parts));
/* how they get on is listed when it moves the odds by a visible amount; a near-neutral pair has no line */
assert(od5.parts.some(function (x) { return /get on/.test(x[0]); }) || Math.abs(tie5) < 8, 'a real tie shows in the odds: ' + tie5 + ' ' + JSON.stringify(od5.parts));
assert(E.fitFor(U, tk[0], pa1).req >= 1 && E.unassignTask(U, tk[0]).ok && !qh.tasks[0].cover && !qh.tasks[0].also.length);
var vict = E.holder(U, 'ae2') || fit5[2], vq = E.posOf(U, vict).id; E.fire(U, vict.id);
assert(U.feed.some(function (f) { return f.x.indexOf('After ' + vict.name + ' left: ') === 0; }), 'after someone leaves, the takeover is reported');
assert(U.pos[vq].tasks.every(function (t) { return !t.cover || E.working(U.people[t.cover]); }) && !U.order.some(function (id) { return U.pos[id].tasks.some(function (t) { return t.cover === vict.id || (t.also || []).indexOf(vict.id) >= 0; }); }), 'nobody who left still holds a task');
// what you saw of workload stays, and ages
var hp5 = E.people(U).filter(function (p) { return E.working(p) && p.status === 'active' && E.mgrOf(U, p).id !== 'ceo'; })[0]; E.sawLoad(U, hp5); assert(E.loadView(U, hp5).age === 0); var wk5 = U.week; E.clearWeek(U); week(U); E.clearWeek(U); week(U);
assert(E.loadKnown(U, hp5) && E.loadView(U, hp5).age === U.week - wk5 && isFinite(E.loadView(U, hp5).L), 'the heat map keeps what you saw and says how old it is');
// feelings can be one-sided
var ps5 = E.people(U), oneSided = false; for (i = 0; i < ps5.length && !oneSided; i++) for (var j5 = 0; j5 < ps5.length; j5++) if (i !== j5) { var f1 = E.feel(U, ps5[i], ps5[j5]), f2 = E.feel(U, ps5[j5], ps5[i]); assert(isFinite(f1)); if (Math.abs(f1 - f2) > 4) { oneSided = true; break; } }
assert(oneSided, 'liking can be one-sided');
assert(uc.stress >= 0 && U.evlog, 'stress and event record'); sane(U);
var noIcon = U.feed.concat(S.feed, T.feed).filter(function (f) { return !f.ic || !f.n; }); assert(U.feed.length > 100 && !noIcon.length, 'every activity log line has an icon: ' + JSON.stringify(noIcon.slice(0, 3)));
console.log('v0.4 feed sample:\n  ' + U.feed.filter(function (f) { return /After |is open: |put it right|tried and could not|takes it up|hears you out|paid late|Payroll|candidate|You hand/.test(f.x); }).slice(0, 14).map(function (f) { return '[' + (f.ic || f.t) + '] ' + f.x; }).join('\n  '));

// 11d. v0.5 rules
var V = E.newGame(7), vc = V.people.ceo; sane(V);
assert(V.v === 5 && V.usable === 20, 'v0.5 state');
assert(D.LEARN.peer.blocks === 8 && D.LEARN.online.blocks === 5 && D.LEARN.onsite.blocks === 2 && !/Slowest/.test(D.LEARN.online.note), 'v0.5.1: learning from our own people takes 8 blocks, courses unchanged');
['conduct', 'handover', 'overtime', 'approvals'].forEach(function (id) { var P = D.POLICY[id]; assert(P.set && P.set.opts.map(function (o) { return o.en; }).join() === 'Loose,Tight', 'N7: ' + id + ' has Loose and Tight'); });
if (E.pol(V, 'hq', 'conduct')) E.togglePolicy(V, 'conduct'); assert(E.pol(V, 'hq', 'conduct') === 0); E.togglePolicy(V, 'conduct'); assert(E.pol(V, 'hq', 'conduct') === 1, 'N7: on = Loose'); E.setPolicy(V, 'conduct', 2); assert(E.pol(V, 'hq', 'conduct') === 2, 'N7: Tight');
var icv = Object.keys(D.BLOCK_IC).map(function (k) { return D.BLOCK_IC[k]; }); assert(icv.length === icv.filter(function (x, i2) { return icv.indexOf(x) === i2; }).length, 'one icon per kind of block: ' + icv.join());
// N3 own work past the need
var op1 = E.ownPlus(V, 'bank', 1), op2 = E.ownPlus(V, 'bank', 2), op3 = E.ownPlus(V, 'bank', 3), op5 = E.ownPlus(V, 'bank', 6);
assert(op1.met && !op1.buff && op2.buff && !op2.risk && op3.risk && op3.riskP === .3 && op5.riskP <= .7 && op3.text.buff && op3.text.risk, 'N3: need+1 buff, need+2 risk');
E.clearWeek(V); for (i = 0; i < 3; i++) assert(E.addBlock(V, { t: 'own', task: 'strategy' }) >= 0); assert(E.addBlock(V, { t: 'own', task: 'bank' }) >= 0); assert(E.addBlock(V, { t: 'own', task: 'bank' }) >= 0);
var bank0 = V.meters.bank; week(V); sane(V);
assert(V.ownBuff.strategy === 1 && V.ownBuff.bank === 1 && !V.ownBuff.clients, 'N3: buffs recorded'); assert(V.feed.some(function (f) { return /Extra strategy time/.test(f.x) && f.ic === 'brief'; }) && V.feed.some(function (f) { return /Extra time with the bank/.test(f.x); }), 'N3: buffs logged');
assert(V.report.own.filter(function (o) { return o.id === 'strategy'; })[0].buff === true, 'N3: the week report carries the buff');
// N4 stress costs blocks
assert(E.stressCutOf([0, 1, 1, 0, 0]) === 1 && E.stressCutOf([0, 2, 0, 0, 0]) === 2 && E.stressCutOf([2, 2, 0, 0, 0]) === 3 && E.stressCutOf([1, 0, 1, 0, 1]) === 0 && E.stressCutOf([0, 0, 0, 1, 2]) === 2, 'N4: the criteria');
E.clearWeek(V); vc.stress = 95; for (i = 0; i < 20; i++) E.addBlock(V, { t: 'own', task: i % 2 ? 'clients' : 'strategy' });
week(V); sane(V);
assert(V.usable === 17 && V.cutWhy === 'two days running in red' && V.feed.some(function (f) { return /3 blocks fewer next week/.test(f.x); }), 'N4: two red days cost 3 blocks: ' + V.usable);
E.clearWeek(V); var placedN = 0; for (i = 0; i < 20; i++) if (E.addBlock(V, { t: 'relax' }) >= 0) placedN++;
assert(E.usedBlocks(V) === 17, 'N4: no more than 17 blocks fit: ' + E.usedBlocks(V) + ' placed ' + placedN);
var freeAt = V.cal.findIndex(function (b) { return !b; }), usedAt = V.cal.findIndex(function (b) { return b && b.t === 'relax'; });
assert(/worn down/.test(E.canPlace(V, { t: 'relax' }, freeAt).err || ''), 'N4: the reason is given'); assert(E.moveBlock(V, usedAt, freeAt).ok && E.usedBlocks(V) === 17, 'N4: a move is still allowed');
assert(E.alerts(V).some(function (a) { return /17 of 20 blocks usable/.test(a.text); }), 'N4: the warning shows it');
E.clearWeek(V); vc.stress = 10; week(V); assert(V.usable === 20, 'N4: a calm week gives the blocks back');
// N5 skip-level choices
var skipP = E.people(V).filter(function (p) { var m = E.mgrOf(V, p); return m.id !== 'ceo' && E.working(m) && E.working(p); })[0], skipM = E.mgrOf(V, skipP);
skipM.traits = ['ego']; skipM.trustCeo = 60; E.clearWeek(V); assert(E.setBlock(V, 0, { t: 'one', pid: skipP.id }));
assert(E.skipMgrs(V, [skipP.id]).join() === skipM.id, 'N5: the manager in between is found'); week(V);
assert(skipM.skipWeek === V.week - 1 && skipM.trustCeo < 60, 'N5 alone: the manager noticed');
var tr0 = skipM.trustCeo; E.clearWeek(V); assert(E.setBlock(V, 0, { t: 'heads', pid: skipM.id }) && E.setBlock(V, 1, { t: 'one', pid: skipP.id })); assert(/Heads-up to/.test(E.describeBlock(V, V.cal[0]).label));
week(V); assert(skipM.toldWeek === V.week - 1 && skipM.skipWeek !== V.week - 1 && !V.feed.some(function (f) { return f.w === V.week - 1 && /went over their head/.test(f.x); }), 'N5 tell first: no upset');
E.clearWeek(V); assert(E.setBlock(V, 0, { t: 'one', pid: skipP.id, skip: 'with' })); week(V);
assert(skipM.skipWeek !== V.week - 1 && V.feed.some(function (f) { return f.w === V.week - 1 && /sat in/.test(f.x); }), 'N5 bring the manager: no upset, and it is logged');
// N6 orders and verify first
var dr = E.directReports(V)[0]; assert(E.canOrder(V, 'coach', dr.id).err, 'N6: a direct report is yours to do');
var l0m = E.loadOf(V, skipM), ord = E.order(V, 'coach', skipP.id); assert(ord.ok && V.orders.length === 1 && E.loadOf(V, skipM) > l0m, 'N6: the order adds to the manager\'s load');
assert(/One order per manager/.test(E.order(V, 'recog', skipP.id).err), 'N6: one order per manager a week');
week(V); assert(!V.orders.length && V.feed.some(function (f) { return f.w === V.week - 1 && / for you/.test(f.x) && f.ic === 'coach'; }), 'N6: the manager did it and it is logged with the action icon');
['one', 'recog', 'review', 'promo'].forEach(function (k) { skipP.sick = 0; skipM.sick = 0; var ro = E.order(V, k, skipP.id); assert(ro.ok, 'order ' + k + ' ' + JSON.stringify(ro)); week(V); sane(V); });
assert(E.order(V, 'coffee', skipP.id, { pids: E.reportsOf(V, skipM.pos).map(function (id) { return V.pos[id].holder; }).filter(function (x) { return x; }).slice(0, 3) }).ok); week(V); sane(V);
V.backlog = V.backlog.filter(function (x) { return x.kind !== 'support'; });
var sup = E.pushBacklog(V, { kind: 'support', pid: skipM.id, pid2: skipP.id, what: 'raise', due: V.week + 2 }), trV = skipM.trustCeo; skipP.lastRate = .95;
var vr = E.decide(V, sup.id, 2); assert(vr.ok && vr.verify && V.backlog.indexOf(sup) >= 0 && skipM.trustCeo === trV, 'N6: verify first keeps the request and costs no trust'); assert(E.decide(V, sup.id, 2).err, 'N6: asked once');
week(V); skipP.lastRate = .95; week(V); assert(sup.verified && V.backlog.indexOf(sup) >= 0 && V.feed.some(function (f) { return /is back with the record/.test(f.x); }), 'N6: the manager comes back with the record');
assert(E.decide(V, sup.id, 1).ok, 'N6: then you decide');
/* the week's own result replaces lastRate before the record is read, so the record is read directly here */
var sup2 = E.pushBacklog(V, { kind: 'support', pid: skipM.id, pid2: skipP.id, what: 'raise', due: V.week + 2 }); skipM.traits = []; E.decide(V, sup2.id, 2); sup2.verify = V.week; skipP.lastRate = .4; E.verifyWeek(V);
assert(V.backlog.indexOf(sup2) < 0 && V.feed.some(function (f) { return /withdraws the request/.test(f.x); }), 'N6: a weak record makes an honest manager withdraw: ' + JSON.stringify(sup2));
// N8 reject
var og = E.openings(V)[0]; if (og) { E.genCandidates(V, og.seats[0], 6); var hrs0 = 0, hrP = E.deptMembers(V, 'hr').filter(E.working); hrP.forEach(function (h) { h.stress = 20; });
  var cl = V.cands.filter(function (c) { return E.openKey(V, V.pos[c.forPos]) === og.key; }).slice(0, 5), rr; cl.forEach(function (c, ci) { rr = E.rejectCand(V, c.id); if (ci < 3) assert(!rr.over, 'N8: three are free'); });
  assert(cl.length < 4 || (rr.over && hrP.every(function (h) { return h.stress > 20; })), 'N8: past three, HR pays for it'); }
// N9 interview odds
var io1 = E.interviewOdds(V); vc.skills.int = { l: 5, xp: 0 }; vc.skills.ana = { l: 5, xp: 0 }; var io2 = E.interviewOdds(V);
assert(io1.base === .55 && Math.abs(io1.acc - (io1.base + io1.bonus)) < 1e-9 && io2.acc > io1.acc && io2.acc <= .97 && io2.bonus === .2, 'N9: your own skill adds to the practice level');
// N10 branch cities
var cts = D.BRANCH.cities; assert(cts.length === 3 && cts.every(function (c) { return c.setup && c.rent && c.market && c.perk && c.drawback; }) && cts[0].setup !== cts[1].setup && cts[1].rent !== cts[2].rent, 'N10: cities differ');
V.cash = 5000000; assert(E.openBranch(V, 1).ok && V.branch.rent === 40000 && V.branch.pay === .92 && V.branch.pool === -1 && E.rentOf(V, 'br1') === 40000, 'N10: Khon Kaen opens with its own numbers');
var bc = V.cands.filter(function (c) { return V.pos[c.forPos] && V.pos[c.forPos].dept === 'br1'; }); assert(bc.length >= 1, 'N10: branch seats have candidates');
// standing week, alerts
E.clearWeek(V); E.addBlock(V, { t: 'own', task: 'strategy' }); E.addBlock(V, { t: 'walk', dept: 'sales' }); E.addBlock(V, { t: 'relax' }); E.saveTemplate(V);
assert(V.tpl.filter(function (b) { return b; }).every(function (b) { return b.t === 'own'; }) && V.tpl.some(function (b) { return b; }), 'the standing week keeps own work only');
assert(E.alerts(V).every(function (a) { return a.ic && a.go !== 'directory'; }) && E.waiting(V).n >= 0 && E.openProblems(V).n >= 0, 'every warning has a sign and a page that exists');
for (i = 0; i < 8; i++) { week(V); sane(V); }
console.log('v0.5 feed sample:\n  ' + V.feed.filter(function (f) { return /for you|Extra |fewer next week|Worn down|heads|seeing their people|sat in|record|withdraws|turn-downs/.test(f.x); }).slice(0, 16).map(function (f) { return '[' + f.ic + '] ' + f.x; }).join('\n  '));

// 11e. v0.5.1 rules: the market as focus and topic, and a manager who asks for another seat
var M = E.newGame(77); E.setObjective(M, 'revenue'); for (i = 0; i < 4; i++) { E.clearWeek(M); week(M); }
assert(D.FOCUS.length === 17 && D.MARKET_KEYS.every(function (k) { return D.FOCUS_OK[k] && D.FOCUS_NAME[k]; }) && D.FOCUS_OK.sales && D.FOCUS_OK.delivery, 'market figures and the two flow figures can be a focus');
D.MARKET_KEYS.forEach(function (k) { var ins = E.insightOn(M, k, { all: true }); assert(typeof ins === 'string' && ins.length > 20, 'insight on ' + k + ': ' + ins); });
assert(/Ask Sales/.test(E.insightOn(M, 'demand', { dept: 'hr' })) && /expect it to/.test(E.insightOn(M, 'demand', { dept: 'sales' })), 'only people who sell can say where demand is heading');
assert(E.topicsFor(M, E.people(M)[0]).dash.some(function (x) { return x.v === 'marketpay'; }), 'the market is a 1:1 topic');
M.focus = []; E.toggleFocus(M, 'demand'); E.toggleFocus(M, 'uncertainty'); assert(M.focus.join() === 'demand,uncertainty', 'market tiles take a focus');
var fmS = M.pos.fm, fmP = E.holder(M, 'fm'), fTeam = E.reportsOf(M, 'fm').map(function (id) { return E.holder(M, id); }).filter(E.working);
function stretch(G, seat, hrs) { E.reportsOf(G, seat).forEach(function (id) { G.pos[id].tasks.forEach(function (t) { t.hrs += hrs; }); }); E.refreshLoads(G); }
assert(!E.teamLoad(M, 'fm').real && E.teamLoad(M, 'fm').n === fTeam.length, 'a team at a normal week is not stretched: ' + JSON.stringify(E.teamLoad(M, 'fm').avg));
// wrong time: the team is fine, and HR still has its own seat open
M.backlog = M.backlog.filter(function (x) { return x.kind !== 'support'; });
var hcW = E.pushBacklog(M, { kind: 'support', what: 'headcount', pid: fmP.id, tpl: 'accountant', seat: 'fm', due: M.week + 2 });
assert(/asks for another Accountant on the team/.test(E.backlogTitle(M, hcW)), 'title: ' + E.backlogTitle(M, hcW));
var hrM = E.deptMembers(M, 'hr').filter(E.working), hrMo = hrM.map(function (p) { return p.morale; }), nPos = M.order.length, alHr = M.depts.hr.align;
assert(!M.pos.ta.holder && M.week - M.pos.ta.openSince >= 2, 'HR has had a seat open for a while');
var dW = E.decide(M, hcW.id, 1); assert(dW.ok && dW.yes && dW.right === false && dW.sore >= 1 && M.order.length === nPos + 1, 'approved at the wrong time: ' + JSON.stringify(dW));
assert(hrM.every(function (p, k) { return p.morale < hrMo[k]; }) && M.depts.hr.align < alHr && M.feed.some(function (f2) { return /HR & Admin are upset about the new Accountant seat in Finance: their own Talent Acquisition Specialist seat has been open/.test(f2.x); }), 'another team minds, for a reason of its own: ' + M.feed.slice(-3).map(function (f2) { return f2.x; }).join(' | '));
var rq = M.pos[dW.pos]; assert(rq.relief && !rq.tasks.length && rq.reliefTasks.length === 2 && rq.mgr === 'fm' && rq.dept === 'fin' && M.cands.some(function (c) { return c.forPos === rq.id; }), 'the new seat has no work until someone is hired, and has candidates');
var comp0 = M.meters.compliance; E.clearWeek(M); week(M); sane(M); assert(M.pos[rq.id] && !M.pos[rq.id].tasks.length, 'an empty relief seat fails no tasks');
// right time: the team is stretched, the manager asks after two such weeks, and the numbers back it
var N = E.newGame(78); E.setObjective(N, 'revenue'); for (i = 0; i < 4; i++) { E.clearWeek(N); week(N); }
N.backlog = N.backlog.filter(function (x) { return x.kind !== 'support'; }); stretch(N, 'fm', 2.5);
var tlN = E.teamLoad(N, 'fm'); assert(tlN.real && tlN.hot >= 2, 'stretched: ' + JSON.stringify([tlN.avg, tlN.hot, tlN.vac]));
/* only one such request is open at a time, so another manager's is cleared to let Finance through */
function fmAsk(x) { return x.what === 'headcount' && x.seat === 'fm'; }
var gN = 0; while (!N.backlog.some(fmAsk) && gN++ < 14) { E.clearWeek(N); N.backlog = N.backlog.filter(function (x) { return x.kind !== 'support' || fmAsk(x); }); week(N); }
var hcR = N.backlog.filter(fmAsk)[0]; assert(hcR && hcR.seat === 'fm' && D.POS[hcR.tpl] && !D.POS[hcR.tpl].mgr, 'the manager of a stretched team asks within weeks (' + gN + '): ' + JSON.stringify(hcR) + ' ' + JSON.stringify(E.teamLoad(N, 'fm').avg));
var fmN = N.people[hcR.pid], trN = fmN.trustCeo, vN = E.decide(N, hcR.id, 2); assert(vN.ok && vN.verify && fmN.trustCeo === trN && E.decide(N, hcR.id, 2).err, 'verify first, once, at no cost');
hcR.verify = N.week; E.verifyWeek(N); assert(hcR.verified && hcR.real && hcR.heavy >= 2 && hcR.hot >= 2 && N.backlog.indexOf(hcR) >= 0 && N.feed.some(function (f2) { return /is back with the numbers/.test(f2.x); }), 'the numbers come back and the request stands');
var teamN = E.reportsOf(N, 'fm').map(function (id) { return E.holder(N, id); }).filter(E.working), moN = teamN.map(function (p) { return p.morale; }), dR = E.decide(N, hcR.id, 1);
assert(dR.ok && dR.right === true && teamN.every(function (p, k) { return p.morale >= moN[k]; }) && !N.feed.some(function (f2) { return /are upset about the new/.test(f2.x); }), 'approved at the right time: nobody minds');
var rqN = N.pos[dR.pos], cN = N.cands.filter(function (c) { return c.forPos === rqN.id; })[0]; cN.interviewed = true; N.cash += 2e6;
var before = teamN.map(function (p) { return E.loadOf(N, p); }), hN = E.hire(N, cN.id, rqN.id); assert(hN.ok, 'hire into the relief seat: ' + JSON.stringify(hN));
var newP = N.people[hN.pid]; newP.ramp = 0; E.refreshLoads(N);
assert(rqN.tasks.length === 2 && !rqN.reliefTasks, 'the work starts when the seat is filled');
assert(rqN.reliefNow && rqN.reliefNow.hrs > 3 && teamN.some(function (p, k) { return E.loadOf(N, p) < before[k] - .05; }) && E.loadOf(N, newP) <= .96, 'the new person takes overflow off the team: ' + JSON.stringify([before, teamN.map(function (p) { return E.loadOf(N, p); }), E.loadOf(N, newP), rqN.reliefNow]));
var sumB = 0, sumA = 0; before.forEach(function (x) { sumB += x; }); teamN.forEach(function (p) { sumA += E.loadOf(N, p); }); assert(sumA < sumB - .1, 'the team as a whole carries less');
E.clearWeek(N); week(N); sane(N); assert(N.feed.some(function (f2) { return /now takes about \d+ hours a week off/.test(f2.x); }), 'and the log says so');
// declining a stretched team costs more than declining one that is fine
var O = E.newGame(79); E.setObjective(O, 'revenue'); for (i = 0; i < 4; i++) { E.clearWeek(O); week(O); } stretch(O, 'fm', 2.5);
var fmO = E.holder(O, 'fm'), tO = fmO.trustCeo, teamO = E.reportsOf(O, 'fm').map(function (id) { return E.holder(O, id); }).filter(E.working), moO = teamO.map(function (p) { return p.morale; });
var hcO = E.pushBacklog(O, { kind: 'support', what: 'headcount', pid: fmO.id, tpl: 'accountant', seat: 'fm', due: O.week + 2 }), dO = E.decide(O, hcO.id, 0);
assert(dO.ok && dO.yes === false && dO.right === false && fmO.trustCeo < tO && teamO.every(function (p, k) { return p.morale < moO[k]; }), 'declined when it was needed');
// an honest manager withdraws when the numbers do not back the ask
var P2 = E.newGame(80); E.setObjective(P2, 'revenue'); for (i = 0; i < 4; i++) { E.clearWeek(P2); week(P2); }
var fmQ = E.holder(P2, 'fm'); fmQ.traits = []; var hcQ = E.pushBacklog(P2, { kind: 'support', what: 'headcount', pid: fmQ.id, tpl: 'accountant', seat: 'fm', due: P2.week + 2 }); E.decide(P2, hcQ.id, 2); hcQ.verify = P2.week; E.verifyWeek(P2);
assert(P2.backlog.indexOf(hcQ) < 0 && P2.feed.some(function (f2) { return /withdraws the request for another Accountant/.test(f2.x); }), 'withdrawn');
fmQ.traits = ['ego']; var hcQ2 = E.pushBacklog(P2, { kind: 'support', what: 'headcount', pid: fmQ.id, tpl: 'accountant', seat: 'fm', due: P2.week + 2 }); E.decide(P2, hcQ2.id, 2); hcQ2.verify = P2.week; E.verifyWeek(P2);
assert(hcQ2.verified && P2.backlog.indexOf(hcQ2) >= 0 && !hcQ2.real && !hcQ2.heavy && P2.feed.some(function (f2) { return /still wants the seat/.test(f2.x); }), 'a manager who wants a bigger team does not withdraw, but the numbers are true');
console.log('v0.5.1 feed sample:\n  ' + M.feed.concat(N.feed).filter(function (f2) { return /another |upset about|hours a week off|with the numbers/.test(f2.x); }).slice(0, 10).map(function (f2) { return f2.x; }).join('\n  '));

// 12. a full year for every objective
for (i = 0; i < 60 && !S.over; i++) { week(S); sane(S); }
D.OBJECTIVES.forEach(function (ob2) { S.objective = ob2.id; var x = E.objective(S); assert(x && x.lines.length && isFinite(x.pct), ob2.id); });
console.log('alerts:', E.alerts(S).map(function (a) { return a.text; }).slice(0, 6).join(' | '));
console.log('summary:', JSON.stringify(E.summary(S)), 'score', JSON.stringify(E.score(S)).slice(0, 300));
console.log('ACTIONS OK, week', S.week, S.over ? S.over.why : '');
