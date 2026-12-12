/* People Ops v0.13 (Build 9, section 4): lead times. A rule change, not a theory.
   Nothing is ready the moment you pay for it. The cost is paid on order; the effect and the upkeep start in the ready week; an order cannot be cancelled.
   No lead time is longer than 4 weeks, because the playtest runs 12 weeks. Old saves: anything already bought stays ready. */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = root.PO || require('./engine-core.js');
  /* v0.13 has its own random stream, seeded from the game seed. It is the game's randomness (same seed, same game) but it leaves the older
     stream exactly as it was, so everything v0.12 rolled still rolls the same way. */
  E.rnd13 = function (S) {
    if (S.rs13 == null) S.rs13 = ((S.seed | 0) ^ 0x13C0FFEE) | 0;
    S.rs13 = (S.rs13 + 0x6D2B79F5) | 0; var t = S.rs13;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  function rnd(S) { return E.rnd13(S); }

  /* game values: weeks from order to ready */
  E.LEAD13 = {
    max: 4,
    up: { it1: 1, it2: 2, crm: 2, hris: 2, lms: 2, it3: 3, rooms: 1, pantry: 2, quiet: 2, trainroom: 2, canteen: 3 },
    office: { 1: 3, 2: 4 },          /* move to a medium office, to a large office */
    branch: 4,
    hire: { staff: [1, 1], senior: [1, 3], manager: [2, 4] },   /* weeks from an accepted offer to the first day: level 1 to 2, 3 to 4, 5 and up */
    letGoNotice: 4
  };
  E.leadOf13 = function (S, kind, id) {
    var L = E.LEAD13, w = kind === 'up' ? L.up[id] : kind === 'office' ? L.office[id] : kind === 'branch' ? L.branch : 0;
    return Math.max(0, Math.min(L.max, w || 0));
  };
  E.order13 = function (S, o) { S.orders13 = S.orders13 || []; S.orders13.push(o); return o; };
  E.ordered13 = function (S, kind, id, l) {
    return (S.orders13 || []).filter(function (o) { return !o.done && o.k === kind && (kind === 'branch' || (kind === 'up' ? o.id === id && (!D.UPGRADE[id].loc || o.l === (l || 'hq')) : o.l === (l || 'hq'))); })[0] || null;
  };
  E.ordersOpen13 = function (S) { return (S.orders13 || []).filter(function (o) { return !o.done; }); };
  /* the ready week has come: the thing starts working, and costing its upkeep, now */
  E.leadDue13 = function (S) {
    (S.orders13 || []).forEach(function (o) {
      if (o.done || o.ready > S.week) return;
      o.done = S.week;
      if (o.k === 'up') { E.installUpgrade13(S, o.id, o.l); var u = D.UPGRADE[o.id]; E.log(S, 'money', 'Ready' + (u.loc && o.l !== 'hq' ? ' at ' + E.locName(S, o.l) : '') + ': ' + u.en + ', ordered in week ' + o.w + '. Upkeep of ' + E.money(u.upkeep) + ' a month starts now.', { ic: 'cpu' }); }
      else if (o.k === 'office') E.moveOffice13(S, o.l, o.cost);
      else if (o.k === 'branch') E.openBranchNow13(S, o.city);
    });
  };

  /* hiring: the first day comes after the notice at their old job, which depends on the seat's level */
  E.hireBand13 = function (lvl) { return lvl >= 5 ? 'manager' : lvl >= 3 ? 'senior' : 'staff'; };
  E.hireLead13 = function (S, lvl) {
    var b = E.LEAD13.hire[E.hireBand13(lvl || 1)], w = b[0] === b[1] ? b[0] : b[0] + Math.floor(rnd(S) * (b[1] - b[0] + 1));
    return Math.max(1, Math.min(E.LEAD13.max, w));
  };
})(typeof window !== 'undefined' ? window : globalThis);
