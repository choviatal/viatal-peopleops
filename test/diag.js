'use strict';
var D = require('../src/data.js'), E = require('../src/engine-core.js'); require('../src/engine-week.js'); require('../src/engine-hub.js'); require('../src/engine-insight.js');
var B = require('./bots.js');
var which = process.argv[2] || 'casual', seed = +(process.argv[3] || 7919);
var pol = B[which];
var S = E.newGame(seed), g = 0;
while (!S.over && g++ < 60) {
  pol(S); var w = S.week, g2 = 0;
  while (!S.over && S.week === w && g2++ < 12) { var r = E.runDay(S); if (r.pending) E.respondEvent(S, r.pending, which === 'nothing' ? 'skip' : 'attend'); }
  var h = S.history[S.history.length - 1];
  if (w % 4 === 0 || S.over) {
    var ppl = E.people(S), tm = 0, mm = 0, ef = 0, ld = 0; ppl.forEach(function (p) { tm += E.teamMult(S, p.dept, 'reciprocal'); mm += E.mgrMult(S, p); ef += E.effortMult(S, p); ld += p.wk ? E.loadOf(S, p) : 0; });
    console.log('w' + w + ' cash ' + (h.cash / 1e6).toFixed(2) + ' sales ' + Math.round(h.sales / 1e3) + ' cap ' + Math.round(h.cap / 1e3) + ' rev ' + Math.round(h.rev / 1e3) + ' cost ' + Math.round(h.cost / 1e3) + ' backlog ' + Math.round(h.backlog / 1e3)
      + ' dem ' + h.demand.toFixed(2) + ' sat ' + h.sat.toFixed(0) + ' kc ' + S.meters.keyClient.toFixed(0) + ' ok ' + h.ok + '/' + (h.ok + h.fail) + ' open ' + h.open
      + ' tm ' + (tm / ppl.length).toFixed(2) + ' mm ' + (mm / ppl.length).toFixed(2) + ' ef ' + (ef / ppl.length).toFixed(2) + ' load ' + (ld / ppl.length).toFixed(2)
      + ' mor ' + h.morale.toFixed(0) + ' str ' + h.stress.toFixed(0) + ' al ' + h.align.toFixed(0) + ' unc ' + h.unc.toFixed(0) + ' pay ' + S.idx.pay.toFixed(3) + ' price ' + S.idx.price.toFixed(3));
  }
}
console.log(S.over, 'left', S.left, 'hired', S.hired);
console.log(S.feed.filter(function (f) { return f.t === 'bad' || f.t === 'event'; }).slice(0, 45).map(function (f) { return 'w' + f.w + ' ' + f.x; }).join('\n'));
