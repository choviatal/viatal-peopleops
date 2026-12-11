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

if (require.main === module && (only === 'lead' || only === 'seat')) console.log('THEORY OK: ' + n + ' checks');
module.exports = { ok: ok, want: want, game: game, week: week, people: people, count: function () { return n; } };
