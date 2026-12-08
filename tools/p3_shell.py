# v0.5 stage 2: hooks in the existing UI files for the new shell, bell, week-run view, calendar and results.
from patchlib import rep, after, before, done

# ---------------- engine-core.js: mark lines written while the week closes ----------------
rep('engine-core.js', "    if (meta) for (k in meta) e[k] = meta[k];\n    if (S.ctx)", "    if (S.day >= 5) e.end = 1;\n    if (meta) for (k in meta) e[k] = meta[k];\n    if (S.ctx)", tag='log end flag')

# ---------------- ui-core.js ----------------
rep('ui-core.js', "KEY = 'people-ops-v04'", "KEY = 'people-ops-v05'", tag='save key')
rep('ui-core.js', "if (o && o.v === 4 && o.people", "if (o && o.v === 5 && o.people", tag='load v')
rep('ui-core.js', "pick: null, place: null, navMin: false,", "pick: null, place: null, navMin: true, bell: false, run: null, logView: 'warning', orgView: 'chart', listTab: 'people', drawer: true, lv: 'activity',", tag='ui state')
rep('ui-core.js', """    { id: 'directory', label: 'Directory', icon: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17.5 14c2.2 0 3.600 1.300 4 3.500"/>' },\n""", "", count=0, tag='directory tab a')
rep('ui-core.js', "hideTip(); document.getElementById('root').innerHTML = shell(); decorate(document.getElementById('root'));",
    "hideTip(); document.getElementById('root').innerHTML = (U.shell || shell)(); decorate(document.getElementById('root'));", tag='render shell')
after('ui-core.js', "    if (UI.tab === 'org' && U.mountOrg) U.mountOrg();\n", "    if (U.afterRender) U.afterRender();\n", tag='after render')
# run loop: the week plays out on the Calendar, with a panel that fills day by day
rep('ui-core.js', """    if (S.over) { UI.running = false; save(); UI.dlg = { type: 'over' }; render(); return; }
    if (r.weekEnd) {
      save();
      if (UI.auto && !S.stops.length) { var rp = S.report; toast('Week ' + rp.week + ': ' + (rp.profit >= 0 ? 'profit ' : 'loss ') + baht(Math.abs(rp.profit)) + ', ' + rp.ok + ' of ' + (rp.ok + rp.fail) + ' tasks landed'); render(); UI.timer = setTimeout(tick, delay() * 1.5); return; }
      UI.running = false; UI.dlg = { type: 'week' }; render(); return;
    }""", """    if (S.over) { UI.running = false; save(); UI.run = null; UI.dlg = { type: 'over' }; render(); return; }
    if (r.weekEnd) {
      save();
      if (UI.auto && !S.stops.length) { var rp = S.report; toast('Week ' + rp.week + ': ' + (rp.profit >= 0 ? 'profit ' : 'loss ') + baht(Math.abs(rp.profit)) + ', ' + rp.ok + ' of ' + (rp.ok + rp.fail) + ' tasks landed'); UI.run = { week: S.week }; render(); UI.timer = setTimeout(tick, delay() * 1.5); return; }
      UI.running = false; UI.run = { week: S.report.week, done: true }; render(); return;
    }""", tag='tick')
rep('ui-core.js', "UI.place = null; UI.running = true; UI.dlg = null; tick(); };",
    "UI.place = null; UI.pick = null; UI.running = true; UI.dlg = null; UI.bell = false; go('calendar'); if (!UI.run || UI.run.done || UI.run.week !== S.week) UI.run = { week: S.week }; render(); clearTimeout(UI.timer); UI.timer = setTimeout(tick, Math.min(350, delay())); };", tag='run')
rep('ui-core.js', "U.ACT.tab = function (d) { go(d.tab); UI.dlg = null; UI.tsel = [];", "U.ACT.tab = function (d) { go(d.tab); UI.dlg = null; UI.tsel = []; UI.bell = false; if (d.sel) { UI.sel = d.sel; UI.orgView = 'chart'; UI.drawer = true; }", tag='tab')
rep('ui-core.js', "U.ACT.seePerson = function (d) { go('directory'); UI.dirTab = 'people'; UI.dirSel = d.id; UI.dlg = null; render(); };",
    "U.ACT.seePerson = function (d) { var sp = U.state.people[d.id]; go('org'); UI.orgView = 'chart'; UI.sel = sp ? sp.pos : null; UI.drawer = true; UI.fitted = false; UI.dlg = null; UI.bell = false; render(); };", tag='seePerson')
rep('ui-core.js', "  function infoBtn(k, label) { return '<button class=\"info-btn\" data-act=\"info\" data-k=\"' + k + '\" aria-label=\"' + esc(label || 'What is this?') + '\" title=\"' + esc(label || 'What is this?') + '\">' + ico(IC.info, 14) + '</button>'; }",
    """  /* v0.5: no info windows. The explanation is a tip: hover on a desktop, tap on a phone. */
  var INFO_TIP = {
    cohesion: 'Cohesion: how well the people in a team get on, 0 to 100. Alignment: whether the team pulls your way, 0 to 100. Together they multiply the value of work that depends on other people. A close team pulling against you does the most damage.',
    window: 'Reviews and promotions belong in the review period: weeks 24 to 26 and 50 to 52, or quarterly with the Performance check-ins policy. Outside it, a review reads as a warning and a promotion review starts talk.'
  };
  function infoBtn(k, label) { return '<span class="info-btn tap-tip" tabindex="0" role="note" aria-label="' + esc(INFO_TIP[k] || label || '') + '" data-tip="' + esc(INFO_TIP[k] || label || '') + '">' + ico(IC.info, 14) + '</span>'; }""", tag='infoBtn')
# manager requests: verify first, and less text
rep('ui-core.js', """      return '<div class="bl-card dec' + (due ? ' due' : '') + '"><h4>' + esc(E.backlogTitle(S, x)) + '</h4><p>Cost: ' + cost + '. ' + esc(n.name) + (n.lastRate == null ? ' has no task record yet' : ' landed ' + pc(n.lastRate) + ' of tasks last week') + '. Managers do not always put forward their best performer: some back whoever they are closest to.</p>' +
        '<div class="bl-act"><span class="pill ' + (due ? 'bad' : 'mixed') + '">' + (due ? 'Answer this week' : 'Answer by week ' + x.due) + '</span><button class="btn small" data-act="seePerson" data-id="' + n.id + '">See ' + esc(n.name.split(' ')[0]) + '</button><button class="btn small" data-act="decide" data-id="' + x.id + '" data-v="0">Decline</button><button class="btn small primary" data-act="decide" data-id="' + x.id + '" data-v="1">Approve</button></div></div>';""",
    """      var rec = x.verified ? '<span class="pill good" data-ic="thumb">Record: ' + pc(x.rate == null ? 1 : x.rate) + ' landed</span>' : x.verify ? '<span class="pill mixed" data-ic="clock">Record due week ' + (x.verify + 1) + '</span>' : '';
      return '<div class="bl-card dec' + (due ? ' due' : '') + '" data-tip="Managers do not always put forward their best performer: some back whoever they are closest to."><h4>' + ico(IC.thumb, 15) + ' ' + esc(E.backlogTitle(S, x)) + '</h4><p>' + cost + (x.verified || x.verify ? '' : ' · ' + (n.lastRate == null ? 'no task record yet' : pc(n.lastRate) + ' of tasks landed last week')) + '</p>' +
        '<div class="bl-act"><span class="pill ' + (due ? 'bad' : 'mixed') + '">' + (due ? 'Answer this week' : 'Answer by week ' + x.due) + '</span>' + rec + '<button class="btn small" data-act="seePerson" data-id="' + n.id + '">See ' + esc(n.name.split(' ')[0]) + '</button>' + (x.verify || x.verified ? '' : '<button class="btn small" data-act="decide" data-id="' + x.id + '" data-v="2" data-ic="search" data-tip="The manager comes back in two weeks with the record. No trust lost.">Verify first</button>') +
        '<button class="btn small" data-act="decide" data-id="' + x.id + '" data-v="0">Decline</button><button class="btn small primary" data-act="decide" data-id="' + x.id + '" data-v="1">Approve</button></div></div>';""", tag='decisions')
rep('ui-core.js', "U.ACT.decide = function (d) { var r = E.decide(U.state, d.id, d.v === '1'); if (r.err) toast(r.err); else toast(d.v === '1' ? (r.earned === false ? 'Approved. The team has its doubts.' : 'Approved.') : 'Declined.'); save(); render(); };",
    "U.ACT.decide = function (d) { var r = E.decide(U.state, d.id, d.v === '2' ? 2 : d.v === '1'); if (r.err) toast(r.err); else toast(d.v === '2' ? 'Asked for the record. Back in two weeks.' : d.v === '1' ? (r.earned === false ? 'Approved. The team has its doubts.' : 'Approved.') : 'Declined.'); save(); render(); };", tag='decide act')
rep('ui-core.js', "[/standing week/, 'save'], [/interview/, 'userplus'],", "[/standing week/, 'save'], [/interview/, 'mic'],", tag='word interview')
rep('ui-core.js', "[/polic/, 'shield'],", "[/polic/, 'doc'],", tag='word policy')
rep('ui-core.js', "    UI.navMin = !!prefs.navMin;\n", "    UI.navMin = true;\n", tag='nav always min')
# tap shows a tip where there is no hover
rep('ui-core.js', """  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null; if (!el || el.disabled) return;""",
    """  document.addEventListener('click', function (e) {
    var tt = e.target.closest ? e.target.closest('.tap-tip') : null; if (tt) { showTip(tt); e.stopPropagation(); return; } if (!canHover) hideTip();
    var el = e.target.closest ? e.target.closest('[data-act]') : null; if (!el || el.disabled) return;""", tag='tap tip')
after('ui-core.js', "  U.feedLi = feedLi;\n", "  U.toastsHtml = toastsHtml; U.tick = tick; U.resultHtml = resultHtml; U.STOP_WHY = STOP_WHY; U.showTip = showTip; U.hideTip = hideTip; U.savePrefs = savePrefs;\n", tag='exports core')

# ---------------- ui-cal.js / ui-views.js: export the pieces the new screens reuse ----------------
before('ui-cal.js', "  /* ---------- Calendar ---------- */\n  U.views.calendar = function (S) {", "  U.cal = { gridHtml: gridHtml, placeHint: placeHint, seriesHtml: function (S) { return seriesHtml(S); }, backlogWhy: function (S, x) { return backlogWhy(S, x); } };\n", tag='export cal')
after('ui-views.js', "    return out + '<div class=\"legend\">' + series.map(function (s) { return '<span><i style=\"background:' + s.c + '\"></i>' + s.n + '</span>'; }).join('') + '</div>';\n  }\n", "  U.chart = chart;\n", tag='export chart')
done()
