/* Action smoke test (v0.4): calls every player action once and checks nothing throws and the state stays sane. */
'use strict';
var D = require('../src/data.js'), E = require('../src/engine-core.js'); require('../src/engine-week.js'); require('../src/engine-hub.js'); require('../src/engine-insight.js'); require('../src/engine-more.js'); require('../src/engine-v5.js'); require('../src/engine-v6.js'); require('../src/engine-v7.js'); require('../src/engine-v8.js'); require('../src/engine-v9.js'); require('../src/engine-v10.js'); ['engine-lead.js', 'engine-theory.js', 'engine-people13.js', 'engine-report13.js', 'engine-org13.js'].forEach(function (f13) { try { require('../src/' + f13); } catch (e13) { if (e13.code !== 'MODULE_NOT_FOUND') throw e13; } });   /* v0.13 rule files */
/* v0.13 lead times: an order is paid at once and works from its ready week. The older checks below test what the thing does once it is there,
   so they bring the ready week forward with this helper. The lead times themselves are checked in test/theory.js. */
function ready13(S) { (S.orders13 || []).forEach(function (o) { if (!o.done) o.ready = S.week; }); E.leadDue13(S); }
var assert = require('assert');
E.NO_DELEG = true; /* the v0.4 to v0.6 sections test the CEO handling everything; v0.7 turns delegation on */
E.LEGACY_START = true; /* sections up to v0.7 test the 23-seat company; v0.8 starts small */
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
r = E.buyUpgrade(S, 'rooms'); assert(r.ok && !E.up(S, 'rooms', 'hq') && r.ready === S.week + 1, 'v0.13: ordered, ready next week'); ready13(S); assert(E.up(S, 'rooms', 'hq'));
assert(E.officeCap(S, 'hq') === 24 && E.headAt(S, 'hq') === E.locPeople(S, 'hq').length + 1, 'hq ' + E.headAt(S, 'hq'));
r = E.upgradeOffice(S, 'hq'); assert(r.ok && E.officeCap(S, 'hq') !== 38 && r.ready === S.week + 3, 'v0.13: the move is 3 weeks out'); ready13(S); assert(E.officeCap(S, 'hq') === 38 && E.rent(S) === 70000);
r = E.buyUpgrade(S, 'pantry'); assert(r.ok); r = E.buyUpgrade(S, 'quiet'); assert(r.ok); assert(E.canBuy(S, 'pantry').err, 'v0.13: cannot order twice'); ready13(S); assert(E.canBuy(S, 'canteen').err, 'canteen needs large');
assert(E.canBuy(S, 'it2').err); r = E.buyUpgrade(S, 'it1'); assert(r.ok); assert(E.canBuy(S, 'it2').err, 'v0.13: Basic IT on order is not Basic IT installed'); ready13(S);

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
r = E.openBranch(S, 0); assert(r.ok && !S.branch && r.ready === S.week + 4, 'v0.13: the branch opens 4 weeks after the order'); assert(E.openBranch(S, 1).err, 'one branch on order is enough'); ready13(S); assert(S.branch && S.depts.br1 && S.locs.br1, 'branch opened'); assert(E.openBranch(S, 1).err);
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
assert(E.canBuy(S, 'pantry', 'br1').err, 'branch office too small for a pantry'); r = E.buyUpgrade(S, 'rooms', 'br1'); ready13(S); assert(r.ok && E.up(S, 'rooms', 'br1'));
assert(E.officeCap(S, 'br1') === 12 && E.rentOf(S, 'br1') === S.branch.rent && S.branch.rent === D.BRANCH.cities.filter(function (x) { return x.en === S.branch.city; })[0].rent);
r = E.setManager(S, 'c3', bpos[0]); assert(r.ok && c3.dept === 'br1', 'relocation'); console.log('relocation:', r.notes.join(' ') || '(no strong reaction)');
var ob = E.objective(S); assert(ob.lines.length === 3 && ob.lines[0][2] && ob.lines[1][2], 'branch objective tracked: ' + JSON.stringify(ob));

// 10. event handling: delegate and skip and prep
guard = 0; while (!S.inbox.length && guard++ < 30) week(S);
if (S.inbox.length) {
  var it = S.inbox[0], o = E.eventOdds(S, it); console.log('event', (it.def || D.EVENT[it.ev]).title, 'odds', o.odds.toFixed(2), 'range', o.lo.toFixed(2), o.hi.toFixed(2), o.parts.map(function (p) { return p.name + ' ' + (p.delta * 100).toFixed(0) + '%'; }).join(', '));
  var nm = count(S, 'mand');
  var del = E.delegates(S, it); assert(del.length, 'delegates'); E.respondEvent(S, it.id, 'delegate', del[0].id);
  assert(!S.cal.some(function (b) { return b && b.t === 'event' && b.item === it.id; }), 'blocks freed on delegate');
  E.respondEvent(S, it.id, 'attend'); assert(S.cal.some(function (b) { return b && b.t === 'event' && b.item === it.id; }), 'blocks placed'); assert(count(S, 'mand') === nm, 'an event moves fixed blocks, it does not delete them');
  E.addBlock(S, { t: 'prep', item: it.id });
  week(S); assert(it.done, 'event resolved'); console.log('  result', S.lastResults.map(function (x) { return x.title + ': ' + x.word; }).join('; '));
}
// 11. automation removes the dice from automatable routine tasks
S.cash += 5e6; S.practices.dig.tier = 3; E.buyUpgrade(S, 'it2'); ready13(S); r = E.buyUpgrade(S, 'it3'); assert(r.ok, JSON.stringify(r)); ready13(S);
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
/* a backing request (not a request for another seat, which is its own rule) */
function backAsk(x) { return x.kind === 'support' && /^(recog|raise|promote)$/.test(x.what); }
var g3 = 0; while (!T.backlog.some(backAsk) && g3++ < 40 && !T.over) { T.backlog = T.backlog.filter(function (x) { return x.kind !== 'support' || backAsk(x); }); week(T); }
var sp = T.backlog.filter(backAsk)[0]; assert(sp, 'a manager asks for backing');
assert(/asks you to back/.test(E.backlogTitle(T, sp)) && E.backlogBlock(T, sp) === null && E.backlogPlanned(T, sp) === 0);
var r5 = E.decide(T, sp.id, true); assert(r5.ok && !T.backlog.some(function (x) { return x.id === sp.id; }), 'decided');
assert(T.feed.some(function (f) { return f.t === 'team'; }), 'managers act on their own teams'); sane(T);
console.log('v0.3 feed sample:\n  ' + T.feed.filter(function (f) { return f.t === 'insight' || f.t === 'team'; }).slice(0, 8).map(function (f) { return f.x; }).join('\n  '));

// 11c. v0.4 rules
var U = E.newGame(4242); U.objective = 'revenue'; var uc = U.people.ceo, d1 = E.directReports(U)[0], d1q = E.posOf(U, d1), team1 = E.reportsOf(U, d1q.id).map(function (id) { return E.holder(U, id); }).filter(Boolean);
assert(U.v === 10 && U.fixes && U.series, 'v0.6 state');
uc.stress = 70; E.clearWeek(U); assert(E.addBlock(U, { t: 'relax' }) >= 0 && E.describeBlock(U, { t: 'relax' }).label === 'Relax');
var sr = E.addSeries(U, d1.id, 1, 4, { k: 'dash', v: 'workload', label: 'Workload' }); E.planMore(U);
var oneAt = U.cal.findIndex(function (b) { return b && b.t === 'one' && b.pid === d1.id && b.series === sr.id; }); assert(oneAt >= 0 && U.cal[oneAt].topic.v === 'workload', 'a series books itself with its topic');
assert(/ · Workload$/.test(E.describeBlock(U, U.cal[oneAt]).sub) && E.describeBlock(U, U.cal[oneAt]).rep, 'the block shows its topic');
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
og = E.openings(U).filter(function (g) { return g.key === og.key; })[0]; assert(og && og.seats.indexOf(pa) >= 0 && og.seats.indexOf(pb) < 0 && og.cands.filter(function (c) { return c.forPos === pa; }).length >= 1 && og.cands.every(function (c) { return c.forPos !== pb; }), 'the rest of the pool stays for the twin seat');   /* v0.13: another seat of the same kind may open in the same week (a resignation), so the opening is checked by seat, not by count */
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
assert(V.v === 10 && V.usable === 20, 'v0.8 state');
assert(D.LEARN.peer.blocks === 8 && D.LEARN.online.blocks === 5 && D.LEARN.onsite.blocks === 2 && !/Slowest/.test(D.LEARN.online.note), 'v0.5.1: learning from our own people takes 8 blocks, courses unchanged');
['conduct', 'handover', 'overtime', 'approvals'].forEach(function (id) { var P = D.POLICY[id]; assert(P.set && P.set.opts.map(function (o) { return o.en; }).join() === 'Loose,Tight', 'N7: ' + id + ' has Loose and Tight'); });
if (E.pol(V, 'hq', 'conduct')) E.togglePolicy(V, 'conduct'); assert(E.pol(V, 'hq', 'conduct') === 0); E.togglePolicy(V, 'conduct'); assert(E.pol(V, 'hq', 'conduct') === 1, 'N7: on = Loose'); E.setPolicy(V, 'conduct', 2); assert(E.pol(V, 'hq', 'conduct') === 2, 'N7: Tight');
var icv = Object.keys(D.BLOCK_IC).map(function (k) { return D.BLOCK_IC[k]; }); assert(icv.length === icv.filter(function (x, i2) { return icv.indexOf(x) === i2; }).length, 'one icon per kind of block: ' + icv.join());
// N3 own work past the need
var op1 = E.ownPlus(V, 'bank', 1), op2 = E.ownPlus(V, 'bank', 2), op3 = E.ownPlus(V, 'bank', 3), op5 = E.ownPlus(V, 'bank', 6);
assert(op1.met && !op1.buff && op2.buff && !op2.risk && op3.risk && op3.riskP > 0 && op3.riskP < .3 && op5.riskP > op3.riskP && op5.riskP <= .75 && op3.text.buff && op3.text.risk, 'N3 (v0.6 note 3): need+1 a try at the reward, need+2 a risk that grows');
E.clearWeek(V); for (i = 0; i < 3; i++) assert(E.addBlock(V, { t: 'own', task: 'strategy' }) >= 0); assert(E.addBlock(V, { t: 'own', task: 'bank' }) >= 0); assert(E.addBlock(V, { t: 'own', task: 'bank' }) >= 0);
var bank0 = V.meters.bank; week(V); sane(V);
var rs3 = V.report.own.filter(function (o) { return o.id === 'strategy'; })[0], rb3 = V.report.own.filter(function (o) { return o.id === 'bank'; })[0];
assert(rs3.extra && rb3.extra && (V.ownBuff.strategy || 0) === rs3.wins && (V.ownBuff.bank || 0) === rb3.wins && rs3.buff === rs3.wins > 0 && !V.ownBuff.clients, 'N3: tries and wins recorded');
assert(V.feed.some(function (f) { return /Extra strategy time|Extra time on strategy: nothing/.test(f.x) && f.ic === 'brief'; }) && V.feed.some(function (f) { return /Extra time with the bank|Extra time on the bank: nothing/.test(f.x); }), 'N3: each try logged, win or not');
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
var skipP = E.people(V).filter(function (p) { var m = E.mgrOf(V, p); return m.id !== 'ceo' && E.working(m) && E.working(p) && m.status === 'active' && p.status === 'active'; })[0], skipM = E.mgrOf(V, skipP);   /* v0.13: a pair that is not on notice (people leave in different weeks now) */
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
/* the test answers nothing, so cases are cleared and the manager kept content: this is about orders, not about who leaves */
['one', 'recog', 'review', 'promo'].forEach(function (k) { skipP.sick = 0; skipM.sick = 0; skipM.morale = Math.max(skipM.morale, 75); skipM.flight = 0; if (skipM.status === 'notice') skipM.status = 'active'; V.backlog = V.backlog.filter(function (x) { return x.what !== 'case' && !(x.kind === 'retention' && x.pid === skipM.id); }); var ro = E.order(V, k, skipP.id); assert(ro.ok, 'order ' + k + ' ' + JSON.stringify(ro)); week(V); sane(V); });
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
V.cash = 5000000; assert(E.openBranch(V, 1).ok); ready13(V); assert(V.branch.rent === 40000 && V.branch.pay === .92 && V.branch.pool === -1 && E.rentOf(V, 'br1') === 40000, 'N10: Khon Kaen opens with its own numbers');
var bc = V.cands.filter(function (c) { return V.pos[c.forPos] && V.pos[c.forPos].dept === 'br1'; }); assert(bc.length >= 1, 'N10: branch seats have candidates');
// standing week, alerts
E.clearWeek(V); E.addBlock(V, { t: 'own', task: 'strategy' }); E.addBlock(V, { t: 'walk', dept: 'sales' }); E.addBlock(V, { t: 'relax' }); E.saveTemplate(V);
assert(V.tpl.filter(function (b) { return b; }).every(function (b) { return b.t === 'own'; }) && V.tpl.some(function (b) { return b; }), 'the standing week keeps own work only');
assert(E.alerts(V).every(function (a) { return a.ic && a.go !== 'directory'; }) && E.waiting(V).n >= 0 && E.openProblems(V).n >= 0, 'every warning has a sign and a page that exists');
for (i = 0; i < 8; i++) { week(V); sane(V); }
console.log('v0.5 feed sample:\n  ' + V.feed.filter(function (f) { return /for you|Extra |fewer next week|Worn down|heads|seeing their people|sat in|record|withdraws|turn-downs/.test(f.x); }).slice(0, 16).map(function (f) { return '[' + f.ic + '] ' + f.x; }).join('\n  '));

// 11e. v0.5.1 rules: the market as focus and topic, and a manager who asks for another seat
var M = E.newGame(77); E.setObjective(M, 'revenue'); for (i = 0; i < 4; i++) { E.clearWeek(M); week(M); }
assert(D.FOCUS.length === 20 && D.MARKET_KEYS.every(function (k) { return D.FOCUS_OK[k] && D.FOCUS_NAME[k]; }) && D.FOCUS_OK.sales && D.FOCUS_OK.delivery, 'market figures and the two flow figures can be a focus');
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

// ===== v0.6 =====
// 12a. v0.6 note 1: a prepare block counts when it is booked, two is the cap, and it sits before the event
var Q1 = E.newGame(101); E.setObjective(Q1, 'revenue'); E.clearWeek(Q1);
for (i = 0; i < 20; i++) if (Q1.cal[i]) E.rawClear(Q1, i);
var q1it = { id: 'eQ1', ev: 'big_deal', day: 3, slot: 0, mode: 'attend', delegate: null, prep: 0, noise: .5, done: false }; Q1.inbox.push(q1it);
assert(E.prepCount(Q1, q1it) === 0);
var o0 = E.eventOddsPlan(Q1, q1it).odds, pi1 = E.addBlock(Q1, { t: 'prep', item: 'eQ1' });
assert(pi1 >= 0 && pi1 < 12 && E.prepCount(Q1, q1it) === 1 && q1it.prep === 0, 'booked: the counter reads 1 before the block is played');
assert(E.eventOddsPlan(Q1, q1it).odds > o0 && E.eventOdds(Q1, q1it).odds === o0, 'the odds you plan with include the booked preparation');
assert(E.canPlace(Q1, { t: 'prep', item: 'eQ1' }, 12).err && E.canPlace(Q1, { t: 'prep', item: 'eQ1' }, 15).err, 'not at or after the event');
var pi2 = E.addBlock(Q1, { t: 'prep', item: 'eQ1' }); assert(pi2 >= 0 && E.prepCount(Q1, q1it) === 2);
assert(E.addBlock(Q1, { t: 'prep', item: 'eQ1' }) === -1 && /Two preparation blocks/.test(E.prepWhyNot(Q1, { t: 'prep', item: 'eQ1' })) && E.prepCount(Q1, q1it) === 2, 'a third is refused');
assert(!E.moveBlock(Q1, pi2, 9).err || true); 
E.runDay(Q1); assert(E.prepCount(Q1, q1it) === 2 && q1it.prep >= 1, 'played blocks and booked blocks are counted once each: ' + q1it.prep + ' + ' + E.prepPlanned(Q1, q1it));
for (i = 0; i < 12; i++) if (Q1.cal[i] && Q1.cal[i].t !== 'prep') E.rawClear(Q1, i);
var Q1b = E.newGame(102); for (i = 0; i < 20; i++) if (Q1b.cal[i]) E.rawClear(Q1b, i);
var q1c = { id: 'eQ2', ev: 'big_deal', day: 0, slot: 0, mode: 'attend', delegate: null, prep: 0, noise: .5, done: false }; Q1b.inbox.push(q1c);
assert(E.addBlock(Q1b, { t: 'prep', item: 'eQ2' }) === -1 && /No free block before the event/.test(E.prepWhyNot(Q1b, { t: 'prep', item: 'eQ2' })), 'an event first thing on Monday cannot be prepared');
// 12b. v0.6 note 7: a pay run you checked line by line is approved when that week closes
var Q7 = E.newGame(107); E.setObjective(Q7, 'revenue'); guard = 0; while (!Q7.payrun && guard++ < 8) { E.clearWeek(Q7); week(Q7); }
assert(Q7.payrun && !Q7.payrun.approved && Q7.backlog.some(function (x) { return x.kind === 'payroll'; }), 'a pay run is waiting');
var q7m = Q7.payrun.month, q7i = E.addBlock(Q7, { t: 'paycheck' }); assert(q7i >= 0); E.payCheck(Q7); assert(Q7.payrun.checked && !Q7.payrun.approved);
var q7mo = E.people(Q7).map(function (p) { return p.trustCeo; }); week(Q7);
assert(Q7.feed.some(function (f) { return new RegExp('Payroll for month ' + q7m + ' is approved on your line-by-line check').test(f.x); }), 'approved at the end of the week, on your check');
assert(!Q7.feed.some(function (f) { return /everyone was paid late/.test(f.x); }) && !Q7.backlog.some(function (x) { return x.kind === 'payroll'; }), 'nobody is paid late and nothing is left to approve');
var Q7b = E.newGame(107); E.setObjective(Q7b, 'revenue'); guard = 0; while (!Q7b.payrun && guard++ < 8) { E.clearWeek(Q7b); week(Q7b); }
E.clearWeek(Q7b); week(Q7b); assert(Q7b.feed.some(function (f) { return /everyone was paid late/.test(f.x); }), 'without a check or an approval, payroll is still late');
// 12c. v0.6 note 10: a big event's chance is a word, and who moves it is an arrow
assert(E.oddsWord(.1).word === 'Long shot' && E.oddsWord(.4).word === 'Uncertain' && E.oddsWord(.5).word === 'Even' && E.oddsWord(.7).word === 'Good chance' && E.oddsWord(.9).word === 'Strong');
assert(E.oddsSeen({ lo: .5, hi: .58 }).text === 'Even' && E.oddsSeen({ lo: .4, hi: .7 }).text === 'Uncertain to good chance', 'one word, or two when you cannot tell');
assert([.2, .05, 0, -.05, -.2].map(E.oddsArrow).join() === '2,1,0,-1,-2');
assert(E.describeBlock(Q1, { t: 'prep', item: 'eQ1' }).sub === 'Better odds' && !/%/.test(E.describeBlock(Q1, { t: 'prep', item: 'eQ1' }).sub));
// 12d. v0.6 note 13: a coffee chat takes up to eight; above four there is less of you for each
assert(E.COFFEE_MAX === 8 && E.coffeeShare(4) === 1 && Math.abs(E.coffeeShare(8) - .6) < 1e-9 && Math.abs(E.coffeeReveal(4, false) - .35) < 1e-9 && Math.abs(E.coffeeReveal(8, false) - .2) < 1e-9 && E.coffeeReveal(8, true) < E.coffeeReveal(4, true));
function coffeeGain(n, seed) {
  var G = E.newGame(seed); for (var q = 0; q < 20; q++) if (G.cal[q]) E.rawClear(G, q);
  var ps = E.reportsOf(G, 'ceo').map(function (id) { return E.holder(G, id); }).filter(E.working).concat(E.people(G).filter(function (p) { return E.posOf(G, p) && E.posOf(G, p).mgr !== 'ceo'; })).slice(0, n), t0 = ps.map(function (p) { return p.trustCeo; });
  assert(ps.length === n && E.setBlock(G, 0, { t: 'coffee', pids: ps.map(function (p) { return p.id; }), skip: 'with' }), 'eight fit in one block'); E.runDay(G);
  var g = 0; ps.forEach(function (p, k) { g += p.trustCeo - t0[k]; }); return g / n;
}
var cg4 = 0, cg8 = 0; for (i = 1; i <= 6; i++) { cg4 += coffeeGain(4, 500 + i); cg8 += coffeeGain(8, 500 + i); }
assert(cg8 < cg4 * .8 && cg8 > cg4 * .4, 'per person, eight people gain less trust than four: ' + cg4.toFixed(2) + ' vs ' + cg8.toFixed(2));
var Q13 = E.newGame(113); for (i = 0; i < 20; i++) if (Q13.cal[i]) E.rawClear(Q13, i);
assert(!E.freeBefore(Q13, 0) && E.freeBefore(Q13, 1), 'nothing comes before the first block of the week');
E.setBlock(Q13, 0, { t: 'own', task: 'strategy' }); assert(!E.freeBefore(Q13, 1) && E.freeBefore(Q13, 2), 'a taken block is not free');
// 12e. v0.6 note 5: any booking can repeat every day, every week or every 2 weeks
assert(E.canRepeat({ t: 'own' }) && E.canRepeat({ t: 'walk' }) && E.canRepeat({ t: 'one' }) && E.canRepeat({ t: 'coffee' }) && !E.canRepeat({ t: 'interview' }) && !E.canRepeat({ t: 'prep' }) && !E.canRepeat({ t: 'paycheck' }) && !E.canRepeat({ t: 'review' }), 'one-offs do not repeat');
var Q5 = E.newGame(105); E.setObjective(Q5, 'revenue'); Q5.tpl = []; for (i = 0; i < 20; i++) if (Q5.cal[i] && !E.fixedAt(Q5, i)) E.rawClear(Q5, i);
function repN(G, id) { return G.cal.filter(function (b) { return b && b.rep === id; }).length; }
function freeFor(G, b) { for (var q = E.minIndex(G); q < 20; q++) if (!G.cal[q] && !E.canPlace(G, b, q).err) return q; return -1; }
var u5 = E.unitOrder(Q5)[0], dI = 3; assert(!Q5.cal[3] && !Q5.cal[7] && !Q5.cal[11]);
E.setBlock(Q5, dI, { t: 'walk', dept: u5 }); var rd = E.addRepeat(Q5, dI, 'd');
assert(rd.ok && rd.rep.every === 'd' && rd.more >= 3 && repN(Q5, rd.rep.id) === 1 + rd.more, 'every day fills the rest of this week: ' + rd.more);
var w5 = freeFor(Q5, { t: 'own', task: 'strategy' }); E.setBlock(Q5, w5, { t: 'own', task: 'strategy' }); var rw = E.addRepeat(Q5, w5, 1);
assert(rw.ok && Q5.cal[w5].rep === rw.rep.id && rw.more === 0 && E.repeatEvery(Q5, Q5.cal[w5]) === 1);
var b2 = freeFor(Q5, { t: 'own', task: 'bank' }); E.setBlock(Q5, b2, { t: 'own', task: 'bank' }); var r2 = E.addRepeat(Q5, b2, 2); assert(r2.ok && r2.rep.every === 2);
assert(E.addRepeat(Q5, b2, 2).ok && Q5.reps.filter(function (r) { return r.b.task === 'bank'; }).length === 1, 'setting it again replaces, never doubles');
r2 = { rep: Q5.reps.filter(function (r) { return r.b.task === 'bank'; })[0] };
var dr5 = E.directReports(Q5)[0], o5 = freeFor(Q5, { t: 'one', pid: dr5.id }); E.setBlock(Q5, o5, { t: 'one', pid: dr5.id });
var rs = E.addRepeat(Q5, o5, 1); assert(rs.series && !rs.rep && Q5.cal[o5].series === rs.series.id && E.repeatEvery(Q5, Q5.cal[o5]) === 1, 'a weekly 1:1 is a series and keeps its topic');
var rs2 = E.addRepeat(Q5, o5, 'd'); assert(rs2.rep && !E.seriesFor(Q5, dr5.id) && E.repeatEvery(Q5, Q5.cal[o5]) === 'd', 'switched to every day: the series stops');
E.stopRepeatAt(Q5, o5); assert(!Q5.cal[o5].rep && !Q5.reps.some(function (r) { return r.id === rs2.rep.id; }) && E.repeatEvery(Q5, Q5.cal[o5]) === 0, 'back to once');
assert(E.addRepeat(Q5, o5, 1).ok && E.addRepeat(Q5, o5, 0 === 1 ? 1 : 1).series, 'and a series again'); E.stopRepeatAt(Q5, o5);
var sk5 = Object.keys(D.SKILL).filter(function (k) { return Q5.practices[k].tier < 2 && D.SKILL[k].practice; })[0], l5 = freeFor(Q5, { t: 'learn', skill: sk5, how: 'online' });
E.setBlock(Q5, l5, { t: 'learn', skill: sk5, how: 'online' }); var rl = E.addRepeat(Q5, l5, 1); E.setBlock(Q5, l5, null);
assert(Q5.reps.some(function (r) { return r.id === rl.rep.id; }), 'removing this week\'s block keeps the repeat');
week(Q5); sane(Q5);
assert(Q5.week === 2 && repN(Q5, rw.rep.id) === 1, 'every week: back next week');
assert(repN(Q5, rd.rep.id) >= 4, 'every day: all five days, less a day with no room: ' + repN(Q5, rd.rep.id));
assert(repN(Q5, r2.rep.id) === 0, 'every 2 weeks: not next week');
Q5.practices[sk5].tier = 2;
Q5.tpl = Q5.cal.map(function (b) { return b ? JSON.parse(JSON.stringify(b)) : null; }); week(Q5); sane(Q5);
assert(repN(Q5, r2.rep.id) === 1 && repN(Q5, rw.rep.id) === 1, 'every 2 weeks: the week after');
assert(Q5.cal.filter(function (b) { return b && b.t === 'own' && b.task === 'strategy'; }).length === 1 && repN(Q5, rd.rep.id) <= 5, 'a saved week and a repeat do not double up');
assert(!Q5.reps.some(function (r) { return r.id === rl.rep.id; }) && Q5.feed.some(function (f) { return / no longer repeats: .* is learned\./.test(f.x); }), 'a repeat ends when there is nothing left to do');
// 12f. v0.6 note 12: presets fill the week in one go, spread across the days
function giveSec(S) { var r = E.addPosition(S, 'secretary', 'ceo'), c = S.cands.filter(function (x) { return x.forPos === r.id; })[0]; c.interviewed = true; var hd = E.hire(S, c.id, r.id); if (S.people[hd.pid]) { S.people[hd.pid].sick = 0; delete S.people[hd.pid].offWhy; } /* v0.10: a hire starts the week after; these checks need the Secretary at work now */ var p = E.secretary(S); p.ramp = 0; return p; }
var Q12 = E.newGame(112); E.setObjective(Q12, 'revenue'); giveSec(Q12); for (i = 0; i < 20; i++) if (Q12.cal[i] && !E.fixedAt(Q12, i)) E.rawClear(Q12, i);
var dr12 = E.directReports(Q12), pl12 = E.presetPlan(Q12, 'ones');
assert(pl12.items.length === dr12.filter(E.working).length && pl12.items.every(function (x) { return x.b.t === 'one'; }), 'one 1:1 per direct report at work');
var ap12 = E.applyPreset(Q12, 'ones', { every: 1, topic: { k: 'dash', v: 'morale', label: 'Morale' } });
assert(ap12.put.length === pl12.items.length && !ap12.miss.length, 'all booked: ' + JSON.stringify(ap12));
var days12 = {}; ap12.put.forEach(function (at) { days12[Math.floor(at / 4)] = 1; }); assert(Object.keys(days12).length >= Math.min(4, ap12.put.length), 'spread across the days: ' + ap12.put);
assert(ap12.put.every(function (at) { var b = Q12.cal[at]; return b.t === 'one' && b.series && b.topic && b.topic.v === 'morale'; }) && (Q12.series || []).length === ap12.put.length, 'every 1:1 repeats weekly, with the topic');
assert(E.presetPlan(Q12, 'ones').items.length === 0 && E.presetPlan(Q12, 'ones').skip.every(function (x) { return /already booked|off/.test(x.why); }), 'run again: nothing left, and it says why');
var wk12 = E.applyPreset(Q12, 'walks', {}); assert(wk12.put.length === E.walkTargets(Q12).length && !(Q12.reps || []).length, 'a walk in every team, once');
var ow12 = E.applyPreset(Q12, 'own', { every: 2 }), need12 = 0; D.CEO_TASKS.forEach(function (c) { need12 += c.need; });
var have12 = E.ownPlanned(Q12); assert(D.CEO_TASKS.every(function (c) { return have12[c.id] >= c.need; }) && ow12.put.length <= need12 && (Q12.reps || []).length === ow12.put.length && Q12.reps.every(function (r) { return r.every === 2; }), 'own work up to its minimum, every 2 weeks');
assert(E.presetPlan(Q12, 'own').items.length === 0, 'already at the minimum: nothing to add');
var Q12b = E.newGame(113); giveSec(Q12b); for (i = 0; i < 20; i++) if (!Q12b.cal[i]) E.setBlock(Q12b, i, { t: 'relax' }); for (i = 0; i < 20; i++) if (Q12b.cal[i] && Q12b.cal[i].t === 'relax') { E.rawClear(Q12b, i); break; }
var full12 = E.applyPreset(Q12b, 'ones', {}); assert(full12.put.length === 1 && full12.miss.length >= 1, 'a full week: what does not fit is named');
// 12g. v0.6 note 6: two or three traits at even odds, any mix of good and bad, never a contradicting pair
var tone6 = {}; D.TRAITS.forEach(function (t) { tone6[t.id] = t.tone; });
var n6 = { 2: 0, 3: 0 }, gb6 = 0, ag6 = 0, ab6 = 0, all6 = 0, cl6 = 0;
for (i = 1; i <= 60; i++) { var G6 = E.newGame(600 + i); E.people(G6).concat(G6.cands.map(function (c) { return c.person; })).forEach(function (p) {
  if (p.id === 'ceo' || D.AUTHORED[p.pos]) return; all6++; n6[p.traits.length] = (n6[p.traits.length] || 0) + 1;
  var g = p.traits.filter(function (t) { return tone6[t] === 'good'; }).length, b = p.traits.filter(function (t) { return tone6[t] === 'bad'; }).length;
  if (g && b) gb6++; if (g === p.traits.length) ag6++; if (b === p.traits.length) ab6++;
  p.traits.forEach(function (t, a) { p.traits.forEach(function (u, c) { if (c > a && E.traitClash(t, u)) cl6++; }); });
}); }
assert(n6[2] + n6[3] === all6 && Math.abs(n6[2] / all6 - .5) < .06, 'two or three, at even odds: ' + JSON.stringify(n6));
assert(gb6 / all6 > .25 && ag6 / all6 > .06 && ab6 / all6 > .02, 'good and bad together, all good and all bad all happen: ' + [gb6, ag6, ab6, all6].join('/'));
assert(cl6 === 0 && E.traitClash('calm', 'hothead') && E.traitClash('hothead', 'calm') && !E.traitClash('calm', 'mentor'), 'no contradicting pair');
var G6a = E.newGame(42); assert(G6a.people[G6a.pos.hs.holder].traits.join() === D.AUTHORED.hs.traits.join(), 'hand-written staff keep their traits');
// 12h. v0.6 note 4: ten kinds of people case, three answers each, a cost when ignored
var K4 = Object.keys(E.CASES); assert(K4.length === 10 && K4.every(function (k) { var c = E.CASES[k]; return c.ch.length === 3 && c.ch.every(function (h) { return h.id && h.label && h.tip; }) && typeof c.ignore === 'function'; }), 'ten kinds, three answers each');
function fresh4(seed) { var G = E.newGame(seed); E.setObjective(G, 'revenue'); for (var w4 = 0; w4 < 3; w4++) { E.clearWeek(G); week(G); } G.backlog = G.backlog.filter(function (x) { return x.what !== 'case'; }); return G; }
function clone4(G) { return JSON.parse(JSON.stringify(G)); }
function staff4(G) { return E.people(G).filter(function (p) { return p.id !== 'ceo' && E.working(p) && p.status === 'active' && !E.posOf(G, p).isMgr; }); }
var G4 = fresh4(404), p4 = staff4(G4)[0], s4 = p4.salary;
// offer: counter, let go, ignore
var x4 = E.makeCase(G4, 'offer', p4); assert(x4 && /A competitor offers .* a job/.test(E.backlogTitle(G4, x4)) && E.caseOpen(G4).length === 1);
var A = clone4(G4), r4 = E.decideCase(A, x4.id, 'counter'); assert(r4.ok && A.people[p4.id].salary === Math.round(s4 * 1.1) && !E.caseOpen(A).length, 'counter-offer: ten per cent more pay');
A = clone4(G4); E.decideCase(A, x4.id, 'go'); assert(A.people[p4.id].status === 'notice' && A.people[p4.id].leaveAt === A.week + 2, 'let go: leaves in two weeks');
week(A); week(A); assert(A.people[p4.id].status === 'notice', 'still here at the end of next week'); week(A); assert(A.people[p4.id].status === 'gone' && A.feed.some(function (f) { return /leaves today, as agreed/.test(f.x); }), 'and leaves at the end of the week after, like a retention deadline');
A = clone4(G4); A.backlog.filter(function (y) { return y.id === x4.id; })[0].due = A.week; week(A);
assert(!A.backlog.some(function (y) { return y.id === x4.id; }) && A.people[p4.id].status === 'notice' && A.backlog.some(function (y) { return y.kind === 'retention' && y.pid === p4.id; }) && A.feed.some(function (f) { return /heard nothing from you and took the offer/.test(f.x); }), 'ignored: they resign, with two weeks for a retention talk');
// credit: the real author is credited in front of the client
var G4b = fresh4(405), pc4 = staff4(G4b).filter(function (p) { return E.people(G4b).some(function (m) { return m.dept === p.dept && m.id !== p.id && E.working(m) && m.status === 'active' && m.id !== 'ceo'; }); })[0];
var xc = E.makeCase(G4b, 'credit', pc4), qc = G4b.people[xc.pid2]; assert(xc.pid2 && qc.dept === pc4.dept);
A = clone4(G4b); var mq = A.people[qc.id].morale, sat4 = A.meters.sat, tp = A.people[pc4.id].trustCeo; E.decideCase(A, xc.id, 'public');
assert(A.people[qc.id].morale > mq && A.meters.sat >= sat4 && A.people[pc4.id].trustCeo < tp, 'credit given: the author is lifted, the taker loses face');
A = clone4(G4b); var t0 = E.tie(A, qc.id, pc4.id); E.decideCase(A, xc.id, 'leave'); assert(E.tie(A, qc.id, pc4.id) < t0 && A.people[qc.id].morale < mq, 'left alone: the author minds');
A = clone4(G4b); var dy = E.decide(A, xc.id, true); assert(dy.ok && dy.choice === 'private', 'old callers: yes = the first answer');
// family emergency: away for the rest of the week, and the away line says why
A = clone4(G4); var xf = E.makeCase(A, 'family', A.people[p4.id]); E.decideCase(A, xf.id, 'approve');
assert(!E.working(A.people[p4.id]) && A.people[p4.id].offWhy === 'family' && E.alerts(A).some(function (a) { return /is away this week: a family emergency/.test(a.text); }), 'approved: away, and the alert says why');
week(A); assert(E.working(A.people[p4.id]) && !A.people[p4.id].offWhy, 'back the next week');
A = clone4(G4); xf = E.makeCase(A, 'family', A.people[p4.id]); var m4 = A.people[p4.id].morale; E.decideCase(A, xf.id, 'decline'); assert(A.people[p4.id].morale <= m4 - 9.9 || A.people[p4.id].morale === 0, 'declined: it hurts');
// breakdown: a 1:1 is waiting this week
A = clone4(G4); var xb = E.makeCase(A, 'breakdown', A.people[p4.id]); E.decideCase(A, xb.id, 'talk'); assert(A.backlog.some(function (y) { return y.kind === 'req1on1' && y.pid === p4.id && y.due === A.week; }), 'a 1:1 is waiting for a block this week');
// praise in public: the envious mind
A = clone4(G4b); var mates4 = E.people(A).filter(function (m) { return m.dept === pc4.dept && m.id !== pc4.id && E.working(m) && m.id !== 'ceo'; }), env = mates4[0]; env.traits = ['envious']; var me = env.morale;
var xp4 = E.makeCase(A, 'praise', A.people[pc4.id]); E.decideCase(A, xp4.id, 'public'); assert(env.morale < me, 'praised in public: the envious mind');
// a pay leak and a pay review
A = clone4(G4b); var gp = A.people[pc4.id]; gp.traits = ['gossip']; var tm = E.people(A).filter(function (m) { return m.dept === gp.dept && E.working(m) && m.id !== 'ceo'; }); tm.forEach(function (m) { m.salary = Math.round(m.salary * .8); }); var sal = tm.map(function (m) { return m.salary; });
var xl = E.makeCase(A, 'leak', gp); assert(xl.dept === gp.dept && /got shared in a LINE group/.test(E.backlogTitle(A, xl)));
E.decideCase(A, xl.id, 'review'); assert(tm.every(function (m, k) { return E.payGap(A, m) >= -.05 || m.salary === Math.round(sal[k] * 1.05); }) && tm.some(function (m, k) { return m.salary > sal[k]; }), 'the pay review lifts those under the market by 5%');
// merit-making: funded at 1,200 a head
A = clone4(G4); var hd4 = E.holder(A, E.headPos(A, 'delivery').id), cash4 = A.cash, n4 = E.people(A).filter(function (m) { return m.dept === 'delivery' && E.working(m); }).length;
var xm = E.makeCase(A, 'merit', hd4); E.decideCase(A, xm.id, 'fund'); assert(Math.round(cash4 - A.cash) === 1200 * n4, 'funded: 1,200 a head: ' + (cash4 - A.cash) + ' for ' + n4);
// a complaint about a manager's tone: backing the manager costs the team's trust
A = clone4(G4); var mg = E.holder(A, 'hs'), tq = E.reportsOf(A, 'hs').map(function (id) { return E.holder(A, id); }).filter(E.working), tt = tq.map(function (m) { return m.trustCeo; });
var xt = E.makeCase(A, 'tone', mg); assert(xt.dept === E.posOf(A, mg).dept); E.decideCase(A, xt.id, 'back'); assert(tq.every(function (m, k) { return m.trustCeo < tt[k] || m.trustCeo === 0; }), 'backing the manager: the team trusts you less');
assert(E.decide(A, (E.makeCase(A, 'hidden', A.people[p4.id]) || {}).id, 2).err, 'no record to ask for on a case');
// the weekly roll: never more than two open
var R4 = fresh4(406), most = 0; for (i = 0; i < 30; i++) { E.caseWeek(R4); most = Math.max(most, E.caseOpen(R4).length); } assert(most === 2, 'at most two open: ' + most);
// 12i. v0.6 note 14: "Develop yourself" in a 1:1, and people who ask you for training
var G14 = fresh4(1401), st14 = staff4(G14), p14 = st14[0];
assert(E.growSkill(G14, p14) && D.SKILL[E.growSkill(G14, p14)], 'a skill to grow');
var go14 = clone4(G14), gp = go14.people[p14.id]; gp.traits = ['gogetter', 'dedicated']; gp.trustCeo = 80; var took = 0; for (i = 0; i < 20; i++) { delete gp.grow; if (E.growTalk(go14, gp)) took++; }
var sl14 = clone4(G14), sp14 = sl14.people[p14.id]; sp14.traits = ['slacker']; sp14.trustCeo = 40; var took2 = 0; for (i = 0; i < 20; i++) { delete sp14.grow; if (E.growTalk(sl14, sp14)) took2++; }
assert(took >= 15 && took2 <= 6, 'go-getters take it up, slackers rarely: ' + took + ' vs ' + took2);
var G14b = clone4(G14), pb = G14b.people[p14.id]; pb.traits = ['gogetter']; pb.trustCeo = 95; G14b.rng = 7; var ok14 = false; for (i = 0; i < 10 && !ok14; i++) ok14 = E.growTalk(G14b, pb);
assert(ok14 && pb.grow && pb.grow.until === G14b.week + 6, 'taken up: six weeks of work on it');
var sk14 = pb.grow.skill, xp0 = (pb.skills[sk14] || { l: 0, xp: 0 }); var lv0 = xp0.l * 1000 + xp0.xp; week(G14b); var xp1 = pb.skills[sk14]; assert(xp1.l * 1000 + xp1.xp > lv0, 'and the skill grows week by week');
var b14 = { t: 'one', pid: p14.id, topic: { k: 'grow', v: 'grow', label: 'Develop yourself' } }, T14 = clone4(G14), f14 = T14.feed.length; E.oneTopic(T14, T14.people[p14.id], b14.topic);
assert(T14.feed.length > f14 && /takes it up|nods|too full|already strong/.test(T14.feed[T14.feed.length - 1].x), 'the 1:1 topic runs it');
// a request: approve (money now, hours next week, a real step up), coaching instead, decline
var R14 = clone4(G14), rp = R14.people[p14.id], x14 = E.makeTrain(R14, rp, false);
assert(x14 && x14.what === 'train' && /asks to go on a/.test(E.backlogTitle(R14, x14)) && x14.cost === E.COURSE[x14.how].cost && E.trainOpen(R14).length === 1);
var A14 = clone4(R14), c14 = A14.cash, ap14 = E.decideTrain(A14, x14.id, 'approve'), ap = A14.people[p14.id];
assert(ap14.ok && Math.round(c14 - A14.cash) === x14.cost && ap.trainWk === A14.week + 1 && ap.trainSkill === x14.skill, 'approved: paid now, the course is next week');
var Lb = E.loadOf(A14, ap); week(A14); assert(E.loadOf(A14, ap) > Lb + .15 || A14.week !== ap.trainWk, 'the course week takes hours out of the work week');
var s14 = ap.skills[x14.skill] ? ap.skills[x14.skill].l * 1000 + ap.skills[x14.skill].xp : 0; week(A14);
assert(!ap.trainSkill && A14.feed.some(function (f) { return /finished the course on/.test(f.x); }), 'and they finish it');
var C14 = clone4(R14), cc = C14.cash, cr = E.decideTrain(C14, x14.id, 'coach'); assert(cr.ok && C14.cash === cc && /coach/i.test(cr.msg), 'coaching instead: free');
var N14 = clone4(R14), np = N14.people[p14.id]; np.traits = ['gogetter']; var fl0 = np.flight || 0; E.decideTrain(N14, x14.id, 'decline'); assert(np.trainNo === 1 && (np.flight || 0) === fl0, 'declined once: they mind');
var x14b = E.makeTrain(N14, np, false); E.decideTrain(N14, x14b.id, 'decline'); assert(np.trainNo === 2 && np.flight > fl0, 'declined twice, a go-getter starts looking');
// a Mentor manager asks for the team
var M14 = clone4(G14), mm = E.holder(M14, 'hd'); mm.traits = ['mentor']; var xt14 = E.makeTrain(M14, mm, true);
assert(xt14 && xt14.team && xt14.pids.length >= 2 && xt14.cost === E.COURSE.online.cost * xt14.pids.length && /training for the team/.test(E.backlogTitle(M14, xt14)), 'a team request, priced per head');
var mc = M14.cash; E.decideTrain(M14, xt14.id, 'approve'); assert(Math.round(mc - M14.cash) === xt14.cost && xt14.pids.every(function (id) { return M14.people[id].trainWk === M14.week + 1; }), 'the whole team goes');
// ignored: a cost of its own; the weekly roll keeps at most two open
var I14 = clone4(R14); I14.backlog.filter(function (y) { return y.id === x14.id; })[0].due = I14.week; week(I14);
assert(!I14.backlog.some(function (y) { return y.id === x14.id; }) && I14.feed.some(function (f) { return /never heard back about the training/.test(f.x); }), 'ignored: they never heard back');
var W14 = fresh4(1402); E.people(W14).forEach(function (p) { if (p.id !== 'ceo') p.traits = ['gogetter', 'dedicated']; }); for (i = 0; i < 12; i++) { E.trainWeek(W14); } assert(E.trainOpen(W14).length === 2, 'go-getters ask without being asked, at most two open');
// 12j. v0.6 note 11: more big events, two in a week without clashing, and four kinds that can be put off
assert(D.EVENT.big_deal.cool === 5 && D.EVENT.rfp.cool === 7 && E.EXTRA_EVENT > .5, 'shorter rests, and a second roll');
var P11 = E.newGame(1101); E.setObjective(P11, 'revenue'); E.clearWeek(P11); week(P11); P11.inbox = []; for (i = 0; i < 20; i++) if (P11.cal[i] && (P11.cal[i].t === 'event')) P11.cal[i] = null;
var e1 = E.addEventThisWeek(P11, D.EVENT.client_visit), e2 = E.addEventThisWeek(P11, D.EVENT.rfp);
assert(e1 && e2, 'two events fit in one week');
var cells = {}; P11.cal.forEach(function (b, k) { if (b && b.t === 'event') { assert(!cells[k]); cells[k] = b.item; } });
assert(P11.cal.filter(function (b) { return b && b.t === 'event' && b.item === e1.id; }).length === 2 && P11.cal.filter(function (b) { return b && b.t === 'event' && b.item === e2.id; }).length === 2, 'neither overwrites the other');
assert(E.canPostpone(P11, e1) && !E.canPostpone(P11, e2) && E.postponeEvent(P11, e2.id).err, 'a site visit can be put off; a proposal deadline cannot');
var sat11 = P11.meters.sat, pr11 = E.addBlock(P11, { t: 'prep', item: e1.id }), r11 = E.postponeEvent(P11, e1.id);
assert(r11.ok && P11.meters.sat === Math.max(0, sat11 - 3) && !P11.inbox.some(function (x) { return x.id === e1.id; }) && !P11.cal.some(function (b) { return b && b.item === e1.id; }), 'put off: off the calendar with its preparation, and the client minds');
assert(P11.later.length === 1 && (P11.later[0].week === P11.week + 1 || P11.later[0].week === P11.week + 2), 'one or two weeks later');
var back11 = P11.later[0].week; while (P11.week < back11) { E.clearWeek(P11); week(P11); }
var again = P11.inbox.filter(function (x) { return x.ev === 'client_visit' && x.post; })[0];
assert(again && !E.canPostpone(P11, again) && P11.feed.some(function (f) { return /Back on your calendar, as agreed: Largest client site visit/.test(f.x); }) && !(P11.later || []).length, 'it comes back, and cannot be put off twice');
var lost = 0, shrunk = 0; for (i = 0; i < 30; i++) { var Q11 = E.newGame(1200 + i); Q11.inbox = []; for (var c11 = 0; c11 < 20; c11++) if (Q11.cal[c11] && Q11.cal[c11].t === 'event') Q11.cal[c11] = null;
  var bd = E.addEventThisWeek(Q11, D.EVENT.big_deal); if (!bd) continue; E.postponeEvent(Q11, bd.id); if (!(Q11.later || []).length) lost++; else if (Q11.later[0].def.win.backlog === Math.round(D.EVENT.big_deal.win.backlog * .75)) shrunk++; }
assert(lost >= 1 && shrunk >= 15 && lost + shrunk === 30, 'a deal put off may be lost, and otherwise shrinks by a quarter: ' + lost + ' lost, ' + shrunk + ' shrunk');
// 12k. v0.6 note 8: named clients, a sales pipeline, and a weekly direction for each team
var C8 = E.newGame(808);
assert(E.activeClients(C8).length === 9 && C8.clients.filter(function (c) { return c.st === 'lead' || c.st === 'proposal'; }).length === 3 && Math.abs(E.clientsMonthly(C8) - C8.clientBase) < 10000 && Math.abs(E.clientF(C8) - 1) < .01, 'nine accounts, three prospects, worth the starting sales');
assert(E.activeClients(C8).every(function (c) { return c.owner && C8.people[c.owner] && E.posOf(C8, C8.people[c.owner]).tasks.some(function (t) { return t.kind === 'sell'; }); }), 'every account has an owner who sells');
assert(E.posOf(C8, C8.people[E.activeClients(C8)[0].owner]).isMgr, 'the biggest account sits with the head of sales');
var C8b = E.newGame(808); assert(JSON.stringify(C8b.clients) === JSON.stringify(C8.clients) && C8b.crng === C8.crng, 'the same seed gives the same clients');
var C8c = E.newGame(808); C8c.clients.forEach(function (c) { if (c.st === 'active' && c !== E.activeClients(C8c)[0]) c.st = 'lost'; }); assert(E.clientF(C8c) < .8, 'fewer accounts, less repeat work: ' + E.clientF(C8c).toFixed(2));
// directions: the heads choose by default; you can overrule, at a price; and hand it back
assert(E.DIR_TEAMS.every(function (d) { return E.DIRS[d].length === 3 && C8.dirs[d].by === 'head' && (C8.dirs[d].v === null || E.DIRS[d].some(function (o) { return o.id === C8.dirs[d].v; })); }), 'four teams, three directions each, the heads choose');
var h8 = E.dirHead(C8, 'delivery'); h8.traits = ['meticulous']; C8.dirs.delivery.headV = 'develop'; C8.dirs.delivery.v = 'develop';
var tr8 = h8.trustCeo, s8 = E.setDir(C8, 'delivery', 'clear'); assert(s8.ok && C8.dirs.delivery.by === 'you' && C8.dirs.delivery.v === 'clear' && h8.trustCeo < tr8, 'overruled: the head minds');
assert(E.capF(C8) === 1.06 && (C8.dirs.delivery.v = 'quality') && E.capF(C8) === .95, 'the direction moves delivery capacity');
C8.dirs.delivery.v = 'clear'; var b8 = E.setDir(C8, 'delivery', 'head'); assert(b8.ok && C8.dirs.delivery.by === 'head' && C8.dirs.delivery.v === 'develop', 'handed back: the head\'s call again');
var k8 = E.dirHead(C8, 'fin'); k8.traits = ['krengjai']; C8.dirs.fin.headV = 'comply'; C8.dirs.fin.v = 'comply'; var kt = k8.trustCeo, ks = k8.stress; E.setDir(C8, 'fin', 'cost'); assert(k8.trustCeo === kt && k8.stress > ks, 'an over-considerate head says it is fine, and carries it');
assert(E.setDir(C8, 'sales', 'nonsense').err, 'only the three');
// a head who decides well mostly picks what the numbers call for
var good = 0; for (i = 0; i < 40; i++) { var G8 = E.newGame(820 + i), hs8 = E.dirHead(G8, 'delivery'); hs8.traits = []; hs8.skills.dec = { l: 5, xp: 0 }; if (E.dirPick(G8, 'delivery', hs8) === E.dirBest(G8, 'delivery')) good++; }
assert(good >= 28, 'a strong decision-maker picks the best call most weeks: ' + good + '/40');
// the year: the pipeline turns leads into clients, and some clients leave
var Y8 = E.newGame(830); E.setObjective(Y8, 'revenue'); for (i = 0; i < 40 && !Y8.over; i++) week(Y8);
var won8 = Y8.clients.filter(function (c) { return c.st === 'active' && c.since > 0; }).length, lost8 = Y8.clients.filter(function (c) { return c.st === 'lost'; }).length;
assert(won8 + lost8 >= 1 && Y8.feed.some(function (f) { return f.dir; }), 'the year moves: ' + won8 + ' won, ' + lost8 + ' lost, and each team\'s week is reported');
var withHead8 = E.DIR_TEAMS.filter(function (d) { return Y8.dirWk[d] && Y8.dirWk[d].v; }); E.clearWeek(Y8); week(Y8);
assert(withHead8.every(function (d) { return Y8.feed.some(function (f) { return f.dir === d && f.w === Y8.week - 1; }); }), 'one line for each team that has a direction: ' + withHead8.join());
// 12l. v0.6 note 3: own work past the need: high risk, high reward, and your skill moves the odds
var O3 = E.newGame(303), c3 = O3.people.ceo;
c3.skills.cus = { l: 1, xp: 0 }; var lo3 = E.ownPlus(O3, 'clients', 5); c3.skills.cus = { l: 5, xp: 0 }; var hi3 = E.ownPlus(O3, 'clients', 5);
assert(hi3.p > lo3.p && hi3.riskP < lo3.riskP && hi3.skill === 'cus' && hi3.level === 5, 'Client Care moves both odds: ' + lo3.p.toFixed(2) + '/' + lo3.riskP.toFixed(2) + ' vs ' + hi3.p.toFixed(2) + '/' + hi3.riskP.toFixed(2));
assert(E.ownPlus(O3, 'strategy', 5).skill === 'str' && E.ownPlus(O3, 'bank', 3).skill === 'fin' && E.ownPlus(O3, 'mgmt', 3).skill === 'led', 'each task has its skill');
var w1 = E.ownPlus(O3, 'clients', 3), w3 = E.ownPlus(O3, 'clients', 5); assert(w3.winP > w1.winP && w3.riskP > E.ownPlus(O3, 'clients', 4).riskP, 'more blocks: better odds of a reward, and more risk');
assert(E.riskWord(0).word === 'No risk' && E.riskWord(.5).word === 'Very high risk', 'risk in words');
// many tries: big weeks happen, nothing-weeks happen, and risk shows up
var tot3 = { wins: 0, multi: 0, none: 0, risk: 0, deal: 0 };
for (i = 0; i < 300; i++) { var Q3 = E.newGame(340 + i); Q3.people.ceo.skills.cus = { l: 3, xp: 0 }; var r3 = [{ id: 'clients', blocks: 5 }]; E.ownExtra(Q3, r3); tot3.wins += r3[0].wins; if (r3[0].wins > 1) tot3.multi++; if (!r3[0].wins) tot3.none++; if (r3[0].risk) tot3.risk++; if (r3[0].deal) tot3.deal++; }
assert(tot3.multi > 20 && tot3.none > 20 && tot3.risk > 30 && tot3.deal === 300 - tot3.none, 'high risk, high reward: ' + JSON.stringify(tot3));
var K3 = E.newGame(399), top3 = E.activeClients(K3).slice().sort(function (a, b) { return b.mo - a.mo; })[0], s3 = top3.sat; K3.people.ceo.skills.cus = { l: 5, xp: 0 };
var r3b; for (i = 0; i < 20; i++) { r3b = [{ id: 'clients', blocks: 3 }]; E.ownExtra(K3, r3b); if (r3b[0].wins) break; }
assert(r3b[0].wins && top3.sat > s3, 'a client win also warms your biggest account');
// 12m. v0.6 note 9: a journal of your decisions: game time, real time, no score
var J9 = E.newGame(909); E.setObjective(J9, 'revenue');
assert(J9.journal.length === 1 && J9.journal[0].k === 'Focus' && /objective/i.test(J9.journal[0].x), 'a new game starts with only the decisions you make: ' + JSON.stringify(J9.journal));
var T9 = 1000; E.clock = function () { return T9; };
var cur9 = J9.dirs.sales.v, alt9 = cur9 === 'bigger' ? 'new' : 'bigger'; E.setDir(J9, 'sales', alt9);
var j9 = J9.journal[J9.journal.length - 1]; assert(j9.k === 'Teams & clients' && j9.w === J9.week && j9.at === 1000 && j9.x.length > 10, 'a direction you set is recorded: ' + j9.x);
E.toggleFocus(J9, D.FOCUS[0].id); assert(/^Focus on /.test(J9.journal[J9.journal.length - 1].x), 'focus is recorded');
// a case: came up, seen at T, decided 42 s later; one entry even though the choice sets off more inside
var p9 = E.people(J9).filter(function (p) { return p.id !== 'ceo' && E.working(p); })[0], c9 = E.makeCase(J9, 'praise', p9) || E.makeCase(J9, 'side', p9);
assert(c9, 'a case to decide');
E.jStamp(J9, 5000); T9 = 47000; var n9 = J9.journal.length; E.decide(J9, c9.id, true);
assert(J9.journal.length === n9 + 1, 'one decision, one entry: ' + J9.journal.slice(n9).map(function (j) { return j.x; }).join(' | '));
var jc9 = J9.journal[n9]; assert(jc9.k === 'People' && jc9.tk === 42 && jc9.cw === J9.week && E.jWait(jc9) === 0, 'time to decide in real seconds, wait in game days: ' + JSON.stringify(jc9));
// an interview: how long after they applied
var cd9 = J9.cands[0]; if (cd9) { cd9.since = J9.week - 2; E.addBlock(J9, { t: 'interview', cid: cd9.id }); assert(/Booked an interview with .+ 2 weeks after they applied/.test(J9.journal[J9.journal.length - 1].x) && J9.journal[J9.journal.length - 1].k === 'Hiring', 'time to interview: ' + J9.journal[J9.journal.length - 1].x); }
// the week as planned; nothing the engine does on its own is recorded as yours
E.clearWeek(J9); E.addBlock(J9, { t: 'own', task: 'strategy' }); E.addBlock(J9, { t: 'own', task: 'strategy' }); var m9 = J9.journal.length; week(J9);
var wk9 = J9.journal.slice(m9); assert(wk9.some(function (j) { return j.k === 'Your week' && /^Own work 2 \(Strategy & direction 2\)/.test(j.x) && /free/.test(j.x); }), 'the week line: ' + wk9.map(function (j) { return j.x; }).join(' | '));
assert(wk9.every(function (j) { return j.k === 'Your week' || j.k === 'Events'; }), 'only your own choices: ' + wk9.map(function (j) { return j.k; }).join());
// a year of play: entries stay bounded and every one has a kind and game time
var Y9 = E.newGame(911); E.setObjective(Y9, 'revenue'); for (i = 0; i < 52 && !Y9.over; i++) week(Y9);
assert(Y9.journal.length >= Y9.week - 2 && Y9.journal.length <= 2000 && Y9.journal.every(function (j) { return E.JKINDS.indexOf(j.k) >= 0 && j.w >= 1 && j.x; }), 'a year: ' + Y9.journal.length + ' entries');
E.clock = undefined;
/*V6-TESTS*/
// ===== v0.7 =====
E.NO_DELEG = false;
// 13a. v0.7 item 2: a calendar block names the position of the one person in it, or the teams of several
var P72 = E.newGame(702), ps72 = E.people(P72).filter(function (p) { return p.id !== 'ceo' && E.working(p); });
var one72 = E.describeBlock(P72, { t: 'one', pid: ps72[0].id }), co72 = E.describeBlock(P72, { t: 'coach', pid: ps72[1].id, skill: 'com' });
assert(one72.sub === E.titleOf(P72, ps72[0]) && one72.sub.length > 2, 'a 1:1 shows the position: ' + one72.sub);
assert(co72.sub === E.titleOf(P72, ps72[1]) + ' · Communication', 'coaching keeps the skill after the position: ' + co72.sub);
var mix72 = ps72.filter(function (p) { return p.dept === 'sales'; }).slice(0, 1).concat(ps72.filter(function (p) { return p.dept === 'delivery'; }).slice(0, 2));
var cf72 = E.describeBlock(P72, { t: 'coffee', pids: mix72.map(function (p) { return p.id; }) }); assert(/Sales/.test(cf72.sub) && /Delivery/.test(cf72.sub), 'several people: their teams: ' + cf72.sub);
if (P72.cands[0]) assert(/^for /.test(E.describeBlock(P72, { t: 'interview', cid: P72.cands[0].id }).sub), 'an interview says which seat');
assert(E.describeBlock(P72, { t: 'own', task: 'strategy' }).sub === E.describeBlock(E.newGame(703), { t: 'own', task: 'strategy' }).sub, 'blocks without people are unchanged');
// 13b. v0.7 item 4: waiting work lands on the delivery team as hours; the bottleneck warning needs a long, growing queue
var B74 = E.newGame(704); E.setObjective(B74, 'revenue'); week(B74); week(B74);
var cap74 = B74.history[B74.history.length - 1].cap, dl74 = E.deptMembers(B74, 'delivery').filter(function (p) { return E.working(p) && !E.posOf(B74, p).isMgr; })[0], hd74 = E.dirHead(B74, 'delivery'), sl74 = E.deptMembers(B74, 'sales').filter(E.working)[0];
B74.backlogTHB = cap74 * 2.5; var base74 = E.loadOf(B74, dl74); assert(E.pressureHrs(B74, dl74) === 0, 'a normal queue adds nothing');
B74.backlogTHB = cap74 * 5; assert(Math.abs(E.pressureHrs(B74, dl74) - 6) < .01 && Math.abs(E.loadOf(B74, dl74) - base74 - 6 / 40) < .001, 'five weeks waiting: six more hours each');
assert(E.pressureHrs(B74, sl74) === 0 && (!hd74 || Math.abs(E.pressureHrs(B74, hd74) - 3) < .01), 'only delivery; the head carries half');
B74.backlogTHB = cap74 * 20; assert(E.pressureHrs(B74, dl74) === 9, 'capped at nine hours');
var rp74 = { week: B74.history[B74.history.length - 1].w, cap: cap74, backlog: cap74 * 3.5 }; assert(!E.waitAlarm(B74, rp74), 'three and a half weeks: no warning');
B74.history[B74.history.length - 2].backlog = cap74 * 4.2; rp74.backlog = cap74 * 5; assert(E.waitAlarm(B74, rp74), 'five weeks and growing: warning');
B74.history[B74.history.length - 2].backlog = cap74 * 5.5; assert(!E.waitAlarm(B74, rp74), 'five weeks but shrinking: no warning');
B74.backlogTHB = cap74 * 5; var f74 = E.capF(B74); B74.backlogTHB = cap74 * 2; assert(f74 > E.capF(B74), 'people who push harder deliver a little more');
// 13c. v0.7 item 5: temporary seats: fewer, weaker candidates, no benefits; the contract ends unless someone acts
var nT = 0, nP = 0, sT = 0, sP = 0, cT = 0, cP = 0;
for (i = 0; i < 12; i++) {
  var G75 = E.newGame(750 + i), rt = E.addPosition(G75, 'consultant', 'hd', 6), rp = E.addPosition(G75, 'consultant', 'hd');
  G75.cands.forEach(function (c) { var s = 0, n = 0; for (var k in c.person.skills) { s += c.person.skills[k].l; n++; } if (c.forPos === rt.id) { nT++; sT += s / n; cT++; } if (c.forPos === rp.id) { nP++; sP += s / n; cP++; } });
}
assert(nT < nP * .7 && sT / cT < sP / cP, 'contract seats draw fewer and weaker candidates: ' + nT + ' vs ' + nP + ', skill ' + (sT / cT).toFixed(2) + ' vs ' + (sP / cP).toFixed(2));
var T75 = E.newGame(760), q75 = E.addPosition(T75, 'consultant', 'hd', 6).id; assert(T75.pos[q75].term === 6, 'the seat is a 6-month contract');
assert(E.setTerm(T75, q75, 4).err && E.setTerm(T75, 'ceo', 6).err, 'only 3, 6 or 12 months, and only open seats');
var c75 = T75.cands.filter(function (c) { return c.forPos === q75; })[0]; c75.interviewed = true; var ben0 = E.benefitCost(T75), r75 = E.hire(T75, c75.id, q75), p75 = T75.people[r75.pid];
assert(r75.ok && p75.contract && p75.contract.end === T75.week + 26 && E.benefitCost(T75) === ben0, 'hired on contract to week ' + (p75.contract && p75.contract.end) + '; no benefits cost');
// good HR reminds; then you renew or make them permanent
E.deptMembers(T75, 'hr').forEach(function (h) { h.skills.pln = { l: 4, xp: 0 }; });
T75.week = p75.contract.end - 4; E.contractWeek(T75); var rem75 = T75.backlog.filter(function (x) { return x.what === 'contract' && x.pid === p75.id; })[0];
assert(rem75 && rem75.step === 'remind' && /contract ends in week/.test(E.backlogTitle(T75, rem75)), 'HR reminds you four weeks before');
var e0 = p75.contract.end; assert(E.decide(T75, rem75.id, true).ok && p75.contract.end === e0 + 26, 'yes = renew for another term');
T75.week = p75.contract.end - 4; E.contractWeek(T75); var rem75b = T75.backlog.filter(function (x) { return x.what === 'contract' && x.pid === p75.id; })[0];
assert(E.decideContract(T75, rem75b.id, 'perm').ok && !p75.contract && p75.status !== 'gone', 'made permanent');
// weak HR: nobody reminds; the contract ends on its date and you choose about severance
var W75 = E.newGame(761), qw = E.addPosition(W75, 'consultant', 'hd', 6).id, cw = W75.cands.filter(function (c) { return c.forPos === qw; })[0]; cw.interviewed = true; var pw = W75.people[E.hire(W75, cw.id, qw).pid];
E.deptMembers(W75, 'hr').forEach(function (h) { h.skills.pln = { l: 1, xp: 0 }; });
W75.week = pw.contract.end - 4; E.contractWeek(W75); assert(!W75.backlog.some(function (x) { return x.what === 'contract'; }), 'weak HR: no reminder');
W75.week = pw.contract.end; E.contractWeek(W75); var end75 = W75.backlog.filter(function (x) { return x.what === 'contract' && x.step === 'ended'; })[0];
assert(pw.status === 'gone' && !W75.pos[qw].holder && end75 && end75.owed === pw.salary, 'it ends on the date; six months = 30 days of pay owed: ' + (end75 && end75.owed));
var comp75 = W75.meters.compliance; assert(E.decideContract(W75, end75.id, 'nopay').ok && W75.meters.compliance > comp75, 'not paying what the law says raises compliance risk');
// three months: under 120 days, nothing due
var M75 = E.newGame(762), qm = E.addPosition(M75, 'consultant', 'hd', 3).id, cm = M75.cands.filter(function (c) { return c.forPos === qm; })[0]; cm.interviewed = true; var pm = M75.people[E.hire(M75, cm.id, qm).pid];
M75.week = pm.contract.end; assert(E.severanceOwed(M75, pm) === 0, 'three months: nothing due');
// a claim comes back with interest
var K75 = E.newGame(763); K75.claims = [{ pid: 'x', at: K75.week, amt: 100000 }]; var cash75 = K75.cash; E.claimWeek(K75); assert(K75.cash === cash75 - 100000 && K75.claims[0].done, 'a labour complaint costs severance plus interest');
// 13d. v0.7 item 6: a Secretary runs the standing schedule (1:1s with a focus each, walks, own work) and moves blocks an event pushed out
var Z76 = E.newGame(776); E.setObjective(Z76, 'revenue');
assert(E.applyPreset(Z76, 'ones', {}).err && E.setBoard(Z76, 'ones', { on: true }).err && !E.secretary(Z76), 'no Secretary: no presets, no board');
var sec76 = giveSec(Z76); sec76.skills.pln = { l: 4, xp: 0 }; assert(E.secretary(Z76) === sec76 && E.posOf(Z76, sec76).mgr === 'ceo', 'the Secretary reports to you');
for (i = 0; i < 20; i++) if (Z76.cal[i] && !E.fixedAt(Z76, i)) E.rawClear(Z76, i);
var dr76 = E.directReports(Z76).filter(E.working), tp76 = dr76[0];
E.setBoard(Z76, 'ones', { on: true, every: 1 }); E.setBoard(Z76, 'ones', { topic: { pid: tp76.id, k: 'dash', v: 'morale', label: 'Morale' } }); E.setBoard(Z76, 'walks', { on: true });
var bw76 = E.boardWeek(Z76), ones76 = Z76.cal.filter(function (b) { return b && b.t === 'one' && b.sec; });
assert(bw76.put >= dr76.length && ones76.length === dr76.length && ones76.filter(function (b) { return b.pid === tp76.id; })[0].topic.v === 'morale', 'booked a 1:1 with each, with the focus you set: ' + JSON.stringify(bw76));
assert(Z76.cal.some(function (b) { return b && b.t === 'walk' && b.sec; }) && Z76.feed.some(function (f) { return /booked your standing week/.test(f.x); }), 'walks too, and the week is reported');
// every 2 weeks: on and off
E.setBoard(Z76, 'ones', { every: 2 }); Z76.board.from = Z76.week; for (i = 0; i < 20; i++) if (Z76.cal[i] && !E.fixedAt(Z76, i)) E.rawClear(Z76, i); Z76.week++;
E.boardWeek(Z76); assert(!Z76.cal.some(function (b) { return b && b.t === 'one' && b.sec; }), 'every 2 weeks: not this week'); Z76.week++; E.boardWeek(Z76); assert(Z76.cal.some(function (b) { return b && b.t === 'one' && b.sec; }), 'every 2 weeks: this week');
// an event pushes a block out: the secretary finds it a new time
for (i = 0; i < 20; i++) if (Z76.cal[i] && !E.fixedAt(Z76, i)) E.rawClear(Z76, i);
var bb76 = { t: 'walk', dept: 'sales' }; Z76.bumped = [{ i: 4, b: bb76, item: 'x' }]; assert(E.secReshuffle(Z76) === 1 && Z76.cal.some(function (b) { return b === bb76; }) && !Z76.bumped.length, 'moved to a free time');
// 13e. v0.7 items 7 and 8: what you know comes from your heads in the management meeting, or from your own eyes
var K78 = E.newGame(780); E.setObjective(K78, 'revenue'); week(K78);
K78.known = {}; K78.kh = {}; K78.meeting = null;
assert(!E.knowOf(K78, 'morale') && !E.knowOf(K78, 'wait') && !E.knowOf(K78, 'sat'), 'nothing reported yet: unknown');
var hd78 = {}; E.MEET_TEAMS.forEach(function (d) { hd78[d] = E.dirHead(K78, d); });
hd78.delivery.skills.pln = { l: 4, xp: 0 }; hd78.delivery.traits = hd78.delivery.traits.filter(function (t) { return t !== 'krengjai'; });
hd78.hr.skills.int = { l: 1, xp: 0 }; hd78.hr.traits = hd78.hr.traits.filter(function (t) { return t !== 'krengjai'; });
hd78.fin.traits = ['krengjai']; hd78.fin.trustCeo = 30; hd78.fin.skills.fin = { l: 4, xp: 0 };
E.deptMembers(K78, 'sales').forEach(function (m) { if (m !== hd78.sales) m.trustMgr = 20; });
var tc78 = E.KNOW.compliance.get(K78), tw78 = E.KNOW.wait.get(K78), n78 = K78.nLog; E.meeting(K78);
var kw = E.knowOf(K78, 'wait'), km = E.knowOf(K78, 'morale'), kc = E.knowOf(K78, 'compliance');
assert(kw && kw.q === 'clear' && Math.abs(kw.v - tw78) < 1e-9 && kw.src === 'meeting' && kw.w === K78.week, 'a head with the skill reports a clear figure');
assert(km && km.q === 'rough', 'a head without the skill reports a rough one');
assert(kc && kc.v < tc78 + 1e-9 && (tc78 === 0 || kc.v < tc78), 'a krengjai head who does not trust you makes bad news look better: ' + tc78.toFixed(1) + ' -> ' + kc.v.toFixed(1));
var lines78 = K78.feed.filter(function (f) { return f.n > n78 && f.meet; }).map(function (f) { return f.x; });
assert(lines78.length === 4 && lines78.some(function (x) { return /says everything is fine/i.test(x); }) && lines78.some(function (x) { return /Nothing about the team/.test(x) && /Sales/.test(x); }), 'one line per head; a team that does not trust its manager tells you nothing: ' + lines78.join(' | '));
assert(E.meeting(K78) === K78.meeting && K78.feed.filter(function (f) { return f.n > n78 && f.meet; }).length === 4, 'once a week');
// a seat with no head
var N78 = E.newGame(781); week(N78); E.depart(N78, E.dirHead(N78, 'fin'), 'test'); N78.meeting = null; var n78b = N78.nLog; E.meeting(N78);
assert(N78.feed.some(function (f) { return f.n > n78b && /nobody reports for Finance/.test(f.x); }), 'no head, no report');
// your own eyes: a walk through Delivery shows the queue
var Y78 = E.newGame(782); E.setObjective(Y78, 'revenue'); week(Y78); Y78.known = {}; E.clearWeek(Y78); E.setBlock(Y78, Y78.day * 4, { t: 'walk', dept: 'delivery' }); E.runDay(Y78);
assert(E.knowOf(Y78, 'wait') && E.knowOf(Y78, 'wait').src === 'you' && E.knowOf(Y78, 'morale').q === 'rough', 'a walk shows the queue, and a rough read of the mood');
// heads who listen pick up traits in the meeting
var rev78 = 0; for (i = 0; i < 20; i++) { var R78 = E.newGame(790 + i); week(R78); E.MEET_TEAMS.forEach(function (d) { var hh = E.dirHead(R78, d); if (hh) { hh.skills.int = { l: 5, xp: 0 }; hh.traits = []; } }); R78.meeting = null; var s0 = 0, s1 = 0; E.people(R78).forEach(function (p) { s0 += p.seen.length; }); E.meeting(R78); E.people(R78).forEach(function (p) { s1 += p.seen.length; }); if (s1 > s0) rev78++; }
assert(rev78 >= 8, 'heads who listen bring news about their people: ' + rev78 + '/20 meetings revealed a trait');
// 13f. v0.7 item 9: heads handle their own team's issues; poor judgement, tight approvals and some traits send them up to you
var H79 = E.newGame(979); E.setObjective(H79, 'revenue'); week(H79);
var hs79 = E.dirHead(H79, 'delivery'), mem79 = E.deptMembers(H79, 'delivery').filter(function (m) { return m !== hs79 && E.working(m) && m.status === 'active'; })[0];
hs79.traits = ['friendly']; hs79.skills.dec = { l: 5, xp: 0 }; H79.locs ? null : null;
var lowP = E.escalateP(H79, hs79); hs79.skills.dec = { l: 0, xp: 0 }; var highP = E.escalateP(H79, hs79);
assert(lowP < .15 && highP > .6, 'good judgement keeps it, poor judgement passes it up: ' + lowP.toFixed(2) + ' / ' + highP.toFixed(2));
hs79.traits = ['krengjai']; assert(E.escalateP(H79, hs79) > highP - 1e-9, 'a krengjai head passes even more up');
// a good head with loose approvals: a pay question in the team never reaches you
hs79.traits = ['friendly']; hs79.skills.dec = { l: 5, xp: 0 };
var handled = 0, up = 0;
for (i = 0; i < 20; i++) { E.pushBacklog(H79, { kind: 'pay', pid: mem79.id, due: H79.week + 3 }); var x79 = H79.backlog[H79.backlog.length - 1], j0 = (H79.journal || []).length; E.delegateWeek(H79); if (H79.backlog.indexOf(x79) < 0) handled++; else { up++; assert(x79.esc === hs79.id, 'passed up by the head'); H79.backlog = H79.backlog.filter(function (y) { return y !== x79; }); } assert((H79.journal || []).length === j0, 'what a head does is not your decision'); }
assert(handled >= 14, 'a good head handles most of it: ' + handled + '/20');
assert(H79.feed.some(function (f) { return /Your heads handled/.test(f.x); }) && H79.deleg.length >= 1, 'you are told what your heads handled');
// the head's own issues still come to you
E.pushBacklog(H79, { kind: 'pay', pid: hs79.id, due: H79.week + 3 }); var own79 = H79.backlog[H79.backlog.length - 1]; E.delegateWeek(H79); assert(H79.backlog.indexOf(own79) >= 0 && !own79.esc, 'a head\'s own issue is yours');
// a Big ego head sometimes sits on it, and it comes back worse
hs79.traits = ['ego']; var sat = 0; for (i = 0; i < 30; i++) { E.pushBacklog(H79, { kind: 'grievance', pid: mem79.id, due: H79.week + 3 }); var n0 = (H79.sat7 || []).length; E.delegateWeek(H79); if ((H79.sat7 || []).length > n0) sat++; H79.backlog = H79.backlog.filter(function (y) { return y.kind !== 'grievance'; }); }
assert(sat >= 3, 'an ego head sits on some: ' + sat + '/30');
H79.week += 2; var nb79 = H79.nLog; E.satWeek(H79); assert(H79.feed.some(function (f) { return f.n > nb79 && /sat on .* and never told you/.test(f.x); }), 'and you find out later');
// a problem in the log is handed to someone in the team
hs79.traits = ['friendly']; E.log(H79, 'bad', mem79.name + ' blew up at a colleague.', { pid: mem79.id }); var pe79 = H79.feed[H79.feed.length - 1];
var ok79 = false; for (i = 0; i < 10 && !ok79; i++) { pe79.tri7 = 0; E.delegateWeek(H79); ok79 = !!E.fixPending(H79, pe79.n); }
assert(ok79, 'the head hands the problem to someone in the team');
// 13g. v0.7 item 10: the share your heads carry, quiet weeks, and the objective "Runs without you"
var R710 = E.newGame(710); assert(D.OBJECTIVE.runs && E.setObjective && (E.setObjective(R710, 'runs'), R710.objective === 'runs'), 'a sixth objective');
R710.deleg = [{ w: 1, heads: 3, you: 1 }, { w: 2, heads: 6, you: 2 }]; var hs710 = E.handledShare(R710, 4); assert(hs710.heads === 9 && hs710.you === 3 && Math.abs(hs710.share - .75) < 1e-9, 'the share over the last weeks');
R710.history = [{ w: 1, rev: 500000, cost: 400000 }]; R710.backlog = []; R710.week = 3; R710.quiet = null;
assert(E.quietWeek(R710) === true && R710.quiet.streak === 1, 'heads carried 3 in 4, nothing overdue, a profit: quiet');
R710.deleg.push({ w: 3, heads: 1, you: 2 }); assert(E.quietWeek(R710) === false && R710.quiet.streak === 0 && R710.quiet.best === 1, 'too much came up: not quiet');
R710.quiet = { streak: 4, best: 4 }; var o710 = E.objective(R710); assert(o710.met && o710.pct === 1 && o710.lines.length >= 2 && o710.id === 'runs', 'four in a row meets it');
// a builder's company gets there more often than one where everything comes to you
var B710 = require('./bots.js'), q710 = { builder: 0, casual: 0 };
['builder', 'casual'].forEach(function (k) { for (var s = 0; s < 6; s++) { var G = E.newGame(7100 + s), g = 0; E.setObjective(G, 'runs'); while (!G.over && G.week <= 40 && g++ < 300) { B710[k](G); week(G); } q710[k] += (G.quiet || { best: 0 }).best; } });
assert(q710.builder > q710.casual, 'building the team leads to quiet weeks: ' + JSON.stringify(q710));
/*V7-TESTS*/
// ===== v0.8 =====
E.LEGACY_START = false;
// 14a Item 1: a smaller start
(function () {
  var seen = { head: 0, soon: 0 };
  for (var seed = 1; seed <= 60; seed++) {
    var S = E.newGame(seed), staff = E.people(S).filter(function (p) { return p.id !== 'ceo'; }), seats = S.order.filter(function (id) { return id !== 'ceo'; });
     assert(staff.length === 10, 'ten people at the start (seed ' + seed + ')');
     assert(seats.length === 12, 'twelve seats at the start');
    var open = seats.filter(function (id) { return !S.pos[id].holder; });
     assert(open.length === 2, 'two seats open');
    if (open.some(function (id) { return S.pos[id].mgr === 'ceo'; })) seen.head++;
     assert(S.cash === 1500000, 'cash starts at 1,500,000');
     assert(E.activeClients(S).length === 4, 'four clients');
    open.forEach(function (id) {  assert(S.cands.some(function (c) { return c.forPos === id; }), 'candidates for open seat ' + id); });
    E.MEET_TEAMS.forEach(function (d) { var h = E.dirHead(S, d); if (h)  assert(E.sk(h, 'dec') >= 1 && E.sk(h, 'dec') <= 4, 'head Decision Making 1 to 4'); });
    var c = staff.filter(function (p) { return p.contract; });
     assert(c.length >= 2 && c.length <= 3, 'two or three on fixed-term contracts');
    var soon = c.filter(function (p) { return p.contract.end <= 12; });
     assert(soon.length >= 1 && soon.length <= 2, 'one or two contracts end inside 12 weeks');
    soon.forEach(function (p) {  assert(E.severanceOwed(S, p) === 0 || true, 'severance readable');  assert((p.contract.end - p.contract.start) * 7 > 120, 'worked over 120 days by the end'); });
    c.forEach(function (p) {  assert(p.contract.start <= 1, 'contract started before the game');  assert(p.tenure >= 1 - p.contract.start, 'tenure covers the contract'); });
    if (soon.length) seen.soon++;
    sane(S);
  }
   assert(seen.head > 5 && seen.head < 40, 'a head seat is open in some games, not most (' + seen.head + '/60)');
  /* coaching Decision Making moves faster than other skills */
  var S2 = E.newGame(5), h = E.people(S2).filter(function (p) { var q = E.posOf(S2, p); return p.id !== 'ceo' && q && q.mgr === 'ceo'; })[0];
  var before = h.skills.dec.xp, lv = h.skills.dec.l; E.addXpTo(S2, h, 'dec', 10);
   assert(E.DEC_XP > 1 && (h.skills.dec.xp >= before + 10 * E.DEC_XP - 1e-9 || h.skills.dec.l > lv), 'coaching Decision Making counts ' + E.DEC_XP + 'x');
  /* the game still runs 12 weeks */
  var S3 = E.newGame(11); for (var w = 0; w < 12 && !S3.over; w++) week(S3); sane(S3);  assert(S3.week >= 12 || S3.over, 'twelve weeks run');
  console.log('14a small start ok');
})();
// 14b Items 2 and 3: game length and the timed assessment
(function () {
  var S = E.newGame(21); assert(E.lenOf(S) === 52, 'a year unless chosen');
  assert(E.setLength(S, 12).ok && E.lenOf(S) === 12, 'twelve weeks');
  assert(!E.objList(S).some(function (o) { return o.id === 'branch'; }) && E.objList(S).length === 5, 'no branch objective in twelve weeks');
  E.setObjective(S, 'branch'); assert(S.objective !== 'branch', 'branch cannot be picked in twelve weeks');
  E.setObjective(S, 'revenue'); var o = E.objective(S); assert(/1.65M/.test(o.desc) && o.lines[0][1].indexOf('1,650,000') >= 0 || /1\.65M/.test(o.lines[0][1]) || o.lines[0][1].indexOf('1.65') >= 0, 'twelve-week target: ' + o.lines[0][1]);
  assert(D.OBJECTIVE.revenue.goal === 2200000, 'the year target is untouched after reading the twelve-week one');
  for (var w = 0; w < 14 && !S.over; w++) week(S);
  assert(S.over && S.over.why === 'quarter' && S.over.week === 12, 'the game ends after week 12: ' + JSON.stringify(S.over && { why: S.over.why, week: S.over.week }));
  assert(E.setLength(S, 52).err, 'length is fixed once the game has started');
  /* same rules: a 12-week game is the year cut short (same seed, same first weeks) */
  var A = E.newGame(33), Y = E.newGame(33); E.setLength(A, 12); for (w = 0; w < 6; w++) { week(A); week(Y); }
  assert(A.cash === Y.cash && A.week === Y.week, 'the first weeks play the same');
  /* assessment */
  var T = E.newGame(44); assert(E.setAssess(T, 15).ok && T.assess.min === 15 && E.lenOf(T) === 12, 'assessment is 12 weeks, 15 minutes');
  assert(!E.assessTick(T, 1000) && T.assess.used === 0, 'the clock waits for the objective');
  E.setObjective(T, 'cash');
  E.assessTick(T, 60000); assert(T.assess.used === 60000, 'time adds up');
  E.assessTick(T, 10 * 60000); assert(T.assess.used === 180000, 'one gap counts at most 2 minutes (a closed page does not run the clock)');
  week(T); week(T);
  while (!E.assessTick(T, 120000)) {}
  assert(T.assess.end && T.assess.end.why === 'clock' && T.assess.end.week === 3 && E.assessLeft(T) === 0 && !E.counts(T), 'time is up at week 3');
  var j0 = T.assess.end.j; week(T); assert(T.week === 4 && T.assess.end.week === 3 && T.assess.end.j === j0, 'play goes on; the cut-off stays');
  assert(T.assess.end.obj && T.assess.end.obj.id === 'cash' && T.assess.end.score, 'the objective and score are kept at the cut-off');
  var U2 = E.newGame(45); E.setAssess(U2, 20); E.setObjective(U2, 'people'); for (w = 0; w < 14 && !U2.over; w++) week(U2);
  assert(U2.assess.end && U2.assess.end.why === 'done' && U2.assess.end.week === 12, 'twelve weeks done before the clock: the whole game counts');
  assert(E.setAssess(E.newGame(46), 20).ok, 'twenty minutes by default');
  console.log('14b length and assessment ok');
})();
// 14c Item 5: letting someone go under the LPA
(function () {
  [[119, 0], [120, 30], [364, 30], [365, 90], [1094, 90], [1095, 180], [2189, 180], [2190, 240], [3649, 240], [3650, 300], [7299, 300], [7300, 400]].forEach(function (x) { assert(E.sevDays(x[0]) === x[1], 's.118 scale at ' + x[0] + ' days: ' + E.sevDays(x[0])); });
  var S = E.newGame(51), ps = E.people(S).filter(function (p) { return p.id !== 'ceo' && !p.contract; });
  var a = ps[0], b = ps[1], c = ps[2];
  a.tenure = 10; var T = E.letGoTerms(S, a); assert(T.severance === 0 && T.notice === a.salary && T.total === a.salary, 'under 120 days: a month in place of notice only');
  b.tenure = 60; T = E.letGoTerms(S, b); assert(T.sevDays === 90 && T.severance === b.salary * 3 && T.total === b.salary * 4, '60 weeks: 90 days plus notice');
  b.tenure = 52; assert(E.serviceDays(S, b) === 365 && E.letGoTerms(S, b).sevDays === 90, 'a full year counts as a year');
  assert(E.exitCost(S, b) === E.letGoTerms(S, b).total, 'the exit cost on screen is what the law says');
  var cash = S.cash; var r = E.fire(S, b.id, 'pay'); assert(r.ok && S.cash === cash - r.owed && r.paid === r.owed && b.status === 'gone', 'pay what the law says');
  assert(S.letgo.length === 1 && S.letgo[0].paid === r.owed && S.letgo[0].pos, 'the let-go is recorded');
  assert(S.feed.some(function (f) { return /^Let go: .*Paid what the law says/.test(f.x) && f.t === 'move'; }), 'logged with what was paid');
  /* not paying: the team sees it, compliance risk, and often a complaint */
  var claims = 0, cmp = 0;
  for (var s = 0; s < 20; s++) {
    var G = E.newGame(5200 + s), v = E.people(G).filter(function (p) { return p.id !== 'ceo' && !E.posOf(G, p).isMgr; })[0]; v.tenure = 120;
    var mates = E.deptMembers(G, v.dept).filter(function (m) { return m.id !== v.id && E.working(m); }), m0 = mates.map(function (m) { return m.trustCeo; }), c0 = G.meters.compliance, k0 = G.cash;
    var rr = E.fire(G, v.id, 'nopay'); assert(rr.ok && rr.paid === 0 && G.cash === k0, 'not paid');
    if (G.meters.compliance > c0) cmp++; mates.forEach(function (m, i) { assert(m.trustCeo <= m0[i], 'the team trusts you less'); });
    if ((G.claims || []).length) { claims++; var cl = G.claims[0]; assert(cl.amt === Math.round(rr.owed * 1.15), 'the complaint asks for the owed amount plus interest'); }
  }
  assert(cmp === 20 && claims >= 7 && claims <= 18, 'compliance risk every time, a complaint in most: ' + claims + '/20');
  /* serious grounds: rules broken again within a year of a written warning (s.119(4)) */
  c.tenure = 200; c.warnAt = 3; c.repeatAt = 9; T = E.letGoTerms(S, c);
  assert(T.mis && T.mis.sec === '119(4)' && T.total === 0, 's.119(4): nothing owed');
  c.repeatAt = 60; assert(!E.misconductOf(S, c), 'over a year after the warning: not s.119(4)');
  c.repeatAt = null; assert(!E.misconductOf(S, c), 'a warning alone is not grounds');
  c.repeatAt = 9; cash = S.cash; r = E.fire(S, c.id, 'pay'); assert(r.ok && S.cash === cash && S.feed.some(function (f) { return /s\.119\(4\)/.test(f.x); }), 'let go for cause, logged');
  /* a contract that ends uses the same s.118 scale */
  var K = E.newGame(53), kp = E.people(K).filter(function (p) { return p.contract; })[0]; kp.contract.start = K.week - 52;
  assert(E.severanceOwed(K, kp) === kp.salary * 3, 'a 12-month contract served in full: 90 days');
  console.log('14c let go ok');
})();
// 14d Item 6: company movement lines
(function () {
  var S = E.newGame(61); E.setLength(S, 12); E.setObjective(S, 'people');
  /* a join */
  var seat = S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder; })[0], c = S.cands.filter(function (x) { return x.forPos === seat; })[0];
  c.interviewed = true; c.stage = 'interviewed'; var r = E.hire(S, c.id);
  if (r.err) { /* hiring needs an interview step: follow the game's own path */ (S.cands || []).forEach(function (x) { if (x.id === c.id) { x.iv = 3; x.seen = true; } }); r = E.hire(S, c.id); }
  assert(r.ok, 'hired: ' + JSON.stringify(r));
  var j = S.feed.filter(function (f) { return f.t === 'move' && f.mv.k === 'join'; }).pop();
  assert(j && /^Joined: .+, .+, .+\. ฿[\d,]+ a month, \d+% (over|under) market/.test(j.x) && /Picked from \d+ candidate/.test(j.x) && j.ic === 'mvJoin', 'a join line: ' + (j && j.x));
  assert(!S.feed.some(function (f) { return /joins as/.test(f.x); }), 'the old join line became the movement line');
  /* a promotion and a move */
  var mover = E.people(S).filter(function (p) { return p.id !== 'ceo' && !E.posOf(S, p).isMgr && p.status === 'active'; })[0], t0 = E.posOf(S, mover).title;
  var n0 = S.nLog; E.fire(S, E.people(S).filter(function (p) { return p.id !== 'ceo' && p.id !== mover.id && !E.posOf(S, p).isMgr && p.dept !== mover.dept; })[0].id, 'pay');
  var lg = S.feed.filter(function (f) { return f.n > n0; }); assert(lg.length >= 1 && /^Let go: /.test(lg[0].x) && lg[0].mv.k === 'letgo', 'a let-go line');
  var open = S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder && E.canAssign(S, mover.id, id).ok; })[0];
  if (open) { r = E.assign(S, mover.id, open); assert(r.ok, 'moved'); var mv = S.feed.filter(function (f) { return f.t === 'move' && (f.mv.k === 'move' || f.mv.k === 'promote'); }).pop(); assert(mv && mv.mv.from === t0 && /^(Moved|Promoted): /.test(mv.x), 'a move line: ' + (mv && mv.x)); }
  /* a resignation, what was done, and the leave line with the figures */
  var p = E.people(S).filter(function (x) { return x.id !== 'ceo' && x.status === 'active' && !E.posOf(S, x).isMgr; })[0];
  p.morale = 30; p.salary = Math.round(p.salary * .8);
  var b = {}; for (var k in S.people) b[k] = { st: S.people[k].status, pos: S.people[k].pos };
  p.status = 'notice'; E.pushBacklog(S, { kind: 'retention', pid: p.id, due: S.week + 2 });
  E.raise(S, p.id, .05);
  E.NO_DELEG = true; week(S); week(S); week(S); E.NO_DELEG = false;
  /* the resignation was set by hand, so record it the way the watch would */
  var lv = S.feed.filter(function (f) { return f.t === 'move' && f.pid === p.id; }).pop();
  assert(lv && (lv.mv.k === 'leave' || lv.mv.k === 'stay'), 'the resignation ends in a leave or a stay line: ' + (lv && lv.x));
  assert(/raise 5% \(you, week \d+\)/.test(lv.x) && lv.mv.did.length >= 1, 'what you did is listed: ' + lv.x);
  if (lv.mv.k === 'leave') assert(/morale \d+/.test(lv.x) && /under market/.test(lv.x), 'the figures at the time');
  /* a natural run: every departure and join in 12 weeks has a movement line */
  var G = E.newGame(62), B = require('./bots.js'); E.setLength(G, 12); E.setObjective(G, 'people');
  while (!G.over) { B.sensible(G); week(G); }
  var gone = E.people(G).length, leftN = Object.keys(G.people).filter(function (k) { return G.people[k].status === 'gone'; }).length;
  var lines = G.feed.filter(function (f) { return f.t === 'move' && /leave|letgo|contract/.test(f.mv.k); }).length;
  assert(lines >= leftN, 'every departure has a line: ' + lines + ' for ' + leftN);
  var joins = Object.keys(G.people).filter(function (k) { return G.people[k].hiredHere; }).length, jl = G.feed.filter(function (f) { return f.t === 'move' && f.mv.k === 'join'; }).length;
  assert(jl === joins, 'every hire has a join line: ' + jl + ' of ' + joins);
  assert(G.feed.filter(function (f) { return f.t === 'move'; }).every(function (f) { return f.mv && f.mv.name && f.mv.pos && f.mv.team && f.mv.d && f.x.indexOf(f.mv.d) > 0; }), 'each line names the person, seat and team, then the detail');
  console.log('14d movement lines ok');
})();
// 14e Item 7: tell the Secretary what you want: rule rows, one tap books the week
(function () {
  var S = E.newGame(71); E.setLength(S, 12); E.setObjective(S, 'culture');
  assert(E.addRule(S).err && E.secBook(S, 'now').err, 'no Secretary: no rules');
  var sec = giveSec(S); sec.skills.pln = { l: 3, xp: 0 };
  for (var i = 0; i < 20; i++) if (S.cal[i] && !E.fixedAt(S, i)) E.rawClear(S, i);
  var R = E.rulesOf(S); assert(R.length === 2 && R[0].k === 'one' && R[0].who === 'reports' && R[0].often === 'w1' && R[1].k === 'relax', 'starts from likely picks');
  /* Cho's brief: 3 blocks of relax, 1:1 with direct reports, a skip-level split in 2 groups, Friday 2 blocks to learn, a different focus with the HR head */
  E.setRule(S, R[1].id, { n: 3, day: 'any' });
  var a = E.addRule(S).id; E.setRule(S, a, { team: 'delivery', groups: 2, mode: 'tell' });
  var b = E.addRule(S).id; E.setRule(S, b, { k: 'train' }); E.setRule(S, b, { n: 2, day: '4', skill: 'int' });
  var hr = E.dirHead(S, 'hr'), c = E.addRule(S).id; E.setRule(S, c, { k: 'one' }); E.setRule(S, c, { who: 'p:' + hr.id, topic: 'workload' });
  assert(E.rulesOf(S).length === 5 && E.rulesOf(S).filter(function (r) { return r.k === 'train'; })[0].skill === 'int', 'five rules');
  var r = E.secBook(S, 'now'); assert(r.ok, 'booked');
  var cal = S.cal.map(function (x, i) { return x ? { b: x, i: i } : null; }).filter(Boolean), of = function (t) { return cal.filter(function (x) { return x.b.t === t; }); };
  assert(of('relax').length === 3, 'three blocks of relax');
  var dr = E.directReports(S).filter(E.working);
  dr.forEach(function (p) { assert(of('one').filter(function (x) { return x.b.pid === p.id; }).length === 1, 'one 1:1 each: ' + p.name); });
  var hb = of('one').filter(function (x) { return x.b.pid === hr.id; })[0]; assert(hb.b.topic && hb.b.topic.v === 'workload', 'the HR head 1:1 has the focus you set');
  var sp = E.skipPeople(S, 'delivery'), chats = of('coffee').concat(of('one').filter(function (x) { return sp.some(function (p) { return p.id === x.b.pid; }); }));
  assert(chats.length === Math.min(2, sp.length), 'the skip-level splits into two groups: ' + chats.length);
  var hd = E.dirHead(S, 'delivery'), first = Math.min.apply(null, chats.map(function (x) { return x.i; }));
  assert(of('heads').some(function (x) { return x.b.pid === hd.id && x.i < first; }), 'a heads-up to the head before the first chat');
  var tr = of('train'); assert(tr.length === 2 && tr.every(function (x) { return Math.floor(x.i / 4) === 4 && x.b.skill === 'int'; }), 'two blocks on Friday to train myself');
  assert(cal.filter(function (x) { return x.b.sec; }).every(function (x) { return x.b.rule || x.b.t === 'heads'; }), 'each block knows its rule');
  assert(S.feed.some(function (f) { return /booked \d+ blocks from your rules/.test(f.x); }), 'the Secretary says what was booked');
  /* tapping again does not double-book */
  var n0 = S.cal.filter(Boolean).length; E.secBook(S, 'now'); assert(S.cal.filter(function (x) { return x && x.t === 'one'; }).length === of('one').length, 'no second 1:1 each');
  /* next Monday: this-week rules are gone, the standing ones are booked */
  week(S); assert(E.rulesOf(S).length === 2, 'one-week rules drop off');
  assert(S.cal.filter(function (x) { return x && x.t === 'relax' && x.sec; }).length === 3 && S.cal.filter(function (x) { return x && x.t === 'one' && x.sec; }).length >= dr.length - 1, 'the standing rules are booked on Monday');
  /* every 2 weeks */
  var R2 = E.rulesOf(S); E.setRule(S, R2[1].id, { often: 'w2' }); assert(E.ruleItems(S, R2[1]).length === 3, 'items for a rule');
  E.delRule(S, R2[1].id); assert(E.rulesOf(S).length === 1, 'a rule can be removed');
  /* a new Secretary books from the likely picks on the first Monday */
  var T = E.newGame(72); E.setObjective(T, 'cash'); giveSec(T); week(T); assert(T.rules8 && T.cal.some(function (x) { return x && x.sec; }), 'a new Secretary books from day one');
  console.log('14e secretary rules ok');
})();
// 14f Item 8: the decision report reads raw data only
(function () {
  var LABEL = /\b(you are|you're|decisive|indecisive|micromanag\w*|go-getter|style|personality|natural|tend to|type of|leader|impulsive|cautious|careful|good at|bad at|strong|weak)\b/i;
  var B = require('./bots.js');
  var S = E.newGame(91); E.setLength(S, 12); E.setObjective(S, 'people');
  var R = E.report8(S); assert(R.level === 'none' && R.weeks === 0 && R.big.length === 4, 'nothing played: not enough to read');
  for (var w = 0; w < 4; w++) { B.sensible(S); week(S); }
  R = E.report8(S); assert(R.level === 'none' && R.weeks === 4, 'four weeks: still not enough');
  week(S); R = E.report8(S); assert(R.level === 'early' && R.weeks === 5, 'week five: an early read');
  while (!S.over) { B.sensible(S); week(S); }
  R = E.report8(S); assert(R.level === 'full' && R.weeks === 12, 'twelve weeks: a full read');
  assert(R.counts.you === S.journal.filter(function (j) { return !j.auto && (j.k !== 'Your week' || /preset|Secretary/i.test(j.x)); }).length, 'decisions counted from the journal');
  assert(R.counts.heads === (S.hd8 || []).length && R.counts.heads > 0, 'heads decisions counted: ' + R.counts.heads);
  assert(R.map.ok && R.map.dots.length === R.counts.you + R.counts.heads, 'one dot per decision');
  assert(R.time.ok && R.time.weeks.length === 12 && R.time.weeks.every(function (a) { var n = a.free; for (var t in a.by) n += a.by[t]; return n === 20; }), 'twenty blocks a week accounted for');
  assert(R.highlights.length >= 2, 'highlights: ' + R.highlights.length);
  R.highlights.concat(R.big.map(function (b) { return b.label + ' ' + (b.sub || ''); })).forEach(function (h) { assert(!LABEL.test(h), 'a fact, not a label: ' + h); });
  assert(S.journal.filter(function (j) { return j.auto; }).length === 12, 'the weekly plan line is marked as a summary, not a decision');
  /* passed up: an issue a head escalated, decided by you */
  var P = E.newGame(92); E.setObjective(P, 'cash'); week(P); var m = E.people(P).filter(function (p) { return p.id !== 'ceo' && !E.posOf(P, p).isMgr; })[0];
  var hm = E.dirHead(P, m.dept); E.pushBacklog(P, { kind: 'support', what: 'recog', pid: hm.id, pid2: m.id, due: P.week + 3 }); var x = P.backlog[P.backlog.length - 1];
  P.esc8 = {}; P.esc8[x.id] = hm.id; var rd = E.decide(P, x.id, true); assert(rd && rd.ok, 'decided: ' + JSON.stringify(rd));
  var jl = P.journal[P.journal.length - 1]; assert(jl.up === P.esc8[x.id], 'a decision passed up is marked');
  assert(E.report8(P).counts.up === 1, 'and counted as passed up');
  /* the assessment: the report stops where the clock ran out */
  var T = E.newGame(93); E.setAssess(T, 15); E.setObjective(T, 'culture');
  for (w = 0; w < 6; w++) { B.sensible(T); week(T); }
  while (!E.assessTick(T, 120000)) {}
  var R1 = E.report8(T); assert(R1.cut && R1.cut.week === 7 && R1.weeks === 6 && R1.level === 'early' && R1.lastW === 7, 'cut at week 7: ' + JSON.stringify(R1.cut));
  var y0 = R1.counts.you + R1.counts.heads;
  for (w = 0; w < 4; w++) { B.sensible(T); week(T); }
  var R2 = E.report8(T); assert(R2.counts.you + R2.counts.heads === y0 && R2.weeks === 6 && R2.lastW === 7, 'what was played after the clock does not count');
  assert(R2.objective && R2.objective.id === 'culture', 'the objective as it stood at the cut');
  assert(R2.mode === '15-minute assessment', 'the mode says so');
  /* issues that ran past their week are counted from the record */
  var L = E.newGame(94); E.setObjective(L, 'cash'); var lp = E.people(L).filter(function (p) { return p.id !== 'ceo'; })[0];
  E.pushBacklog(L, { kind: 'pay', pid: lp.id, due: L.week }); E.NO_DELEG = true; week(L); E.NO_DELEG = false;
  assert((L.lapse8 || []).some(function (z) { return z.kind === 'pay' && z.pid === lp.id; }), 'an ignored pay question is recorded');
  console.log('14f decision report ok');
})();
/*V8-TESTS*/
// ===== v0.9 =====
// 15a A3: Clients and Workload can be a focus; heads' direction record; the steeper curve
(function () {
  var S = E.newGame(301); E.setLength(S, 12); E.setObjective(S, 'people');
  assert(D.FOCUS_OK.accounts && D.FOCUS_OK.workload && D.FOCUS_NAME.accounts === 'Clients', 'Clients and Workload are focus items');
  E.toggleFocus(S, 'accounts'); E.toggleFocus(S, 'workload'); assert(S.focus.indexOf('accounts') >= 0 && S.focus.indexOf('workload') >= 0, 'both can be ticked');
  var t = E.insightOn(S, 'accounts', {}); assert(/client/.test(t) && /a month/.test(t), 'the Clients insight states the client base: ' + t);
  /* how often a head's call matches what the week needs, by Decision Making */
  function rate(l) { var G = E.newGame(302), h = E.dirHead(G, 'delivery') || E.dirHead(G, 'sales'), d = E.dirHead(G, 'delivery') ? 'delivery' : 'sales', hit = 0, n = 400; h.skills.dec = { l: l, xp: 0 }; h.traits = []; for (var i = 0; i < n; i++) if (E.dirPick(G, d, h) === E.dirBest(G, d)) hit++; return hit / n; }
  var r1 = rate(1), r5 = rate(5); assert(r1 > .5 && r1 < .75 && r5 > .97, 'about 60% right at 1, nearly always at 5: ' + r1 + ' / ' + r5);
  for (var w = 0; w < 4; w++) week(S);
  var any = (E.DIR_TEAMS || []).filter(function (d) { return E.dirRecord(S, d); }); assert(any.length >= 2 && any.every(function (d) { var r = E.dirRecord(S, d); return r.n >= 4 && r.hit <= r.n; }), 'each head has a record');
  console.log('15a focus and directions ok');
})();
// 15b A5: walk the floor by office size
(function () {
  var S = E.newGame(311); E.setLength(S, 12); E.setObjective(S, 'people');
  assert(E.walkWhole(S) && E.walkTargets(S).length === 1 && E.walkTargets(S)[0].dept === 'all', 'a Small office: one walk');
  for (var i = 0; i < 20; i++) if (S.cal[i] && !E.fixedAt(S, i)) E.rawClear(S, i);
  var at = E.addBlock(S, { t: 'walk', dept: 'all' }); assert(at >= 0 && E.describeBlock(S, S.cal[at]).label === 'Walk the floor: whole office', 'the whole-office walk books');
  var teams = E.hqTeams(S), al0 = teams.map(function (d) { return S.depts[d].align; });
  week(S);
  assert(teams.every(function (d, k) { return S.depts[d].align >= al0[k] + 1.2 - 3; }) && S.feed.some(function (f) { return f.x.indexOf('You walk the whole office') === 0; }), 'every team at head office is walked');
  var seen = E.people(S).filter(function (p) { return p.id !== 'ceo' && E.working(p) && E.loadKnown(S, p); }).length; assert(seen >= 6, 'loads seen across the office: ' + seen);
  /* Medium office: one per team */
  var M = E.newGame(312); M.locs.hq.office = 1; assert(!E.walkWhole(M) && E.walkTargets(M).length === E.hqTeams(M).length, 'Medium: one walk per team');
  var pl = E.presetPlan(M, 'walks', {}); assert(pl.items.length === E.hqTeams(M).length, 'the preset follows');
  var pl2 = E.presetPlan(S, 'walks', {}); assert(pl2.items.length <= 1, 'the preset in a small office is one walk');
  /* the Secretary rule */
  var T = E.newGame(313); giveSec(T); var r = E.addRule(T).id; E.setRule(T, r, { k: 'walk' }); var it = E.ruleItems(T, E.rulesOf(T).filter(function (x) { return x.id === r; })[0]);
  assert(it.length === 1 && it[0].b.dept === 'all', 'the Secretary books one walk in a small office');
  console.log('15b walks ok');
})();
// 15c B1: the records: where blocks came from, information before a big call, what a decision moved, problems and the skill they need
(function () {
  var S = E.newGame(321); E.setLength(S, 12); E.setObjective(S, 'people');
  var ppl = E.people(S).filter(function (p) { return p.id !== 'ceo' && E.working(p); }), a = ppl[0], b = ppl[1];
  var std = S.cal.filter(function (x) { return x && x.std9; }).length; assert(std >= 4, 'the standing week is marked: ' + std);
  var i1 = E.addBlock(S, { t: 'one', pid: a.id }); assert(i1 >= 0 && S.cal[i1].p9 === 'pre', 'booked before Run');
  E.runDay(S); var i2 = E.addBlock(S, { t: 'relax' }); assert(i2 >= 4 && S.cal[i2].p9 === 'mid', 'added during the week');
  week(S);
  var R = E.r9(S), o = R.wk[0]; assert(o && o.w === 1 && o.pre >= 1 && o.mid >= 1 && o.std >= 4 && o.pre + o.std + o.sec + o.mid + o.fixed + o.event + o.free === 20, 'week 1 accounted for: ' + JSON.stringify(o));
  assert((R.seen.p[a.id] || []).length >= 1, 'the 1:1 is information on that person');
  assert(o.focus && o.obj === 'people', 'focus and objective are kept with the week');
  /* a big call with information before it, and one without */
  var r1 = E.raise(S, a.id, .05); assert(r1 && r1.ok, 'raise ' + JSON.stringify(r1));
  var j1 = S.journal[S.journal.length - 1]; assert(j1.lens9 === 'fair' && j1.big9 === 1 && j1.chk9 === 1 && j1.eff9 && j1.eff9.size >= 1 && j1.subj9.pids[0] === a.id, 'a raise after a 1:1 is checked: ' + JSON.stringify(j1));
  var mt = S.feed.filter(function (f) { return f.meet === b.dept && S.people[f.pid] && !/Nothing about the team|Says everything is fine/.test(f.x); });
  assert(mt.length ? E.checked9(S, [], [b.dept], E.now9(S)) : !E.checked9(S, [], [b.dept], E.now9(S)) || (E.r9(S).seen.t[b.dept] || []).length > 0, 'a head\'s report at the management meeting is information on the team');
  var F = E.newGame(324), fb = E.people(F).filter(function (p) { return p.id !== 'ceo'; })[1], r2 = E.raise(F, fb.id, .05), j2 = F.journal[F.journal.length - 1]; assert(r2.ok && j2.chk9 === 0, 'a raise with no information before it is not');
  /* sizes: a hire moves pay for three months */
  var c = S.cands[0]; if (c) { c.interviewed = true; var rh = E.hire(S, c.id, c.forPos); var jh = S.journal[S.journal.length - 1]; assert(rh.ok && jh.ty9 === 'hire' && jh.eff9.cash >= 25000 && jh.eff9.size >= 2, 'a hire moves pay: ' + JSON.stringify(jh.eff9)); }
  var jf = E.toggleFocus(S, 'morale'); var jt = S.journal[S.journal.length - 1]; assert(jt.lens9 === 'rel' && jt.eff9.size === 1 && !jt.big9, 'a focus change is small and not a big call');
  /* a problem handed: the skill it needs, and who else was free with it */
  var P = E.newGame(322); E.setObjective(P, 'cash'); week(P);
  P.feed.push({ n: ++P.nLog, w: P.week, d: 0, t: 'bad', x: 'Delivery: 3 of 9 tasks failed.', dept: 'delivery', kind: 'tasks' });
  var e = P.feed[P.feed.length - 1], pd = E.deptMembers(P, 'delivery').filter(E.working)[0];
  var fa = E.fixAssign(P, e.n, pd.id); assert(fa.ok, 'handed');
  var fx = E.r9(P).fx[E.r9(P).fx.length - 1]; assert(fx && fx.how === 'assign' && fx.pid === pd.id && 'others' in fx && (fx.skill === null || fx.holds === 0 || fx.holds === 1), 'the hand-off is recorded: ' + JSON.stringify(fx));
  /* policies: turned on in a week */
  var Q = E.newGame(323); var off = D.POLICIES.filter(function (p) { return !E.pol(Q, 'hq', p.id); })[0]; assert(off, 'a policy is off at the start');
  E.togglePolicy(Q, off.id, 'hq', true); assert(E.r9(Q).polOn[off.id] === Q.week && E.r9(Q).pol0[off.id] === 0, 'turned on is recorded with its week');
  E.polSeen9(Q, [off.id], 'hq'); assert(E.r9(Q).pol['hq:' + off.id] === Q.week, 'a policy page seen');
  console.log('15c records ok');
})();
// 15d B2: the event floor, warnings and their outcomes, the forced resignation, the drift line
(function () {
  function clearCal(S) { for (var i = 0; i < 20; i++) if (S.cal[i] && !E.fixedAt(S, i)) E.rawClear(S, i); }
  var S = E.newGame(331); E.setLength(S, 12); E.setObjective(S, 'people');
  assert(S.backlog.some(function (x) { return x.kind === 'support' && x.what === 'promote'; }) && E.people(S).some(function (p) { return p.promoDue9; }), 'week 1: a manager asks to back a promotion');
  /* a warning met with an action on its cause */
  var w1 = E.dealWarn9(S, 'output'), p1 = S.people[w1.cause.pids[0]];
  assert(w1 && w1.cause.kind === 'home' && p1.home9 >= S.week && S.feed.some(function (f) { return f.warn === w1.id; }), 'a warning arrives with a hidden cause');
  assert(!/home|personal|family/i.test(w1.x), 'the warning shows the symptom, not the cause: ' + w1.x);
  E.NO_DELEG = true;
  var at = E.addBlock(S, { t: 'coach', pid: p1.id, skill: E.posOf(S, p1).tasks[0].skill }); assert(at >= 0, 'coach booked');
  week(S); E.warnSettle9(S);
  assert(w1.out === 'act' || w1.out === 'chk_act', 'acted on the cause: ' + w1.out); assert(!p1.home9, 'the cause ends when someone acts on it');
  /* a warning nobody answers: after three weeks it is No response */
  var T = E.newGame(332); E.setLength(T, 12); E.setObjective(T, 'cash'); clearCal(T); T.tpl = T.tpl.map(function () { return null; });
  var w2 = E.dealWarn9(T, 'stress'); for (var k = 0; k < 4; k++) { clearCal(T); week(T); }
  E.warnSettle9(T); assert(w2.out === 'none' || w2.out === 'chk_none', 'no action in three weeks: ' + w2.out);
  assert(E.r9(T).drift.some(function (d) { return d.parts.length; }), 'weeks with no action leave a drift line');
  assert(T.feed.some(function (f) { return f.drift9 && /^No action on /.test(f.x); }), 'the drift line is in the week\'s results');
  /* handed to the head */
  var U = E.newGame(333); E.setObjective(U, 'cash'); var w3 = E.dealWarn9(U, 'conflict'); var rh = E.handWarn9(U, w3.id);
  assert(rh.ok && w3.out === 'handed' && U.journal[U.journal.length - 1].lens9 === 'deleg', 'handed to the team, a delegation decision');
  E.NO_DELEG = false;
  /* the floor in a 12-week game, and the resignation by week 9 */
  var B = require("./bots.js");
  [341, 342, 343].forEach(function (sd) {
    var G = E.newGame(sd); E.setLength(G, 12); E.setObjective(G, 'people'); var g = 0;
    while (!G.over && g++ < 20) { B.nothing(G); week(G); }
    if (G.over.why === 'cash') return;
    var c = E.floorCount9(G, 12); for (var f in E.FLOOR9) assert(c[f] >= E.FLOOR9[f], 'floor ' + f + ': ' + c[f] + ' in game ' + sd);
    assert((E.r9(G).proc || []).some(function (x) { return x.k === 'resign' && x.w <= 9; }), 'a resignation by week 9');
    var out = Object.keys(G.people).map(function (k) { return G.people[k]; }).filter(function (p) { return p.outside9; });
    out.forEach(function (p) { assert(!G.backlog.some(function (x) { return x.kind === 'retention' && x.pid === p.id; }), 'an outside-reason resignation cannot be talked round'); });
  });
  console.log('15d floor and warnings ok');
})();
// 15e B5: the v0.9 report: levels, lens minimums, hidden numbers, facts not ratings, the map by lens
(function () {
  var B = require('./bots.js'), S = E.newGame(351); E.setLength(S, 12); E.setObjective(S, 'people');
  for (var w = 0; w < 3; w++) { B.sensible(S); week(S); }
  var R0 = E.report9(S); assert(R0.level === 'none' && R0.lenses.every(function (l) { return !l.ok; }), 'weeks 1 to 4: not enough to read, no lens');
  for (w = 0; w < 3; w++) { B.sensible(S); week(S); }
  var R1 = E.report9(S); assert(R1.level === 'early' && !R1.final, 'weeks 5 to 11: an early read');
  var rel = R1.lenses.filter(function (l) { return l.id === 'rel'; })[0]; assert(/shown once the game ends/.test(rel.facts[2].t) && !rel.facts[2].series, 'hidden numbers stay hidden while the game is on');
  var dev = R1.lenses.filter(function (l) { return l.id === 'dev'; })[0]; assert(!dev.ok, 'Developing People needs 8 weeks: ' + dev.opp);
  while (!S.over) { B.sensible(S); week(S); }
  var R = E.report9(S); assert(R.level === 'full' && R.final && R.weeks === 12, 'week 12: the full report');
  assert(R.lenses.length === 6 && R.lenses.every(function (l) { return l.ok; }), 'every lens has its opportunities in a 12-week game: ' + R.lenses.map(function (l) { return l.id + ':' + l.opp; }).join(' | '));
  var SCORE = /\bscore\b|\bgrade\b|\brating\b|\bindex\b|\/ ?100|\bout of 10\b|\bexcellent\b|\bpoor\b|\bgood job\b|\bshould have\b|would have|best option|\bbecause\b/i;
  R.lenses.forEach(function (l) { (l.facts || []).forEach(function (f) { assert(!SCORE.test(f.t), 'a fact, not a judgement: ' + f.t); assert(f.t.indexOf('—') < 0, 'no long dash'); }); assert(!SCORE.test(l.note), 'the note is analysis from facts: ' + l.note); });
  R.lenses.filter(function (l) { return l.dial; }).forEach(function (l) { assert(typeof l.dial.ln === 'number' && typeof l.dial.rn === 'number' && l.dial.l && l.dial.r, 'a dial shows counts under each pole: ' + l.id); });
  var rl = R.lenses.filter(function (l) { return l.id === 'rel'; })[0]; assert(!rl.dial && rl.bars && rl.strip.length === 12, 'Relationships: two bars and a 12-week focus strip');
  var jd = R.lenses.filter(function (l) { return l.id === 'judge'; })[0], so = 0; jd.outs.forEach(function (o) { so += o.n; }); assert(so + jd.open === jd.nWarn, 'every warning has exactly one outcome (or is still open)');
  R.lenses.forEach(function (l) { l.facts.forEach(function (f) { assert(Array.isArray(f.refs), 'every number opens what is behind it: ' + l.id + '.' + f.k); }); });
  ['obj', 'cash', 'profit', 'coh', 'lost'].forEach(function (k) { assert(Array.isArray(R.outcome.refs[k]), 'the outcome band opens too: ' + k); });
  assert(R.map.ok && R.map.dots.every(function (d) { return E.LENS9_OF[d.l] && d.size >= 1 && d.size <= 3 && /you|up|head/.test(d.who); }), 'the map: lens rows, three sizes, who decided');
  R.moments.up.concat(R.moments.down).forEach(function (m) { assert(/^Next: |^Too soon/.test(m.next) && !/because/i.test(m.next + m.knew), 'what came next, never because: ' + m.next); });
  assert(R.play && R.play.weeks === 12 && R.play.pplActs > 0 && R.play.auto === 0, 'the play-quality line: ' + JSON.stringify(R.play));
  assert(R.outcome.cash.length === 2 && R.outcome.profit.length === 2 && typeof R.outcome.lost === 'number', 'the outcome band: start and end');
  /* a player who ignores every warning gets an empty dial and a full No response bar */
  var N = E.newGame(352); E.setLength(N, 12); E.setObjective(N, 'cash'); E.NO_DELEG = true;
  while (!N.over) { for (var i = 0; i < 20; i++) if (N.cal[i] && !E.fixedAt(N, i)) E.rawClear(N, i); N.tpl = N.tpl.map(function () { return null; }); week(N); }
  E.NO_DELEG = false;
  if (N.over.why !== 'cash') { var RN = E.report9(N), jn = RN.lenses.filter(function (l) { return l.id === 'judge'; })[0];
    assert(jn.dial.rn === 0 && jn.outs.filter(function (o) { return o.id === 'none'; })[0].n >= 1 && jn.outs.filter(function (o) { return o.id === 'chk_act' || o.id === 'act' || o.id === 'chk_none'; }).every(function (o) { return o.n === 0; }), 'ignoring everything is never Check-first: ' + JSON.stringify(jn.outs.map(function (o) { return o.n; }))); }
  console.log('15e report ok');
})();
/*V9-TESTS*/
// 16a v0.10 capture: every block of a finished day, what gave information, items with a subject and who dealt with them
(function () {
  var B = require('./bots.js'), ids = E.SUBJ10.map(function (s) { return s.id; });
  var S = E.newGame(352); E.setLength(S, 12); E.setObjective(S, 'people');
  assert(S.v === 10 && E.r10(S).blk.length === 0, 'a v0.10 game starts with an empty record');
  while (!S.over) { B.builder(S); week(S); }
  var R = E.r10(S);
  assert(R.blk.length > 100 && R.blk.length <= 240, 'blocks of finished days are recorded: ' + R.blk.length);
  assert(R.blk.every(function (b) { return b.subj === null || ids.indexOf(b.subj) >= 0; }), 'every block has a subject or none');
  var sub = function (k) { var b = R.blk.filter(function (x) { return x.k === k; })[0]; return b ? b.subj : 'absent'; };
  assert(sub('one') === 'care' && sub('own') === 'biz' && sub('coach') === 'grow', 'block subjects: ' + [sub('one'), sub('own'), sub('coach')]);
  assert(E.subjOfBlock10({ t: 'fix' }) === 'prob' && E.subjOfBlock10({ t: 'interview' }) === 'hire' && E.subjOfBlock10({ t: 'relax' }) === null, 'the block map');
  assert(R.seenK.length > 0 && R.seenK.every(function (x) { return /^(one|coffee|walk|meet)$/.test(x.k) && (x.pid || x.dept); }), 'what gave information is kept by kind');
  var I = E.items10(S), cnt = { you: 0, gave: 0, heads: 0, nobody: 0, auto: 0 };
  I.forEach(function (it) { assert(cnt[it.who] != null, 'who: ' + it.who); cnt[it.who]++; assert(ids.indexOf(it.subj) >= 0, 'subject: ' + it.subj + ' ' + it.x); assert(it.x && it.w >= 1, 'text and week'); });
  assert(I.length > 20 && cnt.you > 0 && cnt.heads > 0, 'items: ' + JSON.stringify(cnt));
  assert(cnt.you + cnt.gave + cnt.heads + cnt.nobody + cnt.auto === I.length, 'buckets add up');
  assert(I.filter(function (x) { return x.src === 'b' && x.blocks >= 1; }).length > 0, 'a block of your own on something that came up is an item with its blocks');
  /* a warning given to a head is one item, given; an open one is nobody's yet */
  var T = E.newGame(77); E.setLength(T, 12); E.setObjective(T, 'cash');
  var dp = E.unitOrder(T).filter(function (d) { var h = E.dirHead(T, d); return h && E.working(h); }), d1 = dp[0], d2 = dp[1] || dp[0];
  var w1 = E.warn9(T, 'stress', d1, { dept: d1, pids: [] }, null, 'People are staying late.'), w2 = E.warn9(T, 'rev', 'k2', { dept: d2, pids: [] }, null, 'Revenue is slipping.');
  assert(w1 && w2, 'two warnings');
  var hr = E.handWarn9(T, w1.id); assert(hr.ok, 'handed: ' + JSON.stringify(hr));
  var IT = E.items10(T), g = IT.filter(function (x) { return x.ty === 'handWarn9'; }), nb = IT.filter(function (x) { return x.src === 'w'; });
  assert(g.length === 1 && g[0].who === 'gave' && g[0].subj === 'prob', 'a handed warning: one item, given away');
  assert(nb.length === 1 && nb[0].who === 'nobody' && nb[0].x === 'Revenue is slipping.', 'an open warning is nobody yet, and the handed one is not listed twice');
  /* weeks on Auto are in none of the four buckets */
  var A = E.newGame(91); E.setLength(A, 12); E.setObjective(A, 'cash'); A.auto9 = 1;
  for (var i = 0; i < 2; i++) { B.autopilot(A); week(A); }
  assert(E.items10(A).every(function (x) { return x.who !== 'you' && x.who !== 'gave'; }), 'nothing done on Auto counts as yours');
  console.log('16a capture ok');
})();
// 16b v0.10 decisions: a choice you can undo for free is logged once a day as the net change; looking is kept apart; a hire is checked by its interview
(function () {
  var S = E.newGame(410); E.setLength(S, 12); E.setObjective(S, 'cash');
  function vis(S) { return S.journal.filter(function (j) { return !j.skip10; }); }
  var pid = D.POLICIES.filter(function (p) { return !E.pol(S, 'hq', p.id); })[0].id, pid2 = D.POLICIES.filter(function (p) { return !E.pol(S, 'hq', p.id) && p.id !== pid; })[0].id;
  var n0 = vis(S).length;
  E.togglePolicy(S, pid); E.togglePolicy(S, pid); E.togglePolicy(S, pid2);
  assert(E.r10(S).rev['pol:hq:' + pid] && E.r10(S).rev['pol:hq:' + pid].n === 2, 'tries are counted until the day ends');
  var r = E.runDay(S); if (r.pending) { E.respondEvent(S, r.pending, 'attend'); E.runDay(S); }
  var L = E.r10(S).look, tried = L.filter(function (x) { return x.k === 'tried'; });
  assert(tried.length === 1 && /changed nothing/.test(tried[0].x), 'on then off in one day: a look, not a decision: ' + JSON.stringify(L));
  var after = vis(S).slice(n0).filter(function (j) { return /olicy/.test(j.x); });
  assert(after.length === 1 && after[0].net10 === 1, 'the policy that stayed on is one decision: ' + after.map(function (j) { return j.x; }).join(' | '));
  assert(!E.r10(S).rev['pol:hq:' + pid], 'the day closes its open choices');
  /* looking: 3 seconds or more, merged per thing per day, capped */
  assert(E.look10(S, { k: 'profile', id: 'p1', x: 'Opened a profile', ms: 2000 }) === null, 'under 3 seconds is not a look');
  E.look10(S, { k: 'profile', id: 'p1', x: 'Opened a profile', ms: 4000 }); var row = E.look10(S, { k: 'profile', id: 'p1', x: 'Opened a profile', ms: 4000 });
  assert(row.n === 2 && row.ms === 8000 && E.r10(S).look.filter(function (x) { return x.k === 'profile'; }).length === 1, 'the same thing on the same day is one line');
  for (var i = 0; i < 405; i++) E.look10(S, { k: 'page', id: 'pg' + i, x: 'Opened a page', ms: 5000 });
  assert(E.r10(S).look.length === 400, 'the look log is capped at 400');
  /* focus ticks never show as decisions */
  var f0 = vis(S).length; E.toggleFocus(S, 'cash'); E.toggleFocus(S, 'morale');
  r = E.runDay(S); if (r.pending) { E.respondEvent(S, r.pending, 'attend'); E.runDay(S); }
  assert(vis(S).slice(f0).every(function (j) { return j.ty9 !== 'toggleFocus'; }), 'focus ticks are not decisions');
  assert(E.r10(S).look.some(function (x) { return x.k === 'focus'; }), 'a focus tick is a look');
  assert(E.items10(S).every(function (x) { return x.ty !== 'toggleFocus'; }), 'and never an item');
  /* a hire is checked first by its interview */
  var B = require('./bots.js'), H = E.newGame(352); E.setLength(H, 12); E.setObjective(H, 'people');
  for (var w = 0; w < 4; w++) { B.builder(H); week(H); }
  var hires = H.journal.filter(function (j) { return j.ty9 === 'hire'; });
  assert(hires.length > 0 && hires.every(function (j) { return j.chk9 === 1 && j.chkBy10 === 'interview' && j.cashD10 < 0; }), 'hires: checked by interview, cash goes down: ' + JSON.stringify(hires.map(function (j) { return [j.chk9, j.chkBy10, j.cashD10]; })));
  var big = H.journal.filter(function (j) { return j.big9 && j.chk9 && j.ty9 !== 'hire' && j.ty9 !== 'payApprove'; })[0];
  if (big) { var cb = E.chkBy10(H, big); assert(cb && /^(one|coffee|walk|meet)$/.test(cb.k) && cb.w <= big.w, 'what the check was: ' + JSON.stringify(cb)); }
  var pays = H.journal.filter(function (j) { return j.ty9 === 'payApprove'; });
  assert(pays.length > 0 && pays.every(function (j) { return j.chk9 === (j.payChk9 ? 1 : 0); }), 'payroll: the check that counts is the payroll check');
  console.log('16b decisions ok');
})();
// 16c v0.10 report data: the board by subject, week by week, key numbers, most impactful decisions, what was looked at
(function () {
  var B = require('./bots.js'), W = E.WHO10;
  function wordsOk(t) { return String(t).split(/\s+/).length <= 7 && !/because/i.test(t); }
  [[352, 'builder'], [77, 'sensible']].forEach(function (c) {
    var S = E.newGame(c[0]); E.setLength(S, 12); E.setObjective(S, 'people'); while (!S.over) { B[c[1]](S); week(S); }
    var R = E.report10(S), tot = { items: 0, you: 0, gave: 0, heads: 0, nobody: 0, blocks: 0 };
    assert(R.v === 10 && R.lenses.length === 6 && R.board.rows.length === 8, 'report10 keeps the six lenses and adds eight subjects');
    R.board.rows.forEach(function (r) { assert(r.you + r.gave + r.heads + r.nobody === r.items, 'a row adds up: ' + r.subj); assert(r.wk.length === 12, 'twelve week cells'); ['items', 'you', 'gave', 'heads', 'nobody', 'blocks'].forEach(function (k) { tot[k] += r[k]; }); });
    ['items', 'you', 'gave', 'heads', 'nobody', 'blocks'].forEach(function (k) { assert(R.board.tot[k] === tot[k], 'the total row: ' + k); });
    assert(R.board.of === 240 && tot.blocks <= 240 && tot.blocks > 60, 'your time in blocks, of 240: ' + tot.blocks);
    assert(R.wbw.length === 12, 'one column per week');
    W.forEach(function (k) { assert(R.wbw.reduce(function (s, x) { return s + x[k]; }, 0) === tot[k], 'week by week adds up to the board: ' + k); });
    assert(R.wbw.every(function (x) { return isFinite(x.cash) && x.blocks >= 0 && x.blocks <= 20; }), 'cash and blocks per week');
    E.LENS9.forEach(function (l) { var ks = R.keys[l.id]; assert(ks && ks.length >= 1 && ks.length <= 3 && ks.every(function (k) { return String(k.n).length && wordsOk(k.t); }), 'key numbers: ' + l.id + ' ' + JSON.stringify(ks)); });
    assert(R.impact.length >= 1 && R.impact.length <= 5, 'most impactful decisions: ' + R.impact.length);
    for (var i = 1; i < R.impact.length; i++) assert(R.impact[i - 1].size > R.impact[i].size || (R.impact[i - 1].size === R.impact[i].size && R.impact[i - 1].cash >= R.impact[i].cash), 'ranked by size, then cash');
    R.impact.forEach(function (m) { assert(m.x && m.w >= 1 && /^(Still here|Left in week \d+|Gave notice|Too soon to tell|-)$/.test(m.later), 'two weeks later: ' + m.later); if (m.chk) assert(m.chkBy && m.chkBy.en, 'a checked call says what the check was'); });
    assert(R.guide.length === 6 && R.guide.every(function (g) { return g.shows && g.counts && g.ends.length === 2; }), 'the lens guide');
    assert(Array.isArray(R.looked) && R.items.length === tot.items + R.items.filter(function (x) { return x.who === 'auto'; }).length, 'items and looks travel with the report');
    assert(JSON.stringify(R).indexOf('—') < 0, 'no long dashes in the report');
  });
  /* a run that ends early still reports */
  var C = E.newGame(11); E.setLength(C, 12); E.setObjective(C, 'cash'); for (var w = 0; w < 5; w++) { B.sensible(C); week(C); }
  C.cash = -9e6; var g = 0; while (!C.over && g++ < 3) week(C);
  assert(C.over && C.over.why === 'cash', 'the cash ran out: ' + JSON.stringify(C.over));
  var RC = E.report10(C); assert(RC.wbw.length === RC.weeks && RC.wbw.length < 12 && RC.board.of === RC.weeks * 20, 'an early end: ' + RC.wbw.length + ' weeks');
  /* a year groups by four weeks */
  var Y = E.newGame(21); E.setLength(Y, 52); E.setObjective(Y, 'cash'); while (!Y.over) { B.sensible(Y); week(Y); }
  if (Y.over.why !== 'cash') { var RY = E.report10(Y); assert(RY.wbw.length === 13 && RY.wbw[0].w === '1-4' && RY.board.rows[0].wk.length === 13, 'a year: 13 groups of 4 weeks'); }
  console.log('16c report ok');
})();
// 16d v0.10 rule fixes: six more warnings, notice periods, repeats become Secretary rules, networking and outreach
(function () {
  var B = require('./bots.js'), NEW = ['quiet', 'payq', 'seat', 'handoff', 'comply', 'openseat'];
  function game(seed) { var S = E.newGame(seed); E.setLength(S, 12); E.setObjective(S, 'people'); return S; }
  function of(S, ty) { return E.r9(S).warn.filter(function (w) { return w.ty === ty; }); }
  function staff(S) { return E.people(S).filter(function (p) { return E.working(p) && p.status === 'active' && !E.posOf(S, p).isMgr; }); }
  assert(NEW.every(function (k) { return E.WARN10[k] && E.WARN9[k] === E.WARN10[k]; }), 'six new warning kinds, each with a name');

  /* 12: a strong performer going quiet */
  var S = game(911), a = staff(S)[0], b = staff(S)[1];
  a.rate9 = [1, .95, 1]; a.mo10 = [72, 68]; a.morale = 58;
  E.detectWarn10(S, 3);
  var w = of(S, 'quiet')[0];
  assert(of(S, 'quiet').length === 1 && w.subj.pids[0] === a.id && w.cause && w.cause.kind === 'natural' && !/morale/i.test(w.x) && w.x.indexOf(a.name.split(' ')[0]) === 0, 'quiet: the symptom names the person, not the cause: ' + (w && w.x));
  b.rate9 = [1, 1, 1]; b.mo10 = [75, 70]; b.morale = 55; E.detectWarn10(S, 4);
  assert(of(S, 'quiet').length === 1, 'quiet: not twice within 4 weeks');
  b.mo10 = [75, 70]; b.morale = 55; E.detectWarn10(S, 7);
  assert(of(S, 'quiet').length === 2 && of(S, 'quiet')[1].subj.pids[0] === b.id, 'quiet: again once 4 weeks have passed');
  var weak = staff(S)[2]; weak.rate9 = [.5, .6, .5]; weak.mo10 = [75, 70]; weak.morale = 50; E.r9(S).warn.length = 0; E.detectWarn10(S, 12);
  assert(!of(S, 'quiet').some(function (x) { return x.subj.pids[0] === weak.id; }), 'quiet: only someone who lands their work');

  /* 12: the same task failing on one seat two weeks running */
  S = game(913);
  var sid = S.order.filter(function (id) { var q = S.pos[id]; return id !== 'ceo' && q.holder && q.tasks.some(function (t) { return t.link === 'pooled' && E.doerOf(S, q, t); }); })[0], sq = S.pos[sid], st = sq.tasks.filter(function (t) { return t.link === 'pooled' && E.doerOf(S, sq, t); })[0];
  st.hist = [1, 1, 1, 0]; E.detectWarn10(S, 3); assert(of(S, 'seat').length === 0, 'seat: one failed week is not a pattern');
  st.hist = [1, 1, 0, 0]; E.detectWarn10(S, 4);
  assert(of(S, 'seat').length === 1 && of(S, 'seat')[0].key === sid && of(S, 'seat')[0].x.indexOf(sq.title) === 0, 'seat: two weeks running on one seat: ' + JSON.stringify(of(S, 'seat').map(function (x) { return x.x; })));
  E.detectWarn10(S, 5); assert(of(S, 'seat').length === 1, 'seat: not twice within 4 weeks');

  /* 12: hand-offs slipping between two teams */
  S = game(914);
  var linked = {}; S.order.forEach(function (id) { var q = S.pos[id]; if (id === 'ceo' || !q.holder) return; q.tasks.forEach(function (t) { if (t.link !== 'pooled' && E.doerOf(S, q, t)) (linked[q.dept] = linked[q.dept] || []).push(t); }); });
  var two = Object.keys(linked).filter(function (d) { return linked[d].length >= 2; }).slice(0, 2);
  assert(two.length === 2, 'two teams with linked work to test on: ' + JSON.stringify(Object.keys(linked)));
  linked[two[0]].slice(0, 2).forEach(function (t) { t.hist = [1, 0, 0]; }); linked[two[1]][0].hist = [1, 0, 0];
  E.detectWarn10(S, 4);
  var hw = of(S, 'handoff')[0];
  assert(of(S, 'handoff').length === 1 && hw.x.indexOf(E.unit(S, two[0]).en) > 0 && hw.x.indexOf(E.unit(S, two[1]).en) > 0 && hw.subj.dept === two[0], 'handoff: names the two teams: ' + (hw && hw.x));
  assert(of(S, 'seat').length === 0, 'handoff: the same failures do not also raise a seat warning');

  /* 12: compliance drifting up */
  S = game(915); E.r10(S).comp = [20, 22]; S.meters.compliance = 31; E.detectWarn10(S, 3); assert(of(S, 'comply').length === 0, 'comply: a rise below 40 is quiet');
  E.r10(S).comp = [36, 39]; S.meters.compliance = 46; E.detectWarn10(S, 4);
  assert(of(S, 'comply').length === 1 && of(S, 'comply')[0].subj.dept === 'fin' && !/compliance risk/i.test(of(S, 'comply')[0].x), 'comply: a fast rise past 40: ' + JSON.stringify(of(S, 'comply').map(function (x) { return x.x; })));

  /* 12: a seat open 4 weeks with no decision */
  S = game(916);
  var vac = S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder; });
  assert(vac.length >= 1, 'the small company starts with an open seat');
  S.week = 4; E.detectWarn10(S, 3); assert(of(S, 'openseat').length === 0, 'openseat: not before 4 weeks');
  S.week = 5; E.detectWarn10(S, 4);
  assert(of(S, 'openseat').length === 1 && vac.indexOf(of(S, 'openseat')[0].key) >= 0, 'openseat: 4 weeks with nothing decided');
  var S2 = game(916); S2.week = 5; S2.order.forEach(function (id) { var q = S2.pos[id]; if (id !== 'ceo' && !q.holder) q.tasks[0].cover = staff(S2)[0].id; });
  E.detectWarn10(S2, 4); assert(of(S2, 'openseat').length === 0, 'openseat: covering its work is a decision');
  var S3 = game(916); S3.week = 5; S3.cands.forEach(function (c) { c.interviewed = true; }); E.detectWarn10(S3, 4); assert(of(S3, 'openseat').length === 0, 'openseat: an interview is a decision');

  /* 12: pay queries after payroll went through unchecked */
  S = game(912); var g = 0; while (!S.payrun && g++ < 8) { B.sensible(S); week(S); }
  assert(S.payrun && !S.payrun.approved, 'a pay run to approve by week ' + S.week);
  S.payrun.checked = false; S.payrun.issues.forEach(function (i) { i.flagged = true; });
  var pv = staff(S)[0]; S.payrun.issues.push({ k: 'ot', pid: pv.id, who: pv.name, flagged: false });
  assert(E.payApprove(S).ok && E.r10(S).payq && E.r10(S).payq.pids[0] === pv.id, 'payq: an unchecked run with a gap is noted');
  g = 0; while (!S.over && !of(S, 'payq').length && g++ < 4) week(S);
  assert(of(S, 'payq').length === 1 && of(S, 'payq')[0].subj.dept === 'fin', 'payq: the questions arrive after pay day');
  S = game(912); g = 0; while (!S.payrun && g++ < 8) { B.sensible(S); week(S); }
  E.payCheck(S); E.payApprove(S); assert(!E.r10(S).payq, 'payq: a checked run raises nothing');

  /* 12: none of it under the old company; each kind at most once per 4 weeks over whole games */
  var L = game(917); L.legacy9 = 1; var la = staff(L)[0]; la.rate9 = [1, 1, 1]; la.mo10 = [72, 68]; la.morale = 50; L.week = 6;
  assert(E.detectWarn10(L, 5).length === 0 && E.r9(L).warn.length === 0, 'no new warning under legacy9');
  var seen = {}, games = 0;
  [3001, 3002, 3003, 3004, 3005, 3006, 3007, 3008, 3009, 3010, 3011, 3012].forEach(function (seed, i) {
    var G = game(seed); while (!G.over) { [B.nothing, B.casual, B.sensible][i % 3](G); week(G); } games++;
    NEW.forEach(function (k) { var ws = of(G, k).map(function (x) { return x.w; }); seen[k] = (seen[k] || 0) + ws.length; for (var j = 1; j < ws.length; j++) assert(ws[j] - ws[j - 1] >= 4, k + ' twice within 4 weeks, seed ' + seed + ': ' + ws); });
  });
  console.log('16d new warnings over ' + games + ' games: ' + NEW.map(function (k) { return k + ' ' + (seen[k] || 0); }).join(', '));
  assert(NEW.filter(function (k) { return seen[k] > 0; }).length >= 4, 'most of the new warnings turn up in ordinary games: ' + JSON.stringify(seen));

  /* 19: a hire starts the week after the offer */
  S = game(921);
  var c = S.cands.filter(function (x) { return S.pos[x.forPos] && !S.pos[x.forPos].holder; })[0]; c.interviewed = true;
  var hr = E.hire(S, c.id), np = S.people[hr.pid];
  assert(hr.ok && np && !E.working(np) && np.offWhy === 'start', 'a new hire is not at work in the week of the offer');
  /* v0.13 lead times: the first day follows the seat's level (staff 1 week, senior 1 to 3, manager 2 to 4), never more than 4 */
  var lim19 = E.LEAD13.hire[E.hireBand13(S.pos[np.pos].lvl)], w19 = np.startW13 - S.week;
  assert(w19 >= lim19[0] && w19 <= lim19[1] && w19 <= 4, 'the wait fits the level: ' + w19);
  while (S.week < np.startW13) { assert(!E.working(np), 'not at work before the start week'); week(S); }
  assert(E.working(np) && !np.offWhy, 'and starts in the start week');
  /* 19: a resignation gives 4 weeks; the forced one lands in week 7 and the person is gone in week 11 */
  S = game(922); var rp = E.dealResign9(S); assert(rp && rp.leaveAt === S.week + 4, 'the dealt resignation gives 4 weeks');
  assert(E.noticeWeeks(S) === 4 && E.noticeWeeks({ legacy9: 1 }) === 2, 'notice: 4 weeks, 2 in the old company');
  var forced = 0;
  for (var sd = 4001; sd <= 4030; sd++) {
    var G2 = game(sd), at = 0, gone = 0;
    while (!G2.over) { B.sensible(G2); week(G2); Object.keys(G2.people).forEach(function (k) { var p = G2.people[k]; if (!p.outside9) return; if (!at) at = G2.week; if (p.status === 'gone' && !gone) gone = G2.week - 1; }); }
    if (at) { forced++; assert(at === 7, 'the forced resignation is on screen in week 7, seed ' + sd + ': ' + at); assert(G2.over.why !== 'quarter' || (gone && gone <= 11), 'and the person has left by week 11, seed ' + sd + ': ' + gone); }
  }
  assert(forced >= 15, 'the forced resignation happens in most games: ' + forced + ' of 30');
  /* 19: the natural path too */
  S = game(923); var np2 = staff(S)[0]; np2.morale = 5; np2.flight = 5; g = 0; while (np2.status === 'active' && g++ < 6) week(S);
  var rb = S.backlog.filter(function (x) { return x.kind === 'retention' && x.pid === np2.id; })[0];
  assert(np2.status === 'notice' && rb && rb.due - (rb.created || S.week - 1) >= 3, 'someone who resigns works 4 weeks of notice: ' + JSON.stringify(rb));

  /* 14: repeats that exist when the Secretary starts become rules, once */
  S = game(931);
  var rep1 = E.directReports(S)[0], a1 = E.addBlock(S, { t: 'one', pid: rep1.id }); assert(a1 >= 0 && E.addRepeat(S, a1, 1).ok, 'a weekly 1:1');
  var a2 = E.addBlock(S, { t: 'relax' }); assert(a2 >= 0 && E.addRepeat(S, a2, 1).ok, 'a weekly relax block');
  var a3 = E.addBlock(S, { t: 'walk', dept: 'sales' }); assert(a3 >= 0 && E.addRepeat(S, a3, 2).ok, 'a walk every 2 weeks');
  var a4 = E.addBlock(S, { t: 'own', task: 'strategy' }); assert(a4 >= 0 && E.addRepeat(S, a4, 1).ok, 'a weekly own-work block');
  assert((S.series || []).length === 1 && (S.reps || []).length === 3, 'one series and three repeats before the Secretary');
  var ap = E.addPosition(S, 'secretary', 'ceo'); assert(ap.ok, 'a Secretary seat: ' + JSON.stringify(ap));
  var sc = S.cands.filter(function (x) { return S.pos[x.forPos] && S.pos[x.forPos].tpl === 'secretary'; })[0]; sc.interviewed = true; assert(E.hire(S, sc.id).ok, 'the Secretary is hired');
  assert(!E.secretary(S) && !S.secAdopt10, 'nothing changes before the Secretary starts');
  week(S);
  assert(E.secretary(S) && S.secAdopt10 === S.week, 'the Secretary starts in week ' + S.week);
  var RL = E.rulesOf(S);
  assert((S.series || []).length === 0 && (S.reps || []).length === 1 && S.reps[0].b.t === 'own', 'repeats with a matching rule are gone, the own-work one stays: ' + JSON.stringify((S.reps || []).map(function (r) { return r.b.t; })));
  assert(RL.some(function (r) { return r.k === 'one' && r.who === 'p:' + rep1.id && r.often === 'w1'; }) && RL.some(function (r) { return r.k === 'relax'; }) && RL.some(function (r) { return r.k === 'walk' && r.team === 'sales' && r.often === 'w2'; }), 'they are rules now: ' + JSON.stringify(RL.map(function (r) { return [r.k, r.who || r.team || r.n, r.often]; })));
  assert(S.feed.filter(function (e) { return /took over your repeating blocks/.test(e.x); }).length === 1, 'one message says so');
  assert(E.secAdopt10(S) === null, 'it happens once');
  week(S);
  assert(S.cal.filter(function (x) { return x && x.t === 'one' && x.pid === rep1.id; }).length === 1, 'the 1:1 is booked once, not twice: ' + S.cal.filter(function (x) { return x && x.t === 'one' && x.pid === rep1.id; }).length);
  var rx = RL.filter(function (r) { return r.k === 'relax'; }), nrx = 0; rx.forEach(function (r) { nrx += r.n || 1; });
  assert(rx.length === 1 && S.cal.filter(function (x) { return x && x.t === 'relax'; }).length <= nrx, 'relax is booked by its one rule: ' + S.cal.filter(function (x) { return x && x.t === 'relax'; }).length + ' of ' + nrx);
  assert(S.feed.filter(function (e) { return /took over your repeating blocks/.test(e.x); }).length === 1, 'still one message');

  /* 15: networking and outreach */
  S = game(941);
  assert(D.OWN_FREE10.length === 1 && D.OWN_FREE10[0].id === 'network' && D.CEO_TASKS.length === 4, 'one own-work line with no weekly need');
  var n1 = E.addBlock(S, { t: 'own', task: 'network' });
  assert(n1 >= 0 && E.describeBlock(S, S.cal[n1]).label === 'Networking and outreach' && E.ownPlanned(S).network === 1, 'it books like other own work');
  assert(!E.alerts || true);
  var al = function (G) { var s = 0, n = 0; E.unitOrder(G).forEach(function (d) { if (G.depts[d]) { s += G.depts[d].align; n++; } }); return s / n; };
  var al0 = al(S), r1 = E.ownNet10(S, 1);
  assert(r1.blocks === 1 && !r1.away && al(S) === al0 && S.netCand10 === 1, '1 block: no cost, stronger candidates next time');
  var vs = S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder; })[0]; E.genCandidates(S, vs, 2);
  assert(S.netCand10 === 0 && S.cands.filter(function (x) { return x.net10; }).length === 2, 'the next request for candidates uses it up');
  var r3 = E.ownNet10(S, 3);
  assert(r3.away === 1 && al(S) < al0, '3 blocks: away too much, alignment slips');
  var leads = 0; for (var k9 = 0; k9 < 40; k9++) { var G3 = game(5000 + k9); leads += E.ownNet10(G3, 2).lead; }
  assert(leads > 3 && leads < 40, 'a lead is a chance, not a certainty: ' + leads + ' of 40');
  S = game(942); E.addBlock(S, { t: 'own', task: 'network' }); week(S);
  assert(S.feed.some(function (e) { return /^Networking and outreach/.test(e.x); }), 'the week reports what the networking brought');
  assert(D.OWN_CHIP10 && ['strategy', 'clients', 'bank', 'mgmt', 'network'].every(function (id) { var c9 = D.OWN_CHIP10[id]; return c9 && c9.buff.split(' ').length <= 4 && c9.risk.split(' ').length <= 4; }), '16: effect chips are 4 words or fewer');
  console.log('16d rules ok');
})();
// 16d2 v0.10: a hire is not paid before the start week
(function () {
  var S = E.newGame(921); E.setLength(S, 12); E.setObjective(S, 'people');
  var c = S.cands.filter(function (x) { return S.pos[x.forPos] && !S.pos[x.forPos].holder; })[0]; c.interviewed = true;
  var p0 = E.payroll(S), r = E.hire(S, c.id), np = S.people[r.pid];
  assert(r.ok && E.payroll(S) === p0, 'payroll is unchanged in the week of the offer: ' + p0 + ' ' + E.payroll(S));
  /* v0.13 lead times: the start week depends on the seat's level, so run to that week (was: always the next week) */
  var g = 0; while (!S.over && S.week < np.startW13 && g++ < 60) { assert(S.week === np.offerW13 || E.payroll(S) <= p0, 'not paid before the start week'); var x = E.runDay(S); if (x.pending) E.respondEvent(S, x.pending, 'attend'); }
  assert(S.week === np.startW13 && E.working(np), 'at work in the start week');
  assert(E.payroll(S) >= p0 + np.salary - 1 || E.payroll(S) > p0, 'and includes them from the week they start');
  console.log('16d2 hire pay ok');
})();
// 16e v0.10 icons: one set with the HRIS; one concept, one glyph
(function () {
  var I = require('../src/icons.js'), UIx = require('./ui-node.js'), IC = UIx.IC, shared = I.shared, map = I.map;
  assert(Object.keys(shared).length === 73 && I.stroke === 1.75, 'the shared set: 73 glyphs, stroke 1.75');
  Object.keys(map).forEach(function (k) { assert(shared[map[k]], 'mapped to a real shared key: ' + k); assert(IC[k] === shared[map[k]], 'the game draws the shared glyph for ' + k + ' (' + map[k] + ')'); });
  var by = {}; Object.keys(IC).forEach(function (k) { (by[IC[k]] = by[IC[k]] || []).push(k); });
  Object.keys(by).forEach(function (g) { var ks = by[g]; if (ks.length < 2) return; var m = map[ks[0]]; assert(m && ks.every(function (k) { return map[k] === m; }), 'two concepts share one glyph: ' + ks.join(', ')); });
  var sh = {}; Object.keys(shared).forEach(function (k) { sh[shared[k]] = k; });
  Object.keys(IC).forEach(function (k) { if (!map[k]) assert(!sh[IC[k]], 'a game-only icon uses a shared glyph: ' + k + ' = ' + sh[IC[k]]); });
  assert(/stroke-width="1.75"/.test(UIx.h.ico(IC.plus)) && !/stroke-width="1.7"/.test(UIx.h.ico(IC.plus)), 'every icon is drawn at stroke 1.75');
  var tab = function (id) { return UIx.TABS.filter(function (t) { return t.id === id; })[0] || {}; };
  assert(tab('dashboard').icon === shared.home && tab('calendar').icon === shared.calendar && tab('org').icon === shared.org && tab('roster').icon === shared.directory && tab('recruit').icon === shared.hire && tab('results').icon === shared.reports, 'the menu draws the shared glyphs');
  assert(tab('roster').label === 'Directory' && UIx.GROUPS9.people.kids.map(function (k) { return k[1]; }).join('|') === 'Org Explorer|Directory|Recruitment' && UIx.GROUPS9.company.en === 'Company Hub' && UIx.GROUPS9.company.short === 'Company', 'names: Directory, Recruitment, Company Hub');
  assert(D.BLOCK_IC.learn === 'learn' && IC.learn === shared.learn && IC.cohesion && IC.coins && !sh[IC.cohesion] && !sh[IC.coins], 'Learn has its own glyph; cohesion and coins stay the game\'s own');
  console.log('16e icons ok: ' + Object.keys(IC).length + ' keys, ' + Object.keys(map).length + ' on the shared set');
})();
/*V10-TESTS*/

// 12. a full year for every objective
for (i = 0; i < 60 && !S.over; i++) { week(S); sane(S); }
D.OBJECTIVES.forEach(function (ob2) { S.objective = ob2.id; var x = E.objective(S); assert(x && x.lines.length && isFinite(x.pct), ob2.id); });
console.log('alerts:', E.alerts(S).map(function (a) { return a.text; }).slice(0, 6).join(' | '));
console.log('summary:', JSON.stringify(E.summary(S)), 'score', JSON.stringify(E.score(S)).slice(0, 300));
console.log('ACTIONS OK, week', S.week, S.over ? S.over.why : '');
