"""v0.6 note 8 (rules): named clients, a sales pipeline, team directions set by the heads (or by you), and hooks into the money step.
Clients and directions draw from their own random stream (S.crng), so the rest of a seed plays out as before."""
from patchlib import rep, after, before, region, done

rep('engine-week.js', "    var sales = acc.sales * dem * S.idx.price * satF * kcF * (1 + acc.boost.sales + acc.boost.all);\n    var cap = acc.cap * (1 + acc.boost.delivery + acc.boost.all);",
    "    var sales = acc.sales * dem * S.idx.price * satF * kcF * (1 + acc.boost.sales + acc.boost.all) * (E.salesF ? E.salesF(S) : 1);\n    var cap = acc.cap * (1 + acc.boost.delivery + acc.boost.all) * (E.capF ? E.capF(S) : 1);", tag='money factors')
rep('engine-week.js', "    S.cash += delivered - cost;\n", "    S.cash += delivered - cost;\n    if (E.afterMoney) E.afterMoney(S, { sales: sales, cap: cap, delivered: delivered, dem: dem, cost: cost, acc: acc });\n", tag='afterMoney hook')

before('engine-v6.js', "  /*V6-RULES*/", r"""  /* ---------- Note 8: clients, the sales pipeline, and a direction for each team ---------- */
  /* a separate random stream for clients and directions (mulberry32) */
  function crnd(S) { var t = (S.crng = (S.crng + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  E.crnd = crnd;
  var CLIENT_NAMES = ['Siam Riverside Hotel', 'Chao Phraya Logistics', 'Lanna Fine Foods', 'Krungthep Clinic Group', 'Andaman Bay Resorts', 'Rattana Motors', 'Phuket Marine Supply', 'Isan Agro Co-op', 'Sukhumvit Dental Care',
    'Nakorn Steel Works', 'Baan Suan Developments', 'Mekong Trading House', 'Wiang Pharma', 'Ayutthaya Packaging', 'Saeng Thong Retail', 'Pattaya Event Hall', 'Chiang Mai Craft House', 'Thonburi Print Works', 'Korat Building Supply',
    'Hua Hin Wellness', 'Samut Seafood Export', 'Bang Na Electronics', 'Silom Law Partners', 'Ratchada Fitness', 'Khon Kaen Medical Centre', 'Lopburi Farms', 'Udon Auto Parts', 'Trang Rubber Trading', 'Songkhla Shipping', 'Rayong Plant Services'];
  function sellers(S) { return people(S).filter(function (p) { var q = posOf(S, p); return working(p) && p.status !== 'gone' && q && q.tasks.some(function (t) { return t.kind === 'sell'; }); }); }
  function ownerFor(S, big) {
    var ss = sellers(S); if (!ss.length) return null;
    var cnt = {}; (S.clients || []).forEach(function (c) { if (c.st === 'active' && c.owner) cnt[c.owner] = (cnt[c.owner] || 0) + 1; });
    ss.sort(function (a, b) { var ha = posOf(S, a).isMgr ? 1 : 0, hb = posOf(S, b).isMgr ? 1 : 0; return big ? hb - ha || (cnt[a.id] || 0) - (cnt[b.id] || 0) : (cnt[a.id] || 0) - (cnt[b.id] || 0) || ha - hb; });
    return ss[0].id;
  }
  function newName(S) { var used = {}; (S.clients || []).forEach(function (c) { used[c.name] = 1; }); var free = CLIENT_NAMES.filter(function (n) { return !used[n]; }); return free.length ? free[Math.floor(crnd(S) * free.length)] : 'Client ' + (S.clients.length + 1); }
  E.initClients = function (S) {
    S.crng = (S.seed * 2654435761) >>> 0; S.clients = [];
    var sell = 0; S.order.forEach(function (id) { S.pos[id].tasks.forEach(function (t) { if (t.kind === 'sell') sell += t.amt; }); });
    S.clientBase = Math.round(4 * sell * 1.06);
    var w = [], sum = 0; for (var i = 0; i < 9; i++) { var x = Math.pow(.78, i) * (.8 + crnd(S) * .4); w.push(x); sum += x; }
    w.forEach(function (x, i) { S.clients.push({ id: 'k' + (i + 1), name: newName(S), mo: Math.round(S.clientBase * x / sum / 1000) * 1000, sat: Math.round(55 + crnd(S) * 25), st: 'active', since: -Math.round(10 + crnd(S) * 150), owner: null }); });
    S.clients.forEach(function (c, i) { c.owner = ownerFor(S, i < 2); });
    for (var j = 0; j < 3; j++) S.clients.push(prospect(S, j === 0 ? 'proposal' : 'lead'));
    S.clientSeq = S.clients.length;
  };
  function prospect(S, st) { return { id: 'k' + ((S.clientSeq = (S.clientSeq || S.clients.length) + 1)), name: newName(S), mo: Math.round(S.clientBase * (.05 + crnd(S) * .06) / 1000) * 1000, sat: 0, st: st || 'lead', since: S.week, owner: null }; }
  E.activeClients = function (S) { return (S.clients || []).filter(function (c) { return c.st === 'active'; }); };
  E.clientsMonthly = function (S) { var s = 0; E.activeClients(S).forEach(function (c) { s += c.mo; }); return s; };
  /* repeat work follows the accounts you hold */
  E.clientF = function (S) { return S.clientBase ? clamp(E.clientsMonthly(S) / S.clientBase, .45, 1.8) : 1; };
  E.waitWeeks = function (S) { var H = S.history || [], last = H[H.length - 1]; return last && last.cap ? S.backlogTHB / last.cap : 0; };

  /* directions: three per team. fx: sales and capacity factors, satisfaction per week */
  E.DIRS = {
    sales: [{ id: 'new', en: 'New clients', tip: 'More leads and proposals. Current clients get a little less attention.' },
      { id: 'current', en: 'Current clients', tip: 'Clients stay happier and leave less. Fewer new deals.' },
      { id: 'bigger', en: 'Bigger deals', tip: 'Fewer, larger deals: a swing week either way.' }],
    delivery: [{ id: 'clear', en: 'Clear waiting work', tip: 'About 12% more delivered. Quality slips a little.' },
      { id: 'quality', en: 'Quality', tip: 'Clients notice the care. About 7% less delivered.' },
      { id: 'develop', en: 'Develop juniors', tip: 'Juniors grow faster. About 5% less delivered.' }],
    fin: [{ id: 'collect', en: 'Collections', tip: 'Cash comes in faster. Compliance work waits.' },
      { id: 'comply', en: 'Compliance', tip: 'Compliance risk comes down.' },
      { id: 'cost', en: 'Cost', tip: 'Small savings this week. The team finds it grinding.' }],
    hr: [{ id: 'hire', en: 'Hiring', tip: 'More candidates for open seats.' },
      { id: 'retain', en: 'Retention', tip: 'People are a little less likely to leave.' },
      { id: 'develop', en: 'Development', tip: 'Everyone grows a little in their weakest skill.' }]
  };
  E.DIR_TEAMS = ['sales', 'delivery', 'fin', 'hr'];
  function headP(S, d) { var hp = E.headPos(S, d); var p = hp ? holder(S, hp.id) : null; return p && working(p) && p.id !== 'ceo' ? p : null; }
  E.dirHead = headP;
  E.dirBest = function (S, d) {
    var ww = E.waitWeeks(S), open = (S.clients || []).filter(function (c) { return c.st === 'lead' || c.st === 'proposal'; }).length, act = E.activeClients(S), as = 0; act.forEach(function (c) { as += c.sat; }); as = act.length ? as / act.length : 60;
    if (d === 'sales') return ww > 4 || as < 50 ? 'current' : open < 2 || E.clientF(S) < 1 ? 'new' : 'bigger';
    if (d === 'delivery') return ww > 3 ? 'clear' : S.meters.sat < 55 ? 'quality' : 'develop';
    if (d === 'fin') { var H = S.history || [], l = H[H.length - 1], burn = l ? l.cost - l.rev : 0; return S.meters.compliance > 50 ? 'comply' : burn > 0 && S.cash / burn < 16 ? 'collect' : 'cost'; }
    if (d === 'hr') { var vac = S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder && !(S.pos[id].relief && !S.pos[id].tasks.length); }).length, mo = 0, ps = people(S).filter(function (p) { return p.id !== 'ceo' && working(p); }); ps.forEach(function (p) { mo += p.morale; }); return vac >= 2 ? 'hire' : ps.length && mo / ps.length < 58 ? 'retain' : 'develop'; }
    return null;
  };
  var BIAS = { sales: [['ego', 'bigger'], ['gogetter', 'bigger'], ['krengjai', 'current']], delivery: [['mentor', 'develop'], ['stickler', 'quality'], ['meticulous', 'quality']], fin: [['stickler', 'comply']], hr: [['mentor', 'develop']] };
  /* the head's own call: the right one most of the time; their traits pull; poor decision-makers miss more often */
  E.dirPick = function (S, d, p) {
    var opts = E.DIRS[d].map(function (o) { return o.id; }), best = E.dirBest(S, d);
    if (crnd(S) < .45 - .07 * sk(p, 'dec')) return opts[Math.floor(crnd(S) * 3)];
    var b = (BIAS[d] || []).filter(function (x) { return has(p, x[0]); })[0]; if (b && crnd(S) < .4) return b[1];
    return best;
  };
  E.initDirs = function (S) { S.dirs = {}; E.DIR_TEAMS.forEach(function (d) { S.dirs[d] = { by: 'head', v: null, headV: null }; }); E.dirWeek(S); };
  /* each week the heads choose for teams left to them */
  E.dirWeek = function (S) {
    S.dirWk = {};
    E.DIR_TEAMS.forEach(function (d) {
      var x = S.dirs[d] || (S.dirs[d] = { by: 'head', v: null }), p = headP(S, d);
      x.headV = p ? E.dirPick(S, d, p) : null; x.head = p ? p.id : null;
      if (x.by === 'head') x.v = x.headV;
      S.dirWk[d] = { v: x.v, by: x.by, head: x.head, best: E.dirBest(S, d) };
    });
  };
  E.dirOf = function (S, d) { return S.dirs && S.dirs[d] ? S.dirs[d].v : null; };
  E.setDir = function (S, d, v) {
    var x = S.dirs[d], p = headP(S, d); if (!x) return { err: 'No such team' };
    if (v === 'head') { if (!p) return { err: 'The team has no head to decide' }; x.by = 'head'; x.v = x.headV; if (S.dirWk[d]) { S.dirWk[d].by = 'head'; S.dirWk[d].v = x.v; } log(S, 'team', 'You leave ' + E.unit(S, d).en + '\'s direction to ' + p.name + '.', { ic: 'target', pid: p.id }); return { ok: true, msg: first(p.name) + ' decides again.' }; }
    if (!E.DIRS[d].some(function (o) { return o.id === v; })) return { err: 'Pick one of the three' };
    var was = x.by, prev = x.v, right = p && x.headV === E.dirBest(S, d), msg = '';
    x.by = 'you'; x.v = v; if (S.dirWk[d]) { S.dirWk[d].by = 'you'; S.dirWk[d].v = v; }
    if (p && was === 'head' && v !== x.headV) {
      if (has(p, 'krengjai')) { bump(p, 'stress', 4); msg = first(p.name) + ' says it is fine.'; }
      else { var hit = (has(p, 'ego') ? 6 : 3) + (right ? 2 : 0); bump(p, 'trustCeo', -hit); msg = first(p.name) + (right ? ' had it right, and minds being overruled.' : ' minds being overruled.'); }
      log(S, 'team', 'You overrule ' + p.name + ' on ' + E.unit(S, d).en + ': ' + dirName(d, v).toLowerCase() + ' instead of ' + dirName(d, x.headV).toLowerCase() + '. ' + msg, { ic: 'target', pid: p.id });
    } else log(S, 'team', E.unit(S, d).en + ' this week: ' + dirName(d, v).toLowerCase() + ', your call.', { ic: 'target' });
    return { ok: true, msg: msg || 'Set.', right: right };
  };
  function dirName(d, v) { var o = (E.DIRS[d] || []).filter(function (y) { return y.id === v; })[0]; return o ? o.en : 'No direction'; }
  E.dirName = dirName;
  E.salesF = function (S) { var v = E.dirOf(S, 'sales'), f = E.clientF(S); if (v === 'new') f *= .97; else if (v === 'current') f *= .96; else if (v === 'bigger') { S.dirSwing = crnd(S) < .5 ? .8 : 1.3; f *= S.dirSwing; } return f; };
  E.capF = function (S) { var v = E.dirOf(S, 'delivery'); return v === 'clear' ? 1.12 : v === 'quality' ? .93 : v === 'develop' ? .95 : 1; };
  /* after the money: clients, the pipeline, and what each direction did */
  E.afterMoney = function (S, m) {
    if (!S.clients) return;
    var out = {}, base = S.clientBase / 4, health = clamp(m.sales / Math.max(1, base), .4, 1.6), sv = E.dirOf(S, 'sales'), dv = E.dirOf(S, 'delivery'), fv = E.dirOf(S, 'fin'), hv = E.dirOf(S, 'hr');
    /* satisfaction: the company's, plus the owner, plus how long work waits, plus what the teams chose */
    if (sv === 'current') S.meters.sat = clamp(S.meters.sat + .6, 0, 100); if (sv === 'new') S.meters.sat = clamp(S.meters.sat - .3, 0, 100);
    if (dv === 'quality') S.meters.sat = clamp(S.meters.sat + 1.2, 0, 100); if (dv === 'clear') S.meters.sat = clamp(S.meters.sat - .6, 0, 100);
    var ww = m.cap ? S.backlogTHB / m.cap : 0, lostN = 0;
    E.activeClients(S).forEach(function (c) {
      var o = c.owner ? S.people[c.owner] : null, own = o && working(o) && o.status !== 'gone' ? (sk(o, 'cus') - 2) * 3 : -8;
      if (c.owner && (!o || o.status === 'gone')) { var nw = ownerFor(S, c.mo > S.clientBase * .15); log(S, 'info', c.name + ' has a new account owner: ' + (nw ? S.people[nw].name : 'nobody yet') + '.', { ic: 'brief', pid: nw }); c.owner = nw; }
      var target = S.meters.sat + own - Math.max(0, ww - 3) * 3 + (sv === 'current' ? 4 : 0);
      c.sat = clamp(c.sat + (target - c.sat) * .2 + (crnd(S) - .5) * 4, 0, 100);
      if (c.sat < 32 && crnd(S) < (.1 + (32 - c.sat) / 100) * (sv === 'current' ? .5 : 1)) { c.st = 'lost'; c.lostWk = S.week; lostN++; log(S, 'bad', c.name + ' moved their work elsewhere: ' + money(c.mo) + ' a month gone.' + (o && o.status !== 'gone' ? ' ' + o.name + ' looked after them.' : ''), { ic: 'brief', pid: c.owner, kind: 'client', amt: c.mo }); }
    });
    /* the pipeline: leads come with demand and selling; they move with selling, and with the direction */
    var open = (S.clients || []).filter(function (c) { return c.st === 'lead' || c.st === 'proposal'; }), won = 0, adv = 0, nlead = 0;
    if (open.length < 6 && crnd(S) < .3 * m.dem * health * (sv === 'new' ? 1.6 : sv === 'current' ? .6 : 1)) { var pl = prospect(S, 'lead'); if (sv === 'bigger') pl.mo = Math.round(pl.mo * 1.4 / 1000) * 1000; S.clients.push(pl); nlead++; }
    open.forEach(function (c) {
      var push = health * (sv === 'new' ? 1.4 : sv === 'current' ? .7 : sv === 'bigger' ? .8 : 1);
      if (c.st === 'lead') { if (crnd(S) < .2 * push) { c.st = 'proposal'; adv++; } else if (S.week - c.since > 10) { c.st = 'gone'; } }
      else if (c.st === 'proposal') {
        var r = crnd(S);
        if (r < .17 * push) { c.st = 'active'; c.since = S.week; c.sat = Math.round(60 + crnd(S) * 15); if (sv === 'bigger') c.mo = Math.round(c.mo * 1.3 / 1000) * 1000; c.owner = ownerFor(S, false); won++; log(S, 'good', c.name + ' signs with you: about ' + money(c.mo) + ' a month. Account owner: ' + (c.owner ? S.people[c.owner].name : 'nobody yet') + '.', { ic: 'brief', pid: c.owner }); }
        else if (r > 1 - .05) { c.st = 'gone'; }
      }
    });
    S.clients = S.clients.filter(function (c) { return c.st !== 'gone'; });
    /* finance and HR */
    if (fv === 'collect') { S.cash += m.delivered * .03; S.meters.compliance = clamp(S.meters.compliance + .6, 0, 100); }
    if (fv === 'comply') S.meters.compliance = clamp(S.meters.compliance - 2.2, 0, 100);
    if (fv === 'cost') { S.cash += m.cost * .02; deptMembers(S, 'fin').forEach(function (p) { if (working(p)) bump(p, 'morale', -.5); }); }
    if (hv === 'hire') S.order.forEach(function (id) { var q = S.pos[id]; if (id !== 'ceo' && !q.holder && S.cands.filter(function (c) { return c.forPos === id; }).length < 3 && crnd(S) < .5) E.genCandidates(S, id, 1); });
    if (hv === 'retain') people(S).forEach(function (p) { if (p.id !== 'ceo' && working(p)) { p.flight = Math.max(0, (p.flight || 0) - .004); bump(p, 'morale', .3); } });
    if (hv === 'develop') people(S).forEach(function (p) { if (p.id !== 'ceo' && working(p)) { var g = E.growSkill(S, p); if (g) E.addXpTo(S, p, g, 2 * p.potential); } });
    if (dv === 'develop') deptMembers(S, 'delivery').forEach(function (p) { var q = posOf(S, p); if (working(p) && q && !q.isMgr) { var g = E.growSkill(S, p); if (g) E.addXpTo(S, p, g, 6 * p.potential); } });
    /* one line per team: what they went for, and what came of it */
    var res = { sales: (won ? won + ' new client' + (won > 1 ? 's' : '') : 'no new client') + ', ' + adv + ' proposal' + (adv === 1 ? '' : 's') + (nlead ? ', a new lead' : '') + (lostN ? ', ' + lostN + ' client' + (lostN > 1 ? 's' : '') + ' lost' : '') + (sv === 'bigger' ? (S.dirSwing > 1 ? '; a big week' : '; a thin week') : ''),
      delivery: money(m.delivered) + ' delivered, ' + (m.cap ? (S.backlogTHB / m.cap).toFixed(1) : '0') + ' weeks of work waiting',
      fin: fv === 'collect' ? money(m.delivered * .03) + ' collected early' : fv === 'comply' ? 'compliance risk at ' + Math.round(S.meters.compliance) : fv === 'cost' ? money(m.cost * .02) + ' saved' : '',
      hr: hv === 'hire' ? 'more candidates for open seats' : hv === 'retain' ? 'people a little less likely to leave' : hv === 'develop' ? 'everyone grew a little' : '' };
    E.DIR_TEAMS.forEach(function (d) { var x = S.dirWk && S.dirWk[d]; if (!x || !x.v) return; var hp = x.head ? S.people[x.head] : null;
      log(S, 'team', E.unit(S, d).en + ' went for ' + dirName(d, x.v).toLowerCase() + ' (' + (x.by === 'you' ? 'your call' : hp ? first(hp.name) + '\'s call' : 'no head') + '): ' + res[d] + '.', { ic: 'target', pid: x.head, dir: d }); });
  };
  var newGame8 = E.newGame;
  E.newGame = function (seed) { var S = newGame8(seed); E.initClients(S); E.initDirs(S); return S; };
  var planMore8 = E.planMore;
  E.planMore = function (S) { if (S.dirs) E.dirWeek(S); planMore8(S); };

""", tag='n8 rules')
done()
# tuning 1 (/tmp/f8a.py): clientF at 60% strength (.5..1.6); new accounts 4-9% of base; churn .0027/wk + unhappy; leads .25, lead->proposal .14, proposal->won .09
# tuning 2 (/tmp/f8b.py): churn .0035/wk (about 17% a year), leads .22, proposal->won .075
# tuning 3 (/tmp/f8c.py): collections 1% of delivered, cost 0.8% of costs, bigger deals .75 or 1.3
# tuning 4 (/tmp/f8d.py): delivery clear 1.06 / sat -1 a week, quality .95, develop .96; HR retain flight -.003 morale +.1, develop 1 xp
# tuning 5: head misses the best call at .5 - .07 x Decision Making (sed)
