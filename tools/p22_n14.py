"""v0.6 note 14: a 1:1 topic "Develop yourself", and people asking you for training (for themselves, or a Mentor manager for the team).
Approve (money, and a day or two away from work), offer coaching instead, or decline."""
from patchlib import rep, after, before, region, done

rep('engine-core.js', "    if (S.relief && S.relief[p.id]) h += S.relief[p.id];\n", "    if (S.relief && S.relief[p.id]) h += S.relief[p.id];\n    /* v0.6: a course this week takes its hours out of the work week */\n    if (p.trainWk === S.week && p.trainHrs) h += p.trainHrs;\n", tag='loadOf course')

before('engine-v6.js', "  /*V6-RULES*/", r"""  /* ---------- Note 14: "Develop yourself", and people who ask you for training ---------- */
  E.COURSE = { online: { en: 'online course', cost: 6000, hrs: 8, xp: 40, days: 1 }, onsite: { en: 'two-day course', cost: 18000, hrs: 16, xp: 80, days: 2 } };
  /* the skill they most need to grow: the widest gap to what their seat needs, else the weakest skill their seat uses */
  E.growSkill = function (S, p) {
    var q = posOf(S, p), need = {}; if (!q) return null;
    (q.tasks.length ? q.tasks : q.reliefTasks || []).forEach(function (t) { need[t.skill] = Math.max(need[t.skill] || 0, t.req); });
    var best = null; Object.keys(need).forEach(function (k) { var gap = need[k] - sk(p, k); if (sk(p, k) < 5 && (!best || gap > best.gap || (gap === best.gap && sk(p, k) < sk(p, best.k)))) best = { k: k, gap: gap }; });
    if (best) return best.k;
    var core = D.SKILLS.filter(function (s) { return s.cat === 'core' && sk(p, s.id) < 3; }); return core.length ? core[0].id : null;
  };
  /* the 1:1 topic: whether they take it up depends on who they are and how full their week is */
  E.growTalk = function (S, p) {
    var L = E.loadOf(S, p), ch = .45 + (has(p, 'gogetter') ? .3 : 0) + (has(p, 'dedicated') ? .25 : 0) - (has(p, 'slacker') ? .35 : 0) - (L > 1.1 ? .2 : 0) + (p.trustCeo - 50) / 400;
    var skl = E.growSkill(S, p), m = { ic: 'one', pid: p.id };
    if (!skl) { log(S, 'people', p.name + ' is already strong in everything their seat needs.', m); return false; }
    if (rnd(S) < clamp(ch, .05, .95)) {
      p.grow = { skill: skl, until: S.week + 6 }; p.askTrain = Math.min(.4, (p.askTrain || 0) + .1);
      log(S, 'people', p.name + ' takes it up: they will work on ' + D.SKILL[skl].en + ' over the next six weeks.', m); return true;
    }
    log(S, 'people', L > 1.1 ? p.name + ' agrees, but their week is too full to do anything about it.' : p.name + ' nods. You doubt anything will change.', m); return false;
  };
  var oneTopic14 = E.oneTopic;
  E.oneTopic = function (S, p, topic) { if (topic && topic.k === 'grow') { if (working(p)) E.growTalk(S, p); return; } return oneTopic14(S, p, topic); };
  function trainOpen(S) { return S.backlog.filter(function (x) { return x.kind === 'support' && x.what === 'train'; }); }
  E.trainOpen = trainOpen;
  E.makeTrain = function (S, p, team) {
    var skl, how, n = 1, members = null;
    if (team) {
      var q = posOf(S, p), cnt = {};
      members = E.reportsOf(S, q.id).map(function (id) { return holder(S, id); }).filter(function (m) { return act(m); });
      if (members.length < 2) return null;
      members.forEach(function (m) { var k = E.growSkill(S, m); if (k) cnt[k] = (cnt[k] || 0) + 1; });
      skl = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0]; if (!skl) return null; how = 'online'; n = members.length;
    } else { skl = E.growSkill(S, p); if (!skl) return null; how = Math.max(0, (posOf(S, p) ? 3 : 2) - sk(p, skl)) >= 2 ? 'onsite' : 'online'; }
    var x = { kind: 'support', what: 'train', pid: p.id, skill: skl, how: how, team: !!team, n: n, cost: E.COURSE[how].cost * n, due: S.week + 2 };
    if (members) x.pids = members.map(function (m) { return m.id; });
    E.pushBacklog(S, x); p.trainAsk = S.week;
    log(S, 'people', E.trainTitle(S, x) + '.', { ic: 'review', pid: p.id });
    return x;
  };
  E.trainTitle = function (S, x) { var c = E.COURSE[x.how]; return x.team ? nm(S, x.pid) + ' asks for ' + D.SKILL[x.skill].en + ' training for the team' : nm(S, x.pid) + ' asks to go on a ' + c.en + ' in ' + D.SKILL[x.skill].en; };
  E.trainWeek = function (S) {
    people(S).forEach(function (p) {
      if (!act(p)) return;
      if (p.grow) { if (p.grow.until < S.week) { log(S, 'people', p.name + ' has finished their six weeks on ' + D.SKILL[p.grow.skill].en + '.', { ic: 'one', pid: p.id }); delete p.grow; } else E.addXpTo(S, p, p.grow.skill, 7 * p.potential); }
      if (p.trainWk === S.week && p.trainSkill) { var up = E.addXpTo(S, p, p.trainSkill, (p.trainXp || 40) * p.potential); log(S, 'good', p.name + ' finished the course on ' + D.SKILL[p.trainSkill].en + (up ? ' and moved up a level.' : '.'), { ic: 'review', pid: p.id }); delete p.trainSkill; }
    });
    if (S.week < 3 || trainOpen(S).length >= 2) return;
    var asked = false;
    people(S).forEach(function (p) {
      if (asked || !act(p) || S.week - (p.trainAsk == null ? -99 : p.trainAsk) < 10 || S.backlog.some(function (x) { return x.kind === 'support' && x.pid === p.id; })) return;
      var q = posOf(S, p), mentorTeam = q && q.isMgr && has(p, 'mentor');
      var ch = (p.grow ? .12 : 0) + (p.askTrain || 0) * .1 + (has(p, 'gogetter') ? .025 : 0) + (has(p, 'dedicated') ? .02 : 0) + (has(p, 'restless') ? .02 : 0) + (mentorTeam ? .02 : 0);
      if (!ch || rnd(S) >= ch) return;
      asked = !!E.makeTrain(S, p, mentorTeam && !p.grow && rnd(S) < .6);
    });
  };
  /* the answer: approve, coaching instead, or decline */
  E.decideTrain = function (S, id, ans) {
    var x = S.backlog.filter(function (y) { return y.id === id; })[0]; if (!x || x.what !== 'train') return { err: 'That request is closed' };
    S.backlog.splice(S.backlog.indexOf(x), 1);
    var p = S.people[x.pid]; if (!act(p)) return { ok: true, msg: '' };
    var c = E.COURSE[x.how], who = x.team ? (x.pids || []).map(function (id) { return S.people[id]; }).filter(act) : [p], msg;
    if (ans === 'approve') {
      spend(S, c.cost * who.length);
      who.forEach(function (m) { m.trainWk = S.week + 1; m.trainHrs = c.hrs; m.trainSkill = x.skill; m.trainXp = c.xp; bump(m, 'morale', 4); bump(m, 'trustCeo', 3); m.flight = Math.max(0, (m.flight || 0) - .02); });
      if (x.team) bump(p, 'trustCeo', 3);
      msg = 'Approved: ' + (x.team ? who.length + ' in the team go on' : p.name + ' goes on') + ' a ' + c.en + ' in ' + D.SKILL[x.skill].en + ' next week, ' + money(c.cost * who.length) + '. ' + (c.days === 2 ? 'Two days' : 'A day') + ' away from work.';
    } else if (ans === 'coach') {
      var mg = mgrOf(S, p), target = x.team ? p : p;
      if (x.team || mg.id !== 'ceo') { (x.team ? who : [p]).forEach(function (m) { E.addXpTo(S, m, x.skill, 12 * m.potential); }); msg = (x.team ? p.name + ' coaches the team' : mg.name + ' coaches ' + p.name) + ' on ' + D.SKILL[x.skill].en + ' instead. Slower, and free.'; }
      else { var at = E.addBlock(S, { t: 'coach', pid: p.id, skill: x.skill }); msg = at >= 0 ? 'You will coach ' + p.name + ' on ' + D.SKILL[x.skill].en + ' yourself: ' + D.DAYS[Math.floor(at / 4)] + ' ' + D.SLOTS[at % 4] + '.' : 'You offer to coach ' + p.name + ' yourself, but there is no free block this week.'; }
      bump(target, 'trustCeo', 1); bump(target, 'morale', has(target, 'gogetter') ? -2 : -1);
    } else {
      p.trainNo = (p.trainNo || 0) + 1; bump(p, 'morale', -3);
      if ((has(p, 'gogetter') || has(p, 'restless')) && p.trainNo >= 2) p.flight = (p.flight || 0) + .04;
      if (x.team) who.forEach(function (m) { if (m !== p) bump(m, 'morale', -1); });
      msg = 'Declined: ' + E.trainTitle(S, x).replace(/ asks /, ' asked ') + '.' + (p.trainNo >= 2 && (has(p, 'gogetter') || has(p, 'restless')) ? ' ' + first(p.name) + ' has been turned down before, and it shows.' : '');
    }
    log(S, ans === 'decline' ? 'people' : 'good', msg, { ic: 'review', pid: p.id });
    return { ok: true, msg: msg, choice: ans };
  };
  var bt14 = E.backlogTitle;
  E.backlogTitle = function (S, x) { return x && x.what === 'train' ? E.trainTitle(S, x) : bt14(S, x); };
  var decide14 = E.decide;
  E.decide = function (S, id, yes) {
    var x = S.backlog.filter(function (y) { return y.id === id; })[0];
    if (!x || x.what !== 'train') return decide14(S, id, yes);
    if (yes === 2) return { err: 'There is no record to ask for' };
    return E.decideTrain(S, id, yes ? 'approve' : 'decline');
  };
  var managerWeek14 = E.managerWeek;
  E.managerWeek = function (S) { managerWeek14(S); E.trainWeek(S); };
  var endWeek14 = E.endWeek;
  E.endWeek = function (S) {
    trainOpen(S).slice().forEach(function (x) {
      if (x.due > S.week) return;
      S.backlog.splice(S.backlog.indexOf(x), 1);
      var p = S.people[x.pid]; if (!act(p)) return;
      p.trainNo = (p.trainNo || 0) + 1; bump(p, 'morale', -3); bump(p, 'trustCeo', -2);
      if ((has(p, 'gogetter') || has(p, 'restless')) && p.trainNo >= 2) p.flight = (p.flight || 0) + .04;
      log(S, 'bad', p.name + ' never heard back about the training.', { ic: 'review', pid: p.id });
    });
    return endWeek14(S);
  };

""", tag='n14 rules')

# the 1:1 options: a "Develop yourself" row
rep('ui-cal.js', """    return often + '<h4>Talk about</h4><div class="rows"><button class="row' + (!cur ? ' sel' : '') + '" data-act="pickTopic" data-k=""><span class="f-ic">' + ico(IC.one, 15) + '</span><span class="row-m"><b>Nothing special</b><small>Trust, and you learn who they are</small></span></button></div>' + dash + own + team + evs;""",
    """    var grow = '<button class="row' + (on('grow', 'grow') ? ' sel' : '') + '" data-act="pickTopic" data-k="grow" data-v="grow" data-label="Develop yourself"><span class="f-ic">' + ico(IC.review, 15) + '</span><span class="row-m"><b>Develop yourself</b><small>Ask them to take their own growth in hand. They may, or may not.</small></span></button>';
    return often + '<h4>Talk about</h4><div class="rows"><button class="row' + (!cur ? ' sel' : '') + '" data-act="pickTopic" data-k=""><span class="f-ic">' + ico(IC.one, 15) + '</span><span class="row-m"><b>Nothing special</b><small>Trust, and you learn who they are</small></span></button>' + grow + '</div>' + dash + own + team + evs;""", tag='grow topic row')

rep('ui-core.js', "      if (x.what === 'case') return U.caseCard ? U.caseCard(S, x) : '';\n", "      if (x.what === 'case') return U.caseCard ? U.caseCard(S, x) : '';\n      if (x.what === 'train') return U.trainCard ? U.trainCard(S, x) : '';\n", tag='train card branch')

before('ui-v6.js', "  /*V6-UI*/", r"""  /* ---------- Note 14: a training request in the bell ---------- */
  U.trainCard = function (S, x) {
    var p = S.people[x.pid]; if (!p) return '';
    var c = E.COURSE[x.how], due = x.due <= S.week, mg = E.mgrOf(S, p);
    var why = x.team ? (x.pids || []).length + ' people, ' + money(x.cost) + ' in all, ' + (c.days === 2 ? 'two days' : 'a day') + ' away from work each.' : money(x.cost) + ', ' + (c.days === 2 ? 'two days' : 'a day') + ' away from work next week. ' + (p.grow ? 'They are working on it since your 1:1.' : '');
    var coachTip = x.team ? first(p.name) + ' coaches the team. Free, and slower.' : mg.id === 'ceo' ? 'You coach them yourself: one block of yours this week.' : first(mg.name) + ' coaches them. Free, and slower.';
    var ch = [['approve', 'Approve', 'Money and time away now; a real step up in the skill.'], ['coach', 'Coaching instead', coachTip], ['decline', 'Decline', 'No cost. Turning down the ambitious twice makes them look elsewhere.']];
    return '<div class="bl-card dec case train' + (due ? ' due' : '') + '"><h4>' + ico(IC.review, 15) + ' ' + rich(E.trainTitle(S, x)) + '</h4><p>' + rich(why) + '</p>' +
      '<div class="case-ch">' + ch.map(function (y) { return '<button class="btn small" data-act="trainDo" data-id="' + x.id + '" data-c="' + y[0] + '" data-tip="' + esc(y[2]) + '"><b>' + y[1] + '</b><small>' + esc(y[2]) + '</small></button>'; }).join('') + '</div>' +
      '<div class="bl-act"><span class="pill ' + (due ? 'bad' : 'mixed') + '">' + (due ? 'Answer this week' : 'Answer by week ' + x.due) + '</span><button class="btn small" data-act="seePerson" data-id="' + p.id + '">See ' + esc(first(p.name)) + '</button></div></div>';
  };
  U.ACT.trainDo = function (d) { var r = E.decideTrain(U.state, d.id, d.c); toast(r.err || r.msg || 'Done.'); save(); render(); };
  /* presets: the 1:1s with every direct report can carry "Develop yourself" too */
  var presetTopic14 = U.ACT.presetTopic;
  U.ACT.presetTopic = function (d) { if (d.v === 'grow') { UI.pick.topic = { k: 'grow', v: 'grow', label: 'Develop yourself' }; render(); return; } presetTopic14(d); };

""", tag='n14 ui')
rep('ui-v6.js', """'<h4>Talk about</h4><div class="chips topic-chips"><button class="chip' + (!P.topic ? ' on' : '') + '" data-act="presetTopic" data-v="">Nothing special</button>' +""",
    """'<h4>Talk about</h4><div class="chips topic-chips"><button class="chip' + (!P.topic ? ' on' : '') + '" data-act="presetTopic" data-v="">Nothing special</button><button class="chip' + (P.topic && P.topic.k === 'grow' ? ' on' : '') + '" data-act="presetTopic" data-v="grow">Develop yourself</button>' +""", tag='preset grow chip')
done()
# follow-up fixes applied by /tmp/f14.py: E.money in ui-v6 trainCard; series and repeats keep a 'grow' topic (engine-more planMore, engine-v6 clean)
