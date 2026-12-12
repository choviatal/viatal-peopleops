/* People Ops v0.13 (Build 9): the hidden people engine. No DOM in here.
   Four models decide how hard each person tries, how much they trust the player and what they complain about.
   The flow: the player's actions move three fairness meters per person; fairness and goals set each person's weekly effort; effort drives output.

   THEORY REGISTRY. Ids and final weights live here, in E.THEORY and E.W13. The names, sources, explanations and formulas as text live in
   src/theory-registry.js, which the docs script and the tests load; the game sent to testers carries ids and numbers only, so no theory name
   reaches a player, a tester or a report reader. docs/THEORY-ENGINE.md is written from both (node scripts/theory-doc.js).

   T1 Expectancy theory (Vroom, 1964)                 effort = f(E, I, V)                 lenses 2, 4, 6
   T2 Organizational justice (Greenberg; Colquitt)    jDist, jProc, jInter -> trustCeo    lenses 5, 6
   T3 Acquired needs (McClelland, 1961)               motive: ach, aff, pow               lenses 3, 4
   T4 Two-factor theory (Herzberg, 1959)              hyg (comfort), motivator            lenses 3, 5
   T5 Job characteristics (Hackman and Oldham, 1976)  deferred */
(function (root) {
  'use strict';
  var D = root.PO_DATA || require('./data.js');
  var E = root.PO || require('./engine-core.js');
  var clamp = E.clamp, has = E.has, working = E.working;
  function rnd(S) { return E.rnd13(S); }   /* the v0.13 stream: the older random sequence is not touched */
  function staff(S) { return E.people(S).filter(function (p) { return !E.isMe(S, p) && p.status !== 'gone'; }); }

  /* ---------- weights: every one is a game value, tuned with the bots ---------- */
  var W = E.W13 = {
    T1: {
      shift: { steady: 0, stretch: .1, extreme: .25 },   /* a harder target lowers "can I hit it" */
      overload: .6, coached: .1,
      wPromise: .5, wProc: .3, wFollow: .2,           /* I = promise record, fair rules, the manager's follow-through */
      vFloor: .3, vOffer: .5, vMotivator: .1,         /* V = floor + what is on offer for this person's driver + motivators */
      base: .7, core: .5, lo: .7, hi: 1.2,            /* effort = base + core x (E x I x V)^(1/3) + the older modifiers */
      rewStart: .42, rewDecay: .25, rewJob: .06, rewHead: .14,   /* what the job and a good head offer without the player */
      dayOff: .8                                      /* a day off: four days of work that week */
    },
    T2: {
      wDist: .3, wProc: .35, wInter: .35,             /* trustCeo = the blend, read only */
      distK: 60, distGot: 4, distLo: -12, distHi: 6,  /* fair share: 6 points per 0.1 of pay-for-output gap against a peer */
      inconsistent: -5, inconsistentAppeal: -3, inconsistentOthers: -2,
      noConsult: -3, consulted: 2, appealOn: 2,
      handedDown: -4, explainedNo: 0,
      flightLow: 40, flightPer: .01,                  /* each meter under 40 adds 1% a week to the chance of leaving, while it is low */
      explain: 5, short: 1, message: -4, messageAff: -2, stressed: -2, grapevine: -4,
      promiseKept: 2, promiseBroken: -6, stingFlight: .012, stingDecay: .15, stingBroken: 1, stingMessage: .6, stingMessageAff: .25, stingGrapevine: .6, stingResign: .5, stingMax: 1.6, explainRelief: .0015
    },
    T3: { noise: 14, fitE: .05, fitV: .1, misfitFlight: .002, hint: { one: .45, coffee: .3, coach: .25, walk: .1, meet: .25 } },
    T4: {
      decay: .1, start: 30, recog: 25, learn: 15, promo: 40, lead: 20,
      complaint: .5, growLow: 25, growChance: .035, fix: 45, fixDecay: .1,
      morale: 60,                                      /* comfort removes a drag: morale above this adds no effort */
      crowd1: 15, crowd2: 25, crowdStep: 2,            /* workplace: points on the unmet need for space for each person over capacity, the first two and then each one after */
      crowdLeaveFrom: 4, crowdLeave: .006              /* a badly packed office also makes people leave: a weekly chance for everyone there, for each person over capacity from the fourth */
    }
  };
  /* what ships with the game: ids, weights and the lenses each theory shows up in. Names, sources and formulas are in src/theory-registry.js,
     which is read by the docs script and the tests only and is never sent to a player. */
  E.THEORY = {
    T1: { id: 'T1', weights: W.T1, lenses: ['deleg', 'dev', 'fair'] },
    T2: { id: 'T2', weights: W.T2, lenses: ['rel', 'fair'] },
    T3: { id: 'T3', weights: W.T3, lenses: ['judge', 'dev'] },
    T4: { id: 'T4', weights: W.T4, lenses: ['judge', 'rel'] },
    T5: { id: 'T5', deferred: true, weights: {}, lenses: [] }
  };

  /* a fixed "random" number from a seed and a key: for old saves, so the game's own random sequence is not touched */
  function hrand(seed, key) { var h = 2166136261 ^ (seed | 0), s = String(key); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; }
  E.hrand13 = hrand;

  /* ---------- T3 Acquired needs (McClelland): the main driver of each person ----------
     Formula: ach = C + S (high conscientiousness, low neuroticism), aff = A + E, pow = E + (100 - A), each plus noise; motive = the highest.
     Reads: p.d (the hidden Big Five dials). Writes: p.motive, p.motiveSeen. */
  E.motiveOf13 = function (p, r1, r2, r3) {
    var d = p.d || { c: 50, e: 50, a: 50, s: 50 }, n = W.T3.noise;
    var sc = { ach: d.c + d.s + (r1 - .5) * 2 * n, aff: d.a + d.e + (r2 - .5) * 2 * n, pow: d.e + (100 - d.a) + (r3 - .5) * 2 * n };
    return sc.ach >= sc.aff && sc.ach >= sc.pow ? 'ach' : sc.aff >= sc.pow ? 'aff' : 'pow';
  };
  /* the role fit table: which drivers a seat suits. Sales: ach or pow. Delivery: ach. HR: aff. Finance: ach. Any manager seat: pow as well. */
  E.FIT13 = { sales: ['ach', 'pow'], delivery: ['ach'], hr: ['aff'], fin: ['ach'], br1: ['ach', 'pow'], exec: ['pow'] };
  E.fits13 = function (S, p) {
    var q = E.posOf(S, p); if (!q || !p.motive) return false;
    return (E.FIT13[q.dept] || []).indexOf(p.motive) >= 0 || (q.isMgr && p.motive === 'pow');
  };

  /* ---------- a person's hidden values, at game start, at hire, or when an older save is opened ---------- */
  E.init13 = function (S, p, fixed) {
    if (!p || E.isMe(S, p)) return;
    var r = fixed ? function (k) { return hrand(S.seed, p.id + k); } : function () { return rnd(S); };
    if (!p.motive) { p.motive = E.motiveOf13(p, r('a'), r('b'), r('c')); p.motiveSeen = false; }
    var t0 = p.trustCeo == null ? 50 : p.trustCeo;
    if (p.jDist == null) { p.jDist = t0; p.jProc = t0; p.jInter = t0; }
    if (!p.target) p.target = 'steady';
    if (!p.promises) p.promises = [];
    if (!p.hyg) p.hyg = { pay: 0, load: 0, space: 0, rules: 0, tools: 0 };
    if (p.motivator == null) p.motivator = W.T4.start;
    if (!p.rew13) { p.rew13 = { ach: 0, aff: 0, pow: 0 }; p.rew13[p.motive] = W.T1.rewStart; }
    if (!p.fix13) p.fix13 = {};
    if (p.peer === undefined) p.peer = null;
  };
  function ensure(S) {
    if (S.th13) return S.th13;
    S.th13 = { v: 1, news: [], ev: [], polQ: [], pk: 0, pb: 0, nid: 0, clients: null };
    S.cases = S.cases || []; S.orders13 = S.orders13 || []; if (!S.playerSeat) S.playerSeat = 'ceo';
    var old = !!(S.history && S.history.length) || S.week > 1;       /* an older save: fixed values, the game's random sequence stays as it was */
    staff(S).forEach(function (p) { E.init13(S, p, old); });
    E.peers13(S); E.hyg13(S); staff(S).forEach(function (p) { E.eff13(S, p); });
    return S.th13;
  }
  E.th13 = ensure;
  /* an unfinished save from before v0.13: the three meters start at the trust the person had, the driver comes from their own dials on a fixed seed,
     what was bought stays ready. A finished run is never passed in here. */
  E.migrate13 = function (S) { if (S && S.people && !S.th13 && !S.over) { ensure(S); E.sync13(S); E.hyg13(S); E.peers13(S); staff(S).forEach(function (p) { E.eff13(S, p); }); S.migrated13 = S.week; } return S; };

  /* ---------- T2 Organizational justice: three meters, one blend ----------
     Formula: trustCeo = 0.3 x jDist + 0.35 x jProc + 0.35 x jInter. Read only: the older rules still read p.trustCeo, and what they add to it
     (a 1:1, a walk on the floor, an open door) lands in jInter, the fair-treatment meter, so trust moves as it did.
     Reads and writes: p.jDist, p.jProc, p.jInter, p.trustCeo. */
  function blend(p) { return W.T2.wDist * p.jDist + W.T2.wProc * p.jProc + W.T2.wInter * p.jInter; }
  E.blend13 = blend;
  E.sync13 = function (S) {
    if (!S.th13) ensure(S);
    staff(S).forEach(function (p) {
      if (p.jDist == null) E.init13(S, p, true);
      var b = blend(p), d = (p.trustCeo == null ? b : p.trustCeo) - b;
      if (Math.abs(d) > 1e-9) {
        /* fair treatment takes it first; once that meter is full (or empty) the rest spills into the other two, so the blend moves by exactly what the older rule added */
        [['jInter', W.T2.wInter], ['jProc', W.T2.wProc], ['jDist', W.T2.wDist]].forEach(function (m) {
          if (Math.abs(d) < 1e-9) return; var v0 = p[m[0]], v1 = clamp(v0 + d / m[1], 0, 100); p[m[0]] = v1; d -= (v1 - v0) * m[1];
        });
      }
      p.trustCeo = blend(p);
    });
  };
  E.meter13 = function (S, p, key, d) { if (!p || p.jDist == null || !d) return; p[key] = clamp(p[key] + d, 0, 100); p.trustCeo = blend(p); };
  E.meterAll13 = function (S, key, d, filter) { staff(S).forEach(function (p) { if (working(p) && (!filter || filter(p))) E.meter13(S, p, key, d); }); };
  E.jInterOf13 = function (p) { return p.jInter == null ? p.trustCeo : p.jInter; };
  /* who each person measures themselves against: same team and same level, nearest pay; nobody else knows what they earn */
  E.peersOf13 = function (S, p) {
    var q = E.posOf(S, p); if (!q) return [];
    return staff(S).filter(function (x) { var qx = E.posOf(S, x); return x.id !== p.id && working(x) && qx && qx.dept === q.dept && qx.lvl === q.lvl; });
  };
  E.peers13 = function (S) {
    staff(S).forEach(function (p) { var c = E.peersOf13(S, p).sort(function (a, b) { return Math.abs(a.salary - p.salary) - Math.abs(b.salary - p.salary); }); p.peer = c.length ? c[0].id : null; });
  };
  /* what a person landed lately: the share of their own tasks that succeeded in the last 4 weeks */
  E.out13 = function (S, p) {
    var q = E.posOf(S, p), ok = 0, n = 0; if (!q) return .8;
    q.tasks.forEach(function (t) { var h = (t.hist || []).slice(-4); h.forEach(function (v) { n++; if (v) ok++; }); });
    return n ? Math.max(.3, ok / n) : .8;
  };
  E.ratio13 = function (S, p) { return (p.salary || 1) / 30000 / E.out13(S, p); };

  /* ---------- T4 Two-factor theory (Herzberg): comfort needs and motivators ----------
     Formula: p.hyg[k] = how unmet each comfort need is (0 to 100), from pay against the market, workload, the workplace, the number of rules, the tools.
     Comfort lowers complaints. It never lifts effort above the person's normal level (see effort13). p.motivator decays 10% a week.
     Reads: pay gap, load, office, policies, systems. Writes: p.hyg, p.motivator. */
  /* T4, workplace: each person over the office's capacity adds to the unmet need for space: 15 points for each of the first two, 25 for each one after */
  E.crowdCost13 = function (over) { var t = W.T4; return over <= 0 ? 0 : t.crowd1 * Math.min(over, t.crowdStep) + t.crowd2 * Math.max(0, over - t.crowdStep); };
  E.crowdLeave13 = function (over) { var t = W.T4; return Math.max(0, over - t.crowdLeaveFrom + 1) * t.crowdLeave; };
  E.hyg13 = function (S) {
    staff(S).forEach(function (p) {
      if (!p.hyg) E.init13(S, p, true);
      var l = E.locOf ? E.locOf(S, p) : 'hq', f = p.fix13 || {}, up = function (id) { return E.up(S, id, l) ? 1 : 0; };
      var env = {
        pay: -E.payGap(S, p) * 400,
        load: (E.loadOf(S, p) - 1) * 250,
        space: 34 + E.crowdCost13(E.crowding(S, l)) - 12 * up('pantry') - 12 * up('quiet') - 10 * up('canteen') - 6 * up('rooms'),
        rules: 8 + Math.max(0, E.policyCount(S, l) - D.FREE_POLICIES) * 16 + (E.pol(S, l, 'approvals') === 2 ? 10 : 0),
        tools: 38 - 16 * (S.upgrades.it1 ? 1 : 0) - 10 * (S.upgrades.it2 ? 1 : 0) - 8 * (S.upgrades.it3 ? 1 : 0) - 4 * (S.upgrades.crm ? 1 : 0) + (S.digitalBar || 0) * 6
      };
      for (var k in env) p.hyg[k] = Math.round(clamp(env[k] - (f[k] || 0), 0, 100));
    });
  };
  E.motivate13 = function (S, p, d) { if (!p || p.motivator == null) return; p.motivator = clamp(p.motivator + d, 0, 100); };
  /* something this person wants was on offer: ach = a hard target, skill growth, results recognised; aff = team time, a 1:1, a coffee chat; pow = a lead role, being consulted, a visible role */
  E.reward13 = function (S, p, kind, d) { if (!p || !p.rew13) return; p.rew13[kind] = clamp((p.rew13[kind] || 0) + d, 0, 1); };

  /* ---------- T1 Expectancy theory (Vroom): E, I, V ----------
     effE = clamp(skillFit(p, target) - 0.6 x overload + 0.1 x coached in the last 4 weeks, 0, 1)       can I hit my target
     effI = 0.5 x promiseRecord + 0.3 x jProc / 100 + 0.2 x mgrFollowThrough                           will it lead to what was promised
     effV = 0.3 floor + what is on offer for p.motive + motivators (T4) + role fit (T3)                 do I want it
     Reads: skills, load, p.target, p.promises, p.jProc, p.motive, p.rew13, p.motivator. Writes: p.effE, p.effI, p.effV. */
  E.skillFit13 = function (S, p) {
    var q = E.posOf(S, p), n = 0, t = 0; if (!q) return .85;
    q.tasks.forEach(function (x) { var gap = E.sk(p, x.skill) - x.req; t += gap >= 0 ? 1 : gap === -1 ? .75 : .5; n++; });
    return n ? t / n : .85;
  };
  E.promiseRecord13 = function (kept, broken) { return (kept + 1) / (kept + broken + 2); };
  function recordOf(p) { var k = 0, b = 0; (p.promises || []).forEach(function (x) { if (x.state === 'kept') k++; else if (x.state === 'broken') b++; }); return E.promiseRecord13(k, b); }
  /* mgrFollowThrough: how reliably this person's manager does what they said. For the player: the record on all promises. For a head: the share of their own items closed on time. */
  E.follow13 = function (S, p) {
    var m = E.mgrOf(S, p); if (!m || E.isMe(S, m)) { var T = S.th13 || { pk: 0, pb: 0 }; return E.promiseRecord13(T.pk || 0, T.pb || 0); }
    return working(m) ? clamp(m.lastRate == null ? E.mgrEff(S, m) : m.lastRate, 0, 1) : .3;   /* a head: the share of their own work that landed on time last week */
  };
  E.eff13 = function (S, p) {
    if (!p || p.jDist == null) return;
    var w = W.T1, fit = E.fits13(S, p), over = Math.max(0, E.loadOf(S, p) - 1), coached = p.coachW13 != null && S.week - p.coachW13 <= 4 ? 1 : 0;
    p.effE = clamp(E.skillFit13(S, p) - (w.shift[p.target] || 0) - w.overload * over + w.coached * coached + (fit ? W.T3.fitE : 0), 0, 1);
    p.effI = clamp(w.wPromise * recordOf(p) + w.wProc * p.jProc / 100 + w.wFollow * E.follow13(S, p), 0, 1);
    p.effV = clamp(w.vFloor + w.vOffer * Math.min(1, p.rew13[p.motive] || 0) + w.vMotivator * p.motivator / 100 + (fit ? W.T3.fitV : 0), w.vFloor, 1);
  };
  /* effortMult = clamp(0.7 + 0.5 x (E x I x V)^(1/3) + the older stress, morale and trait modifiers, 0.7, 1.2).
     Morale above its neutral point adds nothing (T4: comfort removes a drag, it does not push anyone above normal). Replaces effortMult() in engine-core.js. */
  E.effort13 = function (S, p) {
    if (p.effE == null) { if (!S.th13) ensure(S); if (p.jDist == null) E.init13(S, p, true); E.eff13(S, p); if (p.effE == null) return E.effortOld13(S, p); }
    var w = W.T1, core = Math.pow(Math.max(0, p.effE * p.effI * p.effV), 1 / 3);
    var x = w.base + w.core * core + (p.d.c - 50) / 400 + Math.min(0, (p.morale - W.T4.morale) / 250) - Math.max(0, p.stress - 65) / 200;
    if (has(p, 'dedicated')) x += .04; if (has(p, 'easygoing')) x -= .04; if (has(p, 'gogetter')) x += .03;
    if (has(p, 'slacker') && !p.observed) x -= .08;
    x += [0, .02, .035][E.ben(S, 'bonus')] || 0; x -= .01 * E.ben(S, 'leave');
    if (p.off13 === S.week) x *= w.dayOff;
    return clamp(x, w.lo, w.hi);
  };

  /* ---------- the weekly tick: runs when a week closes, before the week number moves on ---------- */
  E.week13 = function (S) {
    var T = ensure(S); E.sync13(S);
    var wk = S.week, t2 = W.T2, t4 = W.T4, w1 = W.T1;
    staff(S).forEach(function (p) {
      if (!working(p)) return;
      /* T4: motivators fade, comfort fixes wear off */
      p.motivator = clamp(p.motivator * (1 - t4.decay), 0, 100);
      for (var k in p.fix13) { p.fix13[k] *= 1 - t4.fixDecay; if (p.fix13[k] < 1) delete p.fix13[k]; }
      /* T1 V: what was on offer fades; the job itself and a good head keep a little going */
      var m = E.mgrOf(S, p), head = m && !E.isMe(S, m) && working(m) ? clamp(E.mgrEff(S, m), 0, 1) : 0;
      for (var r in p.rew13) p.rew13[r] = clamp(p.rew13[r] * (1 - w1.rewDecay), 0, 1);
      p.rew13[p.motive] = clamp(p.rew13[p.motive] + w1.rewJob + w1.rewHead * head, 0, 1);
      if (p.target === 'extreme') E.reward13(S, p, 'ach', .12); else if (p.target === 'stretch') E.reward13(S, p, 'ach', .06);
      var q = E.posOf(S, p); if (q && q.isMgr) E.reward13(S, p, 'pow', .1);
      /* T2 and T3: a low meter or a seat that does not suit the driver adds to the chance of leaving, while it lasts */
      var low = (p.jDist < t2.flightLow ? 1 : 0) + (p.jProc < t2.flightLow ? 1 : 0) + (p.jInter < t2.flightLow ? 1 : 0);
      p.sting13 = (p.sting13 || 0) * (1 - t2.stingDecay);   /* T1, T2: a broken promise or bad news by message is remembered for a while */
      var add = low * t2.flightPer + (E.fits13(S, p) ? 0 : W.T3.misfitFlight) + t2.stingFlight * (p.sting13 || 0) + E.crowdLeave13(E.crowding ? E.crowding(S, E.locOf(S, p)) : 0);
      p.flight = Math.max(0, (p.flight || 0) - (p.fl13 || 0)) + add; p.fl13 = add;
    });
    E.peers13(S); E.hyg13(S);
    if (E.people13Week) E.people13Week(S, wk);
    staff(S).forEach(function (p) { E.eff13(S, p); });
    E.sync13(S);
  };

  /* ---------- hooks into the older rules ---------- */
  var newGame0 = E.newGame;
  E.newGame = function () { var S = newGame0.apply(this, arguments); ensure(S); return S; };
  var hire0 = E.hire;
  E.hire = function (S) { var r = hire0.apply(this, arguments); if (r && r.ok && S.th13) { var p = S.people[r.pid]; if (p) { E.init13(S, p, false); E.peers13(S); E.hyg13(S); E.eff13(S, p); } } return r; };
  var endWeek0 = E.endWeek;
  E.endWeek = function (S) { E.week13(S); return endWeek0.apply(this, arguments); };
  var runDay0 = E.runDay;
  E.runDay = function (S) { if (!S.th13) ensure(S); var r = runDay0.apply(this, arguments); E.sync13(S); return r; };
})(typeof window !== 'undefined' ? window : globalThis);
