/* Headless balance test: runs many companies with three kinds of player and prints where they end up. */
'use strict';
var D = require('../src/data.js');
var E = require('../src/engine-core.js');
require('../src/engine-week.js'); require('../src/engine-hub.js'); require('../src/engine-insight.js'); require('../src/engine-more.js'); require('../src/engine-v5.js'); require('../src/engine-v6.js'); require('../src/engine-v7.js'); require('../src/engine-v8.js'); require('../src/engine-v9.js'); require('../src/engine-v10.js'); ['engine-lead.js', 'engine-theory.js', 'engine-people13.js', 'engine-report13.js', 'engine-org13.js'].forEach(function (f13) { try { require('../src/' + f13); } catch (e13) { if (e13.code !== 'MODULE_NOT_FOUND') throw e13; } });   /* v0.13 rule files */

var B = require('./bots.js'), nothing = B.nothing, autopilot = B.autopilot, casual = B.casual, sensible = B.sensible, builder = B.builder;

function play(seed, policy, weeks) {
  var S = E.newGame(seed), marks = {};
  var guard = 0;
  while (!S.over && S.week <= weeks && guard++ < 400) {
    policy(S);
    S.usedSum = (S.usedSum || 0) + S.cal.filter(Boolean).length;
    var w = S.week, g2 = 0;
    while (!S.over && S.week === w && g2++ < 12) {
      var r = E.runDay(S);
      if (r.pending) { var it = S.inbox.filter(function (x) { return x.id === r.pending; })[0]; if (policy !== nothing) E.respondEvent(S, it.id, 'attend'); else E.respondEvent(S, it.id, 'skip'); }
    }
    if ([13, 26, 39, 52].indexOf(w) >= 0 && S.history.length) marks[w] = S.history[S.history.length - 1];
  }
  return { S: S, marks: marks };
}
function avg(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : NaN; }
function fmt(n) { return isNaN(n) ? '   -  ' : (n / 1e6).toFixed(2) + 'M'; }

var N = +process.argv[2] || 40;
[['nothing', nothing], ['autopilot', autopilot], ['casual', casual], ['sensible', sensible], ['builder', builder]].forEach(function (pp) {
  var res = []; for (var s = 1; s <= N; s++) res.push(play(s * 7919, pp[1], 52));
  var alive = res.filter(function (r) { return !r.S.over || r.S.over.why === 'year'; }).length;
  var dead = res.filter(function (r) { return r.S.over && r.S.over.why === 'cash'; }).map(function (r) { return r.S.over.week; });
  console.log('\n== ' + pp[0] + ' ==  survived the year: ' + alive + '/' + N + (dead.length ? '   bankrupt at week (avg) ' + avg(dead).toFixed(0) + ' (min ' + Math.min.apply(null, dead) + ')' : ''));
  [13, 26, 39, 52].forEach(function (w) {
    var hs = res.map(function (r) { return r.marks[w]; }).filter(Boolean);
    if (!hs.length) return;
    console.log('  wk' + w + ' n=' + hs.length + ' cash ' + fmt(avg(hs.map(function (h) { return h.cash; }))) + ' rev/wk ' + Math.round(avg(hs.map(function (h) { return h.rev; })) / 1000) + 'k cost/wk ' + Math.round(avg(hs.map(function (h) { return h.cost; })) / 1000) + 'k'
      + ' morale ' + avg(hs.map(function (h) { return h.morale; })).toFixed(0) + ' stress ' + avg(hs.map(function (h) { return h.stress; })).toFixed(0)
      + ' align ' + avg(hs.map(function (h) { return h.align; })).toFixed(0) + ' coh ' + (avg(hs.map(function (h) { return h.coh; })) * 100).toFixed(0)
      + ' sat ' + avg(hs.map(function (h) { return h.sat; })).toFixed(0) + ' unc ' + avg(hs.map(function (h) { return h.unc; })).toFixed(0)
      + ' head ' + avg(hs.map(function (h) { return h.head; })).toFixed(1) + ' ok% ' + (100 * avg(hs.map(function (h) { return h.ok / (h.ok + h.fail); }))).toFixed(0));
  });
  var sc = res.map(function (r) { return E.score(r.S); });
  console.log('  score business ' + avg(sc.map(function (x) { return x.business; })).toFixed(0) + ' people ' + avg(sc.map(function (x) { return x.people; })).toFixed(0)
    + '  left ' + avg(res.map(function (r) { return r.S.left; })).toFixed(1) + ' hired ' + avg(res.map(function (r) { return r.S.hired; })).toFixed(1)
    + ' backlogItems ' + avg(res.map(function (r) { return r.S.nBacklog || 0; })).toFixed(1) + ' blocksUsed/wk ' + avg(res.map(function (r) { return (r.S.usedSum || 0) / Math.max(1, r.S.history.length); })).toFixed(1) + ' practices ' + avg(sc.map(function (x) { return x.tiers; })).toFixed(1)
    + ' compliance ' + avg(res.map(function (r) { return r.S.meters.compliance; })).toFixed(0) + ' ceoStress ' + avg(res.map(function (r) { return r.S.people.ceo.stress; })).toFixed(0));
});

/* v0.9: the 12-week event floor, every bot, 30 seeds; a company that runs out of cash before week 12 is listed apart */
(function () {
  var bad = [], games = 0, bust = 0;
  [['nothing', nothing], ['autopilot', autopilot], ['casual', casual], ['sensible', sensible], ['builder', builder]].forEach(function (pp) {
    var ok = 0, n = 0, b = 0;
    for (var s = 1; s <= 30; s++) {
      var S = E.newGame(s * 7919 + 13); E.setLength(S, 12); E.setObjective(S, 'people'); var g = 0;
      while (!S.over && g++ < 40) { pp[1](S); var w = S.week, g2 = 0; while (!S.over && S.week === w && g2++ < 12) { var r = E.runDay(S); if (r.pending) E.respondEvent(S, r.pending, pp[1] === nothing ? 'skip' : 'attend'); } }
      if (S.over && S.over.why === 'cash') { b++; continue; }
      n++; var c = E.floorCount9(S, 12), miss = Object.keys(E.FLOOR9).filter(function (k) { return c[k] < E.FLOOR9[k]; });
      if (miss.length) bad.push(pp[0] + ' seed ' + s + ': ' + miss.join(', ')); else ok++;
    }
    games += n; bust += b;
    console.log('floor ' + pp[0] + ': ' + ok + '/' + n + ' twelve-week games meet every floor' + (b ? ' (' + b + ' ran out of cash first)' : ''));
  });
  console.log(bad.length ? 'FLOOR MISSES: ' + bad.join(' | ') : 'FLOOR OK: ' + games + ' of ' + games + ' twelve-week games');
})();
/* v0.9: the 1-year game gets the same floor in its first 12 weeks (10 seeds, sensible bot) */
(function () {
  var ok = 0, n = 0;
  for (var s = 1; s <= 10; s++) {
    var S = E.newGame(s * 31 + 7); E.setObjective(S, 'revenue'); var g = 0;
    while (!S.over && S.week <= 13 && g++ < 40) { sensible(S); var w = S.week, g2 = 0; while (!S.over && S.week === w && g2++ < 12) { var r = E.runDay(S); if (r.pending) E.respondEvent(S, r.pending, 'attend'); } }
    n++; var c = E.floorCount9(S, 12); if (Object.keys(E.FLOOR9).every(function (k) { return c[k] >= E.FLOOR9[k]; })) ok++;
  }
  console.log('floor, first 12 weeks of the 1-year game: ' + ok + '/' + n);
})();
