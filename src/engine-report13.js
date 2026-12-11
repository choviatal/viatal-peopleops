/* People Ops v0.13 (Build 9, section 3): what the hidden people engine adds to the six-lens report. Facts only.
   The report structure does not change: no new lens, no meter, no score, no theory name. Every fact below is counted from journal lines and
   event records (S.th13.ev, S.orders13), never from a hidden value. A match with what drives a person counts only once the player had found the hint. */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = root.PO || require('./engine-core.js');
  function nm(S, id) { return S.people[id] ? S.people[id].name : 'someone'; }
  function pl(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function span(a) { var lo = Math.min.apply(null, a), hi = Math.max.apply(null, a); return lo === hi ? pl(lo, 'week', 'weeks') : lo + ' to ' + hi + ' weeks'; }

  E.facts13 = function (S, lastW) {
    var T = S.th13 || { ev: [], news: [] }, ev = (T.ev || []).filter(function (e) { return e.w <= lastW; }), F = { deleg: [], judge: [], dev: [], rel: [], fair: [] };
    function of(k) { return ev.filter(function (e) { return e.k === k; }); }
    function ref(e, x) { return { w: e.w, d: e.d, x: x }; }

    /* Lens 2 Delegation: targets against what the person's skills cover; what was ordered and when it was ready */
    var tg = of('target').filter(function (e) { return e.level !== 'steady'; }), above = tg.filter(function (e) { return e.above; });
    F.deleg.push({ k: 'target13', n: above.length, of: tg.length, t: tg.length ? above.length + ' of ' + pl(tg.length, 'stretch or hard target', 'stretch or hard targets') + ' went to someone whose skills did not yet cover the job.' : 'No stretch or hard target was set.',
      refs: tg.map(function (e) { return ref(e, nm(S, e.pid) + ': ' + e.level + ' target' + (e.above ? ', above their skills' : '')); }) });
    var ord = (S.orders13 || []).filter(function (o) { return o.w <= lastW; });
    F.deleg.push({ k: 'order13', n: ord.length, t: ord.length ? pl(ord.length, 'order', 'orders') + ' placed: paid at once, ready ' + span(ord.map(function (o) { return o.ready - o.w; })) + ' later.' : 'Nothing was ordered.',
      refs: ord.map(function (o) { return { w: o.w, x: (o.k === 'up' ? D.UPGRADE[o.id].en : o.k === 'office' ? 'Office move' : 'New branch') + ': ordered week ' + o.w + ', ready week ' + o.ready }; }) });

    /* Lens 3 Diagnosis: the fix against what the complaint was about; moves made knowing what drives the person; when hires started */
    var ans = of('answer'), okA = ans.filter(function (e) { return e.match; }), un = of('unanswered');
    F.judge.push({ k: 'answer13', n: okA.length, of: ans.length, t: (ans.length ? okA.length + ' of ' + pl(ans.length, 'answer', 'answers') + ' to a complaint matched what the complaint was about.' : 'No complaint was answered.') + (un.length ? ' ' + pl(un.length, 'complaint', 'complaints') + ' got no answer.' : ''),
      refs: ans.map(function (e) { return ref(e, nm(S, e.pid) + ': ' + (E.FIX13[e.fix] ? E.FIX13[e.fix].en : e.fix) + (e.match ? ' (matched)' : ' (did not match)')); }) });
    var mvs = of('move'), mvSeen = mvs.filter(function (e) { return e.seen; });
    F.judge.push({ k: 'move13', n: mvSeen.length, of: mvs.length, t: mvs.length ? mvSeen.length + ' of ' + pl(mvs.length, 'move or promotion', 'moves and promotions') + ' came after you had learned what drives the person.' : 'No move or promotion yet.',
      refs: mvs.map(function (e) { return ref(e, nm(S, e.pid) + ': ' + (e.what === 'promote' ? 'promotion' : 'move') + (e.seen ? ', after a hint about what drives them' : ', before any hint')); }) });
    var hires = E.people(S).filter(function (p) { return p.offerW13 != null && p.offerW13 <= lastW; });
    if (hires.length) F.judge.push({ k: 'start13', n: hires.length, t: pl(hires.length, 'hire', 'hires') + ': the first day came ' + span(hires.map(function (p) { return p.startW13 - p.offerW13; })) + ' after the offer.',
      refs: hires.map(function (p) { return { w: p.offerW13, x: p.name + ': offer accepted week ' + p.offerW13 + ', starts week ' + p.startW13 }; }) });

    /* Lens 4 Developing People: coaching for people on a target above their skills; recognition that fits the person */
    var belowP = {}; above.forEach(function (e) { belowP[e.pid] = e.w; });
    var coached = {}; of('coach').forEach(function (e) { if (belowP[e.pid] != null && e.w >= belowP[e.pid]) coached[e.pid] = 1; });
    var nb = Object.keys(belowP).length, nc = Object.keys(coached).length;
    F.dev.push({ k: 'coach13', n: nc, of: nb, t: nb ? nc + ' of ' + pl(nb, 'person', 'people') + ' on a target above their skills got coaching afterwards.' : 'Nobody was put on a target above their skills.',
      refs: Object.keys(belowP).map(function (id) { return { w: belowP[id], x: nm(S, id) + (coached[id] ? ': coached' : ': not coached') }; }) });
    var rec = of('recog').filter(function (e) { return e.seen; }), recOk = rec.filter(function (e) { return e.match; }), recAll = of('recog');
    F.dev.push({ k: 'recog13', n: recOk.length, of: rec.length, t: recAll.length ? (rec.length ? recOk.length + ' of ' + pl(rec.length, 'recognition', 'recognitions') + ' given after you knew what drives the person matched it.' : pl(recAll.length, 'recognition was', 'recognitions were') + ' given before you knew what drives the person.') : 'Nobody was recognised.',
      refs: recAll.map(function (e) { return ref(e, nm(S, e.pid) + (e.seen ? (e.match ? ': matched what drives them' : ': did not match what drives them') : ': driver not yet known')); }) });

    /* Lens 5 Relationships: how news was told; money on comfort against what landed */
    var news = of('news'), bad = news.filter(function (e) { return e.bad; });
    function nh(a, h) { return a.filter(function (e) { return e.how === h; }).length; }
    F.rel.push({ k: 'news13', n: bad.length, t: bad.length ? 'Bad news told ' + pl(bad.length, 'time', 'times') + ': explained with questions ' + nh(bad, 'explain') + ', short announcement ' + nh(bad, 'short') + ', message only ' + nh(bad, 'message') + (nh(bad, 'grapevine') ? ', left for the team to hear in the corridor ' + nh(bad, 'grapevine') : '') + '.' : 'No bad news had to be told yet.',
      refs: news.map(function (e) { return ref(e, (e.bad ? 'Bad news: ' : 'News: ') + ({ explain: 'explained with questions', short: 'short announcement', message: 'message only', grapevine: 'nobody told the team' }[e.how] || e.how)); }) });
    var cup = ord.filter(function (o) { return o.k === 'up' && { pantry: 1, quiet: 1, canteen: 1 }[o.id]; }), cfix = ans.filter(function (e) { return E.FIX13[e.fix] && E.FIX13[e.fix].kind === 'comfort' && e.cost; });
    var spent = cup.reduce(function (a, o) { return a + (o.cost || 0); }, 0) + cfix.reduce(function (a, e) { return a + (e.cost || 0); }, 0);
    var H = (S.history || []).filter(function (h) { return h.w <= lastW; }), w0 = cup.length ? cup[0].w : cfix.length ? cfix[0].w : null;
    function rate(a) { var o = 0, f = 0; a.forEach(function (h) { o += h.ok || 0; f += h.fail || 0; }); return o + f ? Math.round(100 * o / (o + f)) : null; }
    var before = w0 == null ? null : rate(H.filter(function (h) { return h.w < w0 && h.w >= w0 - 4; })), after = w0 == null ? null : rate(H.filter(function (h) { return h.w >= w0 && h.w < w0 + 4; }));
    F.rel.push({ k: 'comfort13', n: spent, t: spent ? E.money(spent) + ' spent on comfort (rooms and fixes).' + (before != null && after != null ? ' Tasks landed: ' + before + '% in the 4 weeks before, ' + after + '% in the 4 weeks from the first of them.' : '') : 'Nothing was spent on comfort.',
      refs: cup.map(function (o) { return { w: o.w, x: D.UPGRADE[o.id].en + ': ' + E.money(o.cost) }; }).concat(cfix.map(function (e) { return ref(e, nm(S, e.pid) + ': ' + E.FIX13[e.fix].en + ', ' + E.money(e.cost)); })) });

    /* Lens 6 Fair Process: promises; pay against a peer; the same kind of case; asking before a change; days off */
    var made = of('promise'), kept = of('kept'), broken = of('broken'), open = Math.max(0, made.length - kept.length - broken.length);
    F.fair.push({ k: 'promise13', n: kept.length, of: made.length, t: made.length ? 'Promises made ' + made.length + ', kept ' + kept.length + ', broken ' + broken.length + ', still open ' + open + '.' : 'No promise was made.',
      refs: made.map(function (e) { return ref(e, nm(S, e.pid) + ': ' + (E.PROMISE13[e.what] || e.what) + ' by week ' + e.due); }).concat(broken.map(function (e) { return ref(e, nm(S, e.pid) + ': ' + (E.PROMISE13[e.what] || e.what) + ' not kept'); })) });
    var sh = of('share').filter(function (e) { return e.peers > 0; }), shB = sh.filter(function (e) { return e.below > 0; });
    F.fair.push({ k: 'share13', n: shB.length, of: sh.length, t: sh.length ? shB.length + ' of ' + pl(sh.length, 'raise or promotion', 'raises and promotions') + ' left a peer at the same level on lower pay for the same or better results.' : 'No raise or promotion went to someone with a peer at the same level.',
      refs: sh.map(function (e) { return ref(e, nm(S, e.pid) + ': ' + (e.what === 'promote' ? 'promotion' : 'raise') + (e.below ? ', ' + pl(e.below, 'peer', 'peers') + ' now below' : ', no peer left below')); }) });
    var cs = of('case'), inc = cs.filter(function (e) { return e.inc; }), incWhy = inc.filter(function (e) { return e.why; });
    F.fair.push({ k: 'case13', n: inc.length, of: cs.length, t: cs.length ? 'The same kind of case was decided differently from the last one ' + pl(inc.length, 'time', 'times') + (inc.length ? ', ' + incWhy.length + ' with the reason given.' : '.') : 'No request was decided yet.',
      refs: inc.map(function (e) { return ref(e, e.kind.replace('support:', 'request to ').replace('dayoff', 'day off').replace('train', 'training') + ': ' + e.ans + (e.why ? ', reason given' : ', no reason given')); }) });
    var pol = of('pol'), asked = pol.filter(function (e) { return e.asked; });
    F.fair.push({ k: 'ask13', n: asked.length, of: pol.length, t: pol.length ? asked.length + ' of ' + pl(pol.length, 'policy or benefit change', 'policy and benefit changes') + ' came after asking the team.' : 'No policy or benefit was changed.',
      refs: pol.map(function (e) { return ref(e, (D.POLICY[e.id] ? D.POLICY[e.id].en : 'A change') + (e.asked ? ': asked first' : ': changed without asking')); }) });
    var dq = of('dayoffAsk');
    if (dq.length) F.fair.push({ k: 'dayoff13', n: dq.length, t: pl(dq.length, 'request', 'requests') + ' for a day off: ' + of('dayoffLost').length + ' got no answer.', refs: dq.map(function (e) { return ref(e, nm(S, e.pid) + ' asked for a day off'); }) });
    return F;
  };
  /* the names of the hidden values: no report code may read them (checked by test/theory.js) */
  E.HIDDEN13 = ['jDist', 'jProc', 'jInter', 'effE', 'effI', 'effV', 'hyg', 'motivator', 'rew13', 'trustCeo', 'motive'];

  var report0 = E.report9;
  E.report9 = function (S) {
    var R = report0.apply(this, arguments); if (!R || !R.lenses || !S.th13) return R;
    var F = E.facts13(S, R.lastW == null ? S.week : R.lastW);
    R.lenses.forEach(function (L) { if (F[L.id] && L.facts) L.facts = L.facts.concat(F[L.id]); });
    return R;
  };
})(typeof window !== 'undefined' ? window : globalThis);
