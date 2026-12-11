/* The four test players used by the balance test. */
'use strict';
var D = require('../src/data.js');
var E = require('../src/engine-core.js');
require('../src/engine-week.js');
require('../src/engine-hub.js'); require('../src/engine-insight.js'); require('../src/engine-more.js'); require('../src/engine-v5.js'); require('../src/engine-v6.js'); require('../src/engine-v7.js'); require('../src/engine-v8.js'); require('../src/engine-v9.js'); require('../src/engine-v10.js'); ['engine-lead.js', 'engine-theory.js', 'engine-people13.js', 'engine-report13.js'].forEach(function (f13) { try { require('../src/' + f13); } catch (e13) { if (e13.code !== 'MODULE_NOT_FOUND') throw e13; } });   /* v0.13 rule files */

function nothing(S) {            /* touches nothing at all */
  S.tpl = S.tpl.map(function () { return null; });
  for (var i = 0; i < 20; i++) if (S.cal[i] && S.cal[i].t !== 'event' && S.cal[i].t !== 'mand') S.cal[i] = null;
  S.inbox.forEach(function (it) { if (!it.done) E.respondEvent(S, it.id, 'skip'); });
}
function autopilot(S) {          /* keeps the starting standing week (own work only), attends events, interviews one candidate and hires them, ignores people */
  S.order.forEach(function (id) {
    var q = S.pos[id]; if (id === 'ceo' || q.holder) return; var cs = S.cands.filter(function (x) { return x.forPos === id; }); if (!cs.length || S.cash < 300000) return;
    var done = cs.filter(function (x) { return x.interviewed; });
    if (done.length) E.hire(S, done[0].id); else if (!S.cal.some(function (b) { return b && b.t === 'interview' && b.cid === cs[0].id; })) E.addBlock(S, { t: 'interview', cid: cs[0].id });
  });
  if (S.payrun && !S.payrun.approved) E.payApprove(S);   /* signs whatever Finance sends */
}

function casual(S) {            /* a first-timer: own work, answers what lands on the desk, one 1:1 a week */
  E.clearWeek(S);
  function put(b) { return E.addBlock(S, b) >= 0; }
  var own = { strategy: 2, clients: 2, bank: 1, mgmt: 1 };
  Object.keys(own).forEach(function (k) { for (var i = 0; i < own[k]; i++) put({ t: 'own', task: k }); });
  S.backlog.slice().forEach(function (x) {
    if (x.kind === 'support') { E.decide(S, x.id, true); return; }
    if (x.kind === 'payroll') { E.payApprove(S); return; }
    var n = x.kind === 'union' ? x.blocks - x.done : 1;
    var b = E.backlogBlock(S, x, { grant: E.payGap(S, S.people[x.pid] || S.people.ceo) < -.1, counter: false });
    for (var i = 0; i < n; i++) if (E.backlogPlanned(S, x) < n) put(b);
  });
  S.order.forEach(function (id) {
    var q = S.pos[id]; if (id === 'ceo' || q.holder) return;
    var cs = S.cands.filter(function (x) { return x.forPos === id; }); if (!cs.length) return;
    var done = cs.filter(function (x) { return x.interviewed; });
    if (done.length) E.hire(S, done[0].id); else put({ t: 'interview', cid: cs[0].id });
  });
  if (S.meters.uncertainty > 50) put({ t: 'townhall' });
  var dr = E.directReports(S).sort(function (a, b) { return a.trustCeo - b.trustCeo; });
  if (dr[0]) put({ t: 'one', pid: dr[0].id });
}

function sensible(S) {           /* a reasonable first-time player */
  var c = S.people.ceo, ppl = E.people(S), week = S.week;
  E.clearWeek(S);
  function put(b) { return E.addBlock(S, b) >= 0; }
  var own = { strategy: 2, clients: 2, bank: 1, mgmt: 1 };
  Object.keys(own).forEach(function (k) { for (var i = 0; i < own[k]; i++) put({ t: 'own', task: k }); });
  /* backlog first */
  S.backlog.slice().forEach(function (x) {
    if (x.kind === 'support' && x.what === 'train') { E.decideTrain(S, x.id, S.cash > 1500000 ? 'approve' : 'coach'); return; }
    if (x.kind === 'support' && x.what === 'case') { E.decideCase(S, x.id, { offer: E.payGap(S, S.people[x.pid]) < -.05 ? 'counter' : 'talk', credit: 'private', family: 'approve', breakdown: 'home', praise: 'private', leak: 'explain', hidden: 'own', side: 'talk', tone: 'coach', merit: 'half' }[x.ev]); return; }
    if (x.kind === 'support') { if (x.what === 'headcount') { E.decide(S, x.id, E.teamLoad(S, x.seat).real); return; } var nm = S.people[x.pid2]; E.decide(S, x.id, !!nm && (nm.lastRate == null ? 1 : nm.lastRate) >= .8); return; }
    if (x.kind === 'payroll') { if (E.payCatch(S) < .75 && put({ t: 'paycheck' })) E.payCheck(S); E.payApprove(S); return; }
    var n = x.kind === 'union' ? x.blocks - x.done : 1;
    var b = E.backlogBlock(S, x, { grant: E.payGap(S, S.people[x.pid] || c) < -.08, counter: true });
    for (var i = 0; i < n; i++) if (E.backlogPlanned(S, x) < n) put(b);
  });
  /* hiring: interview the best-looking candidate, then hire */
  S.order.forEach(function (id) {
    var q = S.pos[id]; if (id === 'ceo' || q.holder) return;
    var cs = S.cands.filter(function (x) { return x.forPos === id; }); if (!cs.length) return;
    var done = cs.filter(function (x) { return x.interviewed; });
    if (done.length) {
      done.sort(function (a, b) { return bad(a) - bad(b); });
      if (bad(done[0]) === 0 || done.length >= 2) { E.hire(S, done[0].id); return; }
    }
    var next = cs.filter(function (x) { return !x.interviewed; })[0]; if (next) put({ t: 'interview', cid: next.id });
    function bad(cd) { return cd.person.seen.filter(function (t) { return D.TRAIT[t].tone === 'bad'; }).length; }
  });
  if (S.meters.uncertainty > 40 || week - (S.lastTownhall || 0) > 7) put({ t: 'townhall' });
  /* a break when it is getting too much, and one problem a week handed to the best problem-solver */
  if (c.stress > 62) put({ t: 'relax' });
  var prob = S.feed.filter(function (e) { return E.fixable(S, e); }).pop();
  if (prob) { var solver = ppl.filter(function (p) { return E.working(p) && p.status === 'active' && E.loadOf(S, p) < 1.05; }).sort(function (a, b) { return E.fixOdds(S, b, prob) - E.fixOdds(S, a, prob); })[0]; if (solver) E.fixAssign(S, prob.n, solver.id); }
  /* one 1:1 a week rotating through direct reports, one walk, one coach */
  var dr = E.directReports(S).sort(function (a, b) { return a.trustCeo - b.trustCeo; });
  if (dr[0]) put({ t: 'one', pid: dr[0].id });
  if (dr[1] && week % 2 === 0) put({ t: 'one', pid: dr[1].id });
  var depts = D.DEPT_ORDER.slice().sort(function (a, b) { return S.depts[a].align - S.depts[b].align; });
  put({ t: 'walk', dept: depts[0] });
  /* coach the weakest leadership skill among heads */
  var best = null;
  dr.forEach(function (p) { ['led', 'coa', 'com'].forEach(function (s) { var l = E.sk(p, s); if (!best || l < best.l) best = { p: p, s: s, l: l }; }); });
  if (best && best.l < 4) put({ t: 'coach', pid: best.p.id, skill: best.s });
  /* learn a practice when someone can teach it */
  var learn = D.SKILLS.filter(function (s) { return S.practices[s.id].tier === 1 && E.enablerFor(S, s.id); })[0];
  if (learn && E.nextFree(S, 0) >= 0 && S.cal.filter(function (b) { return !b; }).length > 4) put({ t: 'learn', skill: learn.id });
  /* pay: fix the worst gap once a month, buy cheap upgrades when rich */
  if (week % 4 === 1) {
    var worst = ppl.filter(function (p) { return p.status === 'active'; }).sort(function (a, b) { return E.payGap(S, a) - E.payGap(S, b); })[0];
    if (worst && E.payGap(S, worst) < -.07 && S.cash > 800000) E.raise(S, worst.id, .08);
    ['it1', 'quiet', 'pantry', 'rooms', 'hris'].forEach(function (u) { if (!E.up(S, u, 'hq') && S.cash > 2600000 && !E.canBuy(S, u).err) E.buyUpgrade(S, u); });
    if (!E.pol(S, 'hq', 'comms')) E.togglePolicy(S, 'comms');
    if (!E.pol(S, 'hq', 'handover')) E.togglePolicy(S, 'handover');
  }
  /* cover open tasks with the least loaded teammate */
  S.order.forEach(function (id) {
    var q = S.pos[id]; if (id === 'ceo' || q.holder) return;
    q.tasks.forEach(function (t) {
      if (t.cover && E.working(S.people[t.cover])) return;
      var mates = E.deptMembers(S, q.dept).filter(E.working).sort(function (a, b) { return E.loadOf(S, a) - E.loadOf(S, b); });
      if (mates[0] && E.loadOf(S, mates[0]) < 1.05) E.setCover(S, t.id, mates[0].id);
    });
  });
}

/* v0.7: a player who builds the team: the sensible week, plus coaching the heads' judgement, keeping pay at market, and room to sit */
function builder(S) {
  sensible(S);
  var heads = E.MEET_TEAMS.map(function (d) { return E.dirHead(S, d); }).filter(function (h) { return h && E.working(h); });
  var weak = heads.filter(function (h) { return E.sk(h, 'dec') < 4; }).sort(function (a, b) { return E.sk(a, 'dec') - E.sk(b, 'dec'); })[0];
  if (weak) E.addBlock(S, { t: 'coach', pid: weak.id, skill: 'dec' });
  if (S.week % 2 === 0) { var worst = E.people(S).filter(function (p) { return p.status === 'active' && p.id !== 'ceo'; }).sort(function (a, b) { return E.payGap(S, a) - E.payGap(S, b); })[0]; if (worst && E.payGap(S, worst) < -.07 && S.cash > 1200000) E.raise(S, worst.id, .08); }
  if (E.headAt(S, 'hq') > E.officeCap(S, 'hq') && S.cash > 2500000) E.upgradeOffice(S, 'hq');
}

module.exports = { nothing: nothing, autopilot: autopilot, casual: casual, sensible: sensible, builder: builder };
