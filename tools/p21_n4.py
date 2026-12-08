"""v0.6 note 4: ten kinds of people case. Each lands in the bell as a decision card with three answers;
ignoring one past its due date has its own cost. About twenty a year, at most two open, cooldowns per kind and per person."""
from patchlib import rep, after, before, region, done

rep('engine-week.js', "out.push({ sev: 'warn', text: p.name + ' is off sick this week.', go: 'org' });", "out.push({ sev: 'warn', text: p.name + (p.offWhy === 'family' ? ' is away this week: a family emergency.' : p.offWhy === 'rest' ? ' is at home resting this week.' : ' is off sick this week.'), go: 'org' });", tag='away alert')

before('engine-v6.js', "  /*V6-RULES*/", r"""  /* ---------- Note 4: ten kinds of people case, three answers each ---------- */
  function act(p) { return !!p && working(p) && p.status === 'active' && p.id !== 'ceo'; }
  function teamOf(S, d) { return deptMembers(S, d).filter(working); }
  function matesOf(S, p) { return teamOf(S, p.dept).filter(function (m) { return m.id !== p.id; }); }
  function spend(S, amt) { S.cash -= amt; S.wkAcc = S.wkAcc || {}; S.wkAcc.oneoff = (S.wkAcc.oneoff || 0) + amt; }
  function under(S, p) { return E.payGap(S, p) < -.05; }
  function nm(S, id) { return S.people[id] ? S.people[id].name : 'someone'; }
  function resign(S, p) { p.status = 'notice'; addUnc(S, 3); E.pushBacklog(S, { kind: 'retention', pid: p.id, due: S.week + 2 }); }
  function leaveIn(S, p, w) { p.status = 'notice'; p.leaveAt = S.week + w; addUnc(S, 2); }
  function clientHears(S, ch, hit) { if (rnd(S) < ch) { S.meters.sat = clamp(S.meters.sat - hit, 0, 100); return true; } return false; }
  function bumpAll(list, k, v) { list.forEach(function (m) { bump(m, k, v); }); }
  function headOf(S, d) { var hp = E.headPos(S, d); return hp ? holder(S, hp.id) : null; }
  function scored(list, f) { return list.map(function (p) { return { p: p, w: f(p) }; }).filter(function (x) { return x.w > 0; }); }
  var C = {};
  C.offer = { ic: 'door', base: 1,
    title: function (S, x) { return 'A competitor offers ' + nm(S, x.pid) + ' a job'; },
    text: function (S, x) { var p = S.people[x.pid]; return 'They have until the end of next week to answer.' + (under(S, p) ? ' They are paid ' + pct(-E.payGap(S, p)) + ' under the market.' : ''); },
    who: function (S) { return scored(people(S).filter(act), function (p) { return (has(p, 'gogetter') ? 2 : 0) + (has(p, 'restless') ? 2 : 0) + (under(S, p) ? 2 : 0) + (p.morale < 50 ? 1 : 0); }); },
    ch: [
      { id: 'counter', label: 'Counter-offer', tip: 'Ten per cent more pay, every month. They stay. The team may hear about it.', run: function (S, x, p) {
        p.salary = Math.round(p.salary * 1.1); p.flight = 0; bump(p, 'morale', 5); bump(p, 'trustCeo', 3);
        var heard = matesOf(S, p).some(function (m) { return has(m, 'gossip'); }); if (heard) matesOf(S, p).forEach(function (m) { bump(m, 'morale', has(m, 'envious') ? -4 : -1.5); });
        return p.name + ' stays, on ' + money(p.salary) + ' a month.' + (heard ? ' Word of the raise gets round the team.' : ''); } },
      { id: 'talk', label: 'Talk about their future', tip: 'No money. It works if they trust you.', run: function (S, x, p) {
        var stay = .3 + p.trustCeo / 200 + (has(p, 'dedicated') ? .2 : 0) - (has(p, 'restless') ? .15 : 0) - (under(S, p) ? .2 : 0);
        if (rnd(S) < stay) { p.flight = Math.max(0, (p.flight || 0) - .02); bump(p, 'morale', 3); bump(p, 'trustCeo', 3); return p.name + ' turns the offer down after your talk.'; }
        resign(S, p); return p.name + ' takes the offer. You have two weeks for a retention talk.'; } },
      { id: 'go', label: 'Let them go', tip: 'They leave in two weeks, on good terms. No raise, no fight.', run: function (S, x, p) { leaveIn(S, p, 2); bumpAll(matesOf(S, p), 'morale', -1); return p.name + ' leaves in two weeks, on good terms.'; } }],
    ignore: function (S, x, p) { resign(S, p); return p.name + ' heard nothing from you and took the offer.'; } };
  C.credit = { ic: 'trophy', base: 1,
    title: function (S, x) { return nm(S, x.pid) + ' took the credit for ' + nm(S, x.pid2) + '\'s work with a client'; },
    text: function () { return 'The client thanked the wrong person, and the team knows it.'; },
    who: function (S) { return scored(people(S).filter(act).filter(function (p) { return matesOf(S, p).length; }), function (p) { return (has(p, 'politician') ? 2 : 0) + (has(p, 'ego') ? 2 : 0); }); },
    pair: function (S, p) { var ms = matesOf(S, p).filter(act); ms.sort(function (a, b) { return (has(b, 'mentor') || has(b, 'dedicated') || has(b, 'krengjai') ? 1 : 0) - (has(a, 'mentor') || has(a, 'dedicated') || has(a, 'krengjai') ? 1 : 0); }); return ms[0]; },
    ch: [
      { id: 'private', label: 'Raise it with them, in private', tip: 'It stops. They are not pleased with you.', run: function (S, x, p, q) { bump(p, 'trustCeo', -3); bump(p, 'morale', -2); bump(q, 'morale', 3); bump(q, 'trustCeo', 3); E.addTie(S, q.id, p.id, -3); return 'You speak to ' + p.name + '. ' + first(q.name) + ' hears that you did.'; } },
      { id: 'leave', label: 'Leave it', tip: 'No fuss now. ' + 'The one who did the work notices.', run: function (S, x, p, q) { bump(q, 'morale', -5); bump(q, 'trustCeo', -5); q.flight = (q.flight || 0) + .02; E.addTie(S, q.id, p.id, -8); bump(p, 'morale', 1); return 'You let it go. ' + q.name + ' noticed.'; } },
      { id: 'public', label: 'Credit the real author with the client', tip: 'Fixed in front of the client. The one who took the credit loses face.', run: function (S, x, p, q) { bump(q, 'morale', 5); bump(q, 'trustCeo', 5); S.meters.sat = clamp(S.meters.sat + 1, 0, 100); bump(p, 'trustCeo', -6); bump(p, 'morale', -5); if (has(p, 'ego')) p.flight = (p.flight || 0) + .03; E.addTie(S, p.id, q.id, -5); return 'You tell the client whose work it was. ' + p.name + ' loses face.'; } }],
    ignore: function (S, x, p, q) { return C.credit.ch[1].run(S, x, p, q); } };
  C.family = { ic: 'home', base: .8,
    title: function (S, x) { return nm(S, x.pid) + ' needs days off for a family emergency'; },
    text: function () { return 'They ask for the rest of this week.'; },
    who: function (S) { return scored(people(S).filter(act), function () { return 1; }); },
    ch: [
      { id: 'approve', label: 'Give them the days', tip: 'Away for the rest of this week. The team covers. Loyalty for a long time.', run: function (S, x, p) { p.sick = Math.max(p.sick || 0, 1); p.offWhy = 'family'; bump(p, 'trustCeo', 6); bump(p, 'morale', 3); p.flight = Math.max(0, (p.flight || 0) - .02); bumpAll(matesOf(S, p), 'stress', 2.5); return p.name + ' is away for the rest of the week. The team covers.'; } },
      { id: 'half', label: 'Two days, then back', tip: 'Less cover needed, less goodwill.', run: function (S, x, p) { bump(p, 'trustCeo', 1); bump(p, 'morale', -1); bump(p, 'stress', 4); bumpAll(matesOf(S, p), 'stress', 1); return p.name + ' takes two days and comes back.'; } },
      { id: 'decline', label: 'Not now', tip: 'The work goes on. They will not forget it, and the team sees.', run: function (S, x, p) { bump(p, 'morale', -10); bump(p, 'trustCeo', -10); bump(p, 'stress', 8); p.flight = (p.flight || 0) + .05; bumpAll(matesOf(S, p), 'morale', -1.5); return 'You turn ' + p.name + ' down. The team sees it.'; } }],
    ignore: function (S, x, p) { p.sick = Math.max(p.sick || 0, 1); p.offWhy = 'family'; bump(p, 'trustCeo', -6); bump(p, 'morale', -3); return p.name + ' heard nothing back and went home to the family anyway.'; } };
  C.breakdown = { ic: 'frown', base: 1.2,
    title: function (S, x) { return nm(S, x.pid) + ' broke down in a meeting'; },
    text: function (S, x) { var p = S.people[x.pid]; return 'Their week is at ' + pct(E.loadOf(S, p)) + ' of a full one.'; },
    who: function (S) { return scored(people(S).filter(act), function (p) { var hot = p.stress > 68 || E.loadOf(S, p) > 1.12; return hot ? p.stress / 25 + (has(p, 'worrier') ? 2 : 0) + (has(p, 'dedicated') ? 1 : 0) : 0; }); },
    ch: [
      { id: 'home', label: 'Send them home to rest', tip: 'Away for the rest of the week. Stress comes right down.', run: function (S, x, p) { p.sick = Math.max(p.sick || 0, 1); p.offWhy = 'rest'; bump(p, 'stress', -18); bump(p, 'trustCeo', 4); return p.name + ' goes home to rest.'; } },
      { id: 'talk', label: 'A 1:1 this week', tip: 'Takes one of your blocks. You hear what is behind it.', run: function (S, x, p) { bump(p, 'stress', -4); bump(p, 'trustCeo', 2); if (!S.backlog.some(function (y) { return y.kind === 'req1on1' && y.pid === p.id; })) E.pushBacklog(S, { kind: 'req1on1', pid: p.id, due: S.week }); E.reveal(S, p, 1); return 'A 1:1 with ' + p.name + ' is waiting for a block this week.'; } },
      { id: 'lighten', label: 'Take work off them', tip: 'Their stress drops. Teammates carry the rest.', run: function (S, x, p) { bump(p, 'stress', -10); bump(p, 'morale', 2); var ms = matesOf(S, p); bumpAll(ms, 'stress', 3); bumpAll(ms, 'morale', -.5); return 'Some of ' + p.name + '\'s work moves to the team.'; } }],
    ignore: function (S, x, p) { bump(p, 'stress', 8); bump(p, 'morale', -5); p.flight = (p.flight || 0) + .04; if (has(p, 'worrier') && rnd(S) < .5) { p.sick = Math.max(p.sick || 0, 1); } return 'Nobody followed up on ' + p.name + '. It is getting worse.'; } };
  C.praise = { ic: 'trophy', base: 1,
    title: function (S, x) { return 'A client praises ' + nm(S, x.pid) + ' by name'; },
    text: function () { return 'The client went out of their way to say it.'; },
    who: function (S) { return scored(people(S).filter(act).filter(function (p) { return p.dept === 'sales' || p.dept === 'delivery'; }), function (p) { return Math.max(0, sk(p, 'cus') - 1) + (has(p, 'meticulous') ? 2 : 0) + (p.lastRate >= .95 ? 1 : 0); }); },
    ch: [
      { id: 'public', label: 'Recognise it in front of everyone', tip: 'A big lift for them. Anyone envious minds.', run: function (S, x, p) { bump(p, 'morale', 6); bump(p, 'trustCeo', 4); matesOf(S, p).forEach(function (m) { bump(m, 'morale', has(m, 'envious') ? -3 : 1); }); if (S.depts[p.dept]) S.depts[p.dept].align = clamp(S.depts[p.dept].align + 1, 0, 100); return 'You tell the whole team what the client said about ' + p.name + '.'; } },
      { id: 'private', label: 'Thank them in private', tip: 'A smaller lift. Nobody else is involved.', run: function (S, x, p) { bump(p, 'morale', 4); bump(p, 'trustCeo', 3); return 'You thank ' + p.name + ' in private.'; } },
      { id: 'nothing', label: 'Say nothing', tip: 'It is their job. They may not see it that way.', run: function (S, x, p) { bump(p, 'morale', has(p, 'dedicated') ? -4 : -2); return 'You say nothing. ' + p.name + ' notices.'; } }],
    ignore: function (S, x, p) { return C.praise.ch[2].run(S, x, p); } };
  C.leak = { ic: 'coins', base: .7, team: true,
    title: function (S, x) { return 'Salaries in ' + E.unit(S, x.dept).en + ' got shared in a LINE group'; },
    text: function (S, x) { var n = teamOf(S, x.dept).filter(function (p) { return under(S, p); }).length; return 'It started with ' + nm(S, x.pid) + '. ' + n + ' in the team ' + (n === 1 ? 'is' : 'are') + ' paid more than 5% under the market.'; },
    who: function (S) { return scored(people(S).filter(act).filter(function (p) { return has(p, 'gossip'); }), function (p) { return teamOf(S, p.dept).filter(function (m) { return under(S, m); }).length; }); },
    ch: [
      { id: 'explain', label: 'Explain how pay is set', tip: 'Takes the heat out. Those under the market still mind.', run: function (S, x, p) { addUnc(S, -3); teamOf(S, x.dept).forEach(function (m) { if (under(S, m)) bump(m, 'morale', -2); }); if (S.depts[x.dept]) S.depts[x.dept].align = clamp(S.depts[x.dept].align + 2, 0, 100); bump(p, 'trustCeo', -1); return 'You explain to ' + E.unit(S, x.dept).en + ' how pay is set.'; } },
      { id: 'review', label: 'Pay review for the team', tip: 'Everyone more than 5% under the market gets 5% more, every month.', run: function (S, x, p) { var n = 0; teamOf(S, x.dept).forEach(function (m) { if (under(S, m)) { m.salary = Math.round(m.salary * 1.05); bump(m, 'morale', 5); m.flight = Math.max(0, (m.flight || 0) - .02); n++; } else bump(m, 'morale', 1); }); addUnc(S, -2); return n + ' in ' + E.unit(S, x.dept).en + ' get 5% more pay.'; } },
      { id: 'leave', label: 'Leave it', tip: 'Nothing changes. It spreads.', run: function (S, x, p) { people(S).forEach(function (m) { if (working(m) && m.id !== 'ceo' && under(S, m)) { bump(m, 'morale', -4); m.flight = (m.flight || 0) + .02; } }); addUnc(S, 4); return 'You leave it. The numbers spread beyond ' + E.unit(S, x.dept).en + '.'; } }],
    ignore: function (S, x, p) { return C.leak.ch[2].run(S, x, p); } };
  C.hidden = { ic: 'warn', base: 1,
    title: function (S, x) { return nm(S, x.pid) + ' hid a mistake from a client'; },
    text: function () { return 'You found out first. The client has not, yet.'; },
    who: function (S) { return scored(people(S).filter(act), function (p) { return (has(p, 'krengjai') ? 2 : 0) + (has(p, 'worrier') ? 2 : 0) + (has(p, 'slacker') ? 2 : 0); }); },
    ch: [
      { id: 'own', label: 'Own it with the client yourself', tip: 'A small knock now, no surprise later.', run: function (S, x, p) { S.meters.sat = clamp(S.meters.sat - 2, 0, 100); bump(p, 'morale', -2); bump(p, 'trustCeo', 2); return 'You call the client and own the mistake.'; } },
      { id: 'coach', label: 'Coach them to fix it', tip: 'They learn from it. The client may still find out.', run: function (S, x, p) { bump(p, 'trustCeo', 3); var out = clientHears(S, .45, 6); return 'You coach ' + p.name + ' through the fix.' + (out ? ' The client found out anyway.' : ''); } },
      { id: 'warn', label: 'Formal warning', tip: 'Clear consequences. The team gets the message. The client may still find out.', run: function (S, x, p) { bump(p, 'morale', -8); bump(p, 'trustCeo', -6); bump(p, 'stress', 5); S.meters.compliance = clamp(S.meters.compliance - 2, 0, 100); matesOf(S, p).forEach(function (m) { if (has(m, 'krengjai')) bump(m, 'stress', 2); }); var out = clientHears(S, .4, 6); return p.name + ' gets a formal warning.' + (out ? ' The client found out anyway.' : ''); } }],
    ignore: function (S, x, p) { var out = clientHears(S, .6, 8); bump(p, 'morale', -2); return out ? 'The client found out about ' + p.name + '\'s mistake, and that you knew.' : 'Nobody acted on ' + p.name + '\'s mistake. This time the client did not find out.'; } };
  C.side = { ic: 'brief', base: .8,
    title: function (S, x) { return nm(S, x.pid) + ' freelances for a client\'s competitor'; },
    text: function () { return 'Evenings and weekends, they say.'; },
    who: function (S) { return scored(people(S).filter(act), function (p) { return (has(p, 'restless') ? 2 : 0) + (under(S, p) ? 2 : 0) + (has(p, 'gogetter') ? 1 : 0); }); },
    ch: [
      { id: 'talk', label: 'Talk to them', tip: 'Most stop. Some do not.', run: function (S, x, p) { if (rnd(S) < .55 + p.trustCeo / 250) { bump(p, 'trustCeo', -1); return p.name + ' agrees to stop.'; } p.flight = (p.flight || 0) + .05; S.meters.compliance = clamp(S.meters.compliance + 2, 0, 100); return p.name + ' says they will stop. You doubt it.'; } },
      { id: 'warn', label: 'Formal warning', tip: 'It stops. They resent it.', run: function (S, x, p) { bump(p, 'morale', -6); bump(p, 'trustCeo', -5); p.flight = (p.flight || 0) + .04; S.meters.compliance = clamp(S.meters.compliance - 2, 0, 100); return p.name + ' gets a formal warning and stops.'; } },
      { id: 'allow', label: 'Allow it, with rules', tip: 'They stay happy. A conflict-of-interest risk, and two jobs are tiring.', run: function (S, x, p) { bump(p, 'morale', 4); bump(p, 'trustCeo', 3); bump(p, 'stress', 4); S.meters.compliance = clamp(S.meters.compliance + 4, 0, 100); return 'You allow it, with rules. ' + p.name + ' is pleased.'; } }],
    ignore: function (S, x, p) { S.meters.compliance = clamp(S.meters.compliance + 4, 0, 100); var out = clientHears(S, .35, 4); return 'Nobody stopped ' + p.name + '\'s side work.' + (out ? ' A client heard about it.' : ''); } };
  C.tone = { ic: 'chat', base: 1, team: true,
    title: function (S, x) { return E.unit(S, x.dept).en + ' complains about ' + nm(S, x.pid) + '\'s tone'; },
    text: function (S, x) { return (S.people[x.pid] && has(S.people[x.pid], 'hothead') ? 'Raised voices, twice this week.' : 'Talked down to in meetings.') + ' They came to you, not to the manager.'; },
    who: function (S) { return scored(people(S).filter(act).filter(function (p) { var q = posOf(S, p); return q && q.isMgr && E.reportsOf(S, q.id).map(function (id) { return holder(S, id); }).filter(working).length >= 2; }), function (p) { return (has(p, 'hothead') ? 3 : 0) + (has(p, 'ego') ? 2 : 0); }); },
    team: function (S, p) { return E.reportsOf(S, posOf(S, p).id).map(function (id) { return holder(S, id); }).filter(working); },
    ch: [
      { id: 'mediate', label: 'Sit down with them all', tip: 'Takes a block of yours this week. Clears the air.', run: function (S, x, p) { var t = C.tone.team(S, p); bumpAll(t, 'morale', 2); t.forEach(function (m) { E.addTie(S, m.id, p.id, 3); }); bump(p, 'trustCeo', -1); if (!S.backlog.some(function (y) { return y.kind === 'req1on1' && y.pid === p.id; })) E.pushBacklog(S, { kind: 'req1on1', pid: p.id, due: S.week }); return 'A sit-down with ' + p.name + ' and the team is waiting for a block this week.'; } },
      { id: 'coach', label: 'Coach the manager', tip: 'Slower, and it lasts. The manager may bristle.', run: function (S, x, p) { bump(p, 'trustCeo', -2); E.addXpTo(S, p, 'cfm', 10); bumpAll(C.tone.team(S, p), 'morale', 1.5); return 'You start coaching ' + p.name + ' on how they handle people.'; } },
      { id: 'back', label: 'Back the manager', tip: 'The manager is pleased. The team learns not to come to you.', run: function (S, x, p) { var t = C.tone.team(S, p); bump(p, 'trustCeo', 4); bump(p, 'morale', 2); bumpAll(t, 'morale', -4); bumpAll(t, 'trustCeo', -3); t.forEach(function (m) { m.flight = (m.flight || 0) + .02; }); return 'You back ' + p.name + '. The team goes quiet.'; } }],
    ignore: function (S, x, p) { var t = C.tone.team(S, p); bumpAll(t, 'morale', -3); bumpAll(t, 'trustCeo', -2); return E.unit(S, x.dept).en + ' heard nothing back about ' + p.name + '.'; } };
  C.merit = { ic: 'coffee', base: .8, team: true,
    title: function (S, x) { return E.unit(S, x.dept).en + ' asks for a merit-making day and team dinner'; },
    text: function (S, x) { var n = teamOf(S, x.dept).length; return n + ' people. ' + money(1200 * n) + ' to fund it, ' + money(600 * n) + ' for half.'; },
    who: function (S) { var out = []; E.unitOrder(S).forEach(function (d) { var t = teamOf(S, d), h = headOf(S, d); if (t.length >= 3 && act(h)) out.push({ p: h, w: 1 + (S.depts[d] && S.depts[d].align > 60 ? 1 : 0) }); }); return out; },
    ch: [
      { id: 'fund', label: 'Fund it', tip: '฿1,200 a head. A real lift, and they grow closer.', run: function (S, x, p) { var t = teamOf(S, x.dept); spend(S, 1200 * t.length); bumpAll(t, 'morale', 5); bumpAll(t, 'stress', -3); for (var a = 0; a < t.length; a++) for (var b = a + 1; b < t.length && b < a + 4; b++) E.addTie(S, t[a].id, t[b].id, 2); if (S.depts[x.dept]) S.depts[x.dept].align = clamp(S.depts[x.dept].align + 2, 0, 100); return E.unit(S, x.dept).en + ' make merit and have dinner on the company: ' + money(1200 * t.length) + '.'; } },
      { id: 'half', label: 'Pay half', tip: '฿600 a head. They go, a little less happily.', run: function (S, x, p) { var t = teamOf(S, x.dept); spend(S, 600 * t.length); bumpAll(t, 'morale', 2); for (var a = 0; a < t.length; a++) for (var b = a + 1; b < t.length && b < a + 3; b++) E.addTie(S, t[a].id, t[b].id, 1); return 'You pay half: ' + money(600 * t.length) + '.'; } },
      { id: 'no', label: 'Not this time', tip: 'No cost. They mind.', run: function (S, x, p) { bumpAll(teamOf(S, x.dept), 'morale', -3); return 'You say no to ' + E.unit(S, x.dept).en + '.'; } }],
    ignore: function (S, x, p) { return C.merit.ch[2].run(S, x, p); } };
  E.CASES = C;
  E.caseOpen = function (S) { return S.backlog.filter(function (x) { return x.kind === 'support' && x.what === 'case'; }); };
  /* make one case of a kind, for a given person (tests and the weekly roll both use it) */
  E.makeCase = function (S, kind, p) {
    var c = C[kind]; if (!c || !p) return null;
    var x = { kind: 'support', what: 'case', ev: kind, pid: p.id, due: S.week + 2 };
    if (kind === 'credit') { var q = c.pair(S, p); if (!q) return null; x.pid2 = q.id; }
    if (c.team) x.dept = p.dept;
    if (kind === 'tone') x.dept = posOf(S, p).dept;
    E.pushBacklog(S, x); S.caseCool = S.caseCool || {}; S.caseCool[kind] = S.week + 8; p.caseWk = S.week;
    log(S, 'people', c.title(S, x) + '.', { ic: c.ic, pid: p.id });
    return x;
  };
  E.caseWeek = function (S) {
    if (S.week < 3 || E.caseOpen(S).length >= 2 || rnd(S) >= .42) return null;
    S.caseCool = S.caseCool || {};
    var kinds = Object.keys(C).map(function (k) {
      if ((S.caseCool[k] || 0) > S.week) return null;
      var cs = C[k].who(S).filter(function (y) { return S.week - (y.p.caseWk == null ? -99 : y.p.caseWk) >= 8 && (k !== 'credit' || C.credit.pair(S, y.p)); });
      var sum = 0; cs.forEach(function (y) { sum += y.w; }); return cs.length ? { k: k, cs: cs, sum: sum, w: C[k].base } : null;
    }).filter(Boolean);
    if (!kinds.length) return null;
    var tw = 0; kinds.forEach(function (y) { tw += y.w; });
    var r = rnd(S) * tw, kk = kinds[0]; for (var i = 0; i < kinds.length; i++) { r -= kinds[i].w; if (r <= 0) { kk = kinds[i]; break; } }
    var r2 = rnd(S) * kk.sum, pp = kk.cs[0].p; for (var j = 0; j < kk.cs.length; j++) { r2 -= kk.cs[j].w; if (r2 <= 0) { pp = kk.cs[j].p; break; } }
    return E.makeCase(S, kk.k, pp);
  };
  function caseRun(S, x, f) { var p = S.people[x.pid], q = x.pid2 ? S.people[x.pid2] : null; if (!p) return ''; if (x.pid2 && !q) return ''; return f(S, x, p, q); }
  E.decideCase = function (S, id, cid) {
    var x = S.backlog.filter(function (y) { return y.id === id; })[0]; if (!x || x.what !== 'case') return { err: 'That case is closed' };
    var c = C[x.ev], ch = c.ch.filter(function (y) { return y.id === cid; })[0]; if (!ch) return { err: 'Pick one of the three' };
    S.backlog.splice(S.backlog.indexOf(x), 1);
    var msg = caseRun(S, x, ch.run);
    if (msg) log(S, 'people', msg, { ic: c.ic, pid: x.pid });
    return { ok: true, msg: msg, kind: x.ev, choice: cid };
  };
  E.caseTitle = function (S, x) { return C[x.ev] ? C[x.ev].title(S, x) : 'A people case'; };
  E.caseText = function (S, x) { return C[x.ev] ? C[x.ev].text(S, x) : ''; };
  var bt4 = E.backlogTitle;
  E.backlogTitle = function (S, x) { return x && x.what === 'case' ? E.caseTitle(S, x) : bt4(S, x); };
  /* bots and old callers: yes = the first answer, no = the last */
  var decide4 = E.decide;
  E.decide = function (S, id, yes) {
    var x = S.backlog.filter(function (y) { return y.id === id; })[0];
    if (!x || x.what !== 'case') return decide4(S, id, yes);
    if (yes === 2) return { err: 'There is no record to ask for' };
    return E.decideCase(S, id, C[x.ev].ch[yes ? 0 : 2].id);
  };
  var managerWeek4 = E.managerWeek;
  E.managerWeek = function (S) { managerWeek4(S); E.caseWeek(S); };
  var endWeek4 = E.endWeek;
  E.endWeek = function (S) {
    /* a case nobody answered: its own cost */
    E.caseOpen(S).slice().forEach(function (x) {
      if (x.due > S.week) return;
      S.backlog.splice(S.backlog.indexOf(x), 1);
      var msg = caseRun(S, x, C[x.ev].ignore); if (msg) log(S, 'bad', msg, { ic: C[x.ev].ic, pid: x.pid });
    });
    /* people you let go leave on the day agreed */
    people(S).forEach(function (p) { if (p.leaveAt && p.leaveAt <= S.week && p.status === 'notice') { p.leaveAt = 0; log(S, 'info', p.name + ' leaves today, as agreed.', { ic: 'door', pid: p.id }); E.depart(S, p, 'resigned'); } });
    var r = endWeek4(S);
    people(S).forEach(function (p) { if (!(p.sick > 0)) delete p.offWhy; });
    return r;
  };

""", tag='n4 rules')

rep('ui-core.js', "      if (x.what === 'headcount') return headcountCard(S, x);\n", "      if (x.what === 'headcount') return headcountCard(S, x);\n      if (x.what === 'case') return U.caseCard ? U.caseCard(S, x) : '';\n", tag='case card branch')

before('ui-v6.js', "  /*V6-UI*/", r"""  /* ---------- Note 4: a people case in the bell: three answers ---------- */
  U.caseCard = function (S, x) {
    var c = E.CASES[x.ev], p = S.people[x.pid]; if (!c || !p) return '';
    var due = x.due <= S.week;
    return '<div class="bl-card dec case' + (due ? ' due' : '') + '" data-case="' + x.ev + '"><h4>' + ico(IC[c.ic] || IC.people, 15) + ' ' + rich(E.caseTitle(S, x)) + '</h4><p>' + rich(E.caseText(S, x)) + '</p>' +
      '<div class="case-ch">' + c.ch.map(function (ch) { return '<button class="btn small" data-act="caseDo" data-id="' + x.id + '" data-c="' + ch.id + '" data-tip="' + esc(ch.tip) + '"><b>' + esc(ch.label) + '</b><small>' + esc(ch.tip) + '</small></button>'; }).join('') + '</div>' +
      '<div class="bl-act"><span class="pill ' + (due ? 'bad' : 'mixed') + '">' + (due ? 'Answer this week' : 'Answer by week ' + x.due) + '</span><button class="btn small" data-act="seePerson" data-id="' + p.id + '">See ' + esc(first(p.name)) + '</button></div></div>';
  };
  U.ACT.caseDo = function (d) { var r = E.decideCase(U.state, d.id, d.c); toast(r.err || r.msg || 'Done.'); save(); render(); };

""", tag='n4 ui')
done()
