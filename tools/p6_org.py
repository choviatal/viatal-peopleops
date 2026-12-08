# v0.5 stage 4: Org Explorer. Chart | List, the profile as a one-scroll drawer, mood inside the heat map, readable team frames.
from patchlib import rep, after, before, region, done

region('ui-views.js', "  function profile(S, p) {", "  function overviewPane(S) {", """  function relWord(v) { return v >= 60 ? 'Very close' : v >= 35 ? 'Close' : v >= 12 ? 'Friendly' : v <= -60 ? 'Hostile' : v <= -35 ? 'Strained' : v <= -12 ? 'Cool' : 'Neutral'; }
  /* v0.5: one scroll, the facts you decide on first */
  function profile(S, p) {
    var q = E.posOf(S, p), m = E.mgrOf(S, p), known = E.knows(S, p), u = unit(p.dept), note = E.blurb(S, p), sr = E.seriesFor(S, p.id);
    var flags = (p.status === 'notice' ? '<span class="pill bad">Resigned, working notice</span>' : '') + (p.sick > 0 ? '<span class="pill bad">Off sick</span>' : '') + (p.ramp > 0 ? '<span class="pill info">New in the seat (' + p.ramp + ' wk)</span>' : '') + h.loadTagP(S, p);
    var head = '<div class="eyebrow">' + esc(u.en) + ' · level ' + p.lvl + '</div><h2>' + esc(p.name) + '</h2><div class="sub-h">' + esc(q ? q.title : '') + (q && q.th ? ' <span class="th">' + esc(q.th) + '</span>' : '') + '</div><div class="chips">' + flags + '</div>' +
      (note.tone && note.tone !== 'ok' ? '<div class="blurb ' + note.tone + '">' + ico(IC.bulb, 14) + '<span>' + esc(note.text) + '</span></div>' : '');
    var st = known ? '<div class="stats"><div class="' + (p.morale < 45 ? 'bad' : '') + '"><b>' + Math.round(p.morale) + '</b><span>Morale</span></div><div class="' + (E.shownStress(S, p) > 75 ? 'bad' : '') + '"><b>' + E.shownStress(S, p) + '</b><span>Stress</span></div><div><b>' + Math.round(p.trustCeo) + '</b><span>Trust in you</span></div><div><b>' + Math.round(p.trustMgr) + '</b><span>Trust in manager</span></div></div>'
      : '<div class="note">Not known yet. A 1:1 or a review shows you.</div>';
    var hidden = p.traits.length - p.seen.length;
    var traits = p.seen.map(function (t) { return traitPill(t); }).join('') + (p.misread || []).map(function (t) { return traitPill(t, 'guess'); }).join('') + (hidden > 0 ? '<span class="pill unk" data-tip="Spend time with them to find out">' + hidden + ' unknown</span>' : '');
    var gap = E.payGap(S, p), market = p.base * S.idx.pay * (E.locPay ? E.locPay(S, p) : 1), rw = E.rewards(S, p);
    var pay = '<div class="pay-top"><div class="' + (gap < -.06 ? 'bad' : gap < 0 ? 'warn' : 'good') + '" data-tip="Their whole package against the market package for the seat"><b>' + sgn(gap) + '</b><span>vs market</span></div><div data-tip="What it costs to release them. A game rule, not legal guidance."><b>' + baht(E.exitCost(S, p)) + '</b><span>Exit cost</span></div><div><b>' + baht(p.salary) + '</b><span>Salary a month</span></div></div>' +
      '<dl class="kv"><dt>With benefits</dt><dd class="mono">' + full(rw) + '</dd><dt>Market package</dt><dd class="mono">' + full(market * (1 + D.MARKET_BENEFITS)) + '</dd><dt>Last raise</dt><dd>' + (p.lastRaise ? 'week ' + p.lastRaise : 'none on record') + '</dd></dl>' +
      '<div class="acts"><button class="btn small" data-act="raise" data-pid="' + p.id + '" data-v="0.05">Raise 5%</button><button class="btn small" data-act="raise" data-pid="' + p.id + '" data-v="0.1">Raise 10%</button><button class="btn small" data-act="tab" data-tab="company-hub" data-sub="benefits">Benefits…</button><button class="btn small danger" data-act="fireAsk" data-pid="' + p.id + '">Release</button></div>';
    var facts = '<dl class="kv"><dt>Reports to</dt><dd>' + esc(m.name) + '</dd><dt>With the company</dt><dd>' + weeks(p.tenure) + (p.since > 1 ? ' · hired week ' + p.since : '') + '</dd><dt>Last week</dt><dd>' + (p.lastRate == null ? 'no record yet' : pc(p.lastRate) + ' of tasks landed') + '</dd>' +
      '<dt>1:1 with you</dt><dd>' + (sr ? (sr.every === 2 ? 'every 2 weeks' : 'every week') + (sr.topic ? ' · ' + esc(sr.topic.label) : '') : (p.lastOne ? 'last in week ' + p.lastOne + ' · ' : '') + '<button class="link-btn" data-act="oneAsk" data-pid="' + p.id + '" data-opts="1">set a topic or repeat</button>') + '</dd></dl>';
    var ex = E.extras(S, p), tasks = q ? q.tasks.map(function (t) { return taskRow(S, q, t, p, true); }).join('') : '', car = carried(S, p);
    var ties = [];
    E.people(S).forEach(function (o) { if (o.id !== p.id) { var v = E.tie(S, p.id, o.id); if (Math.abs(v) >= 8) ties.push([o, v]); } });
    ties.sort(function (a, b) { return b[1] - a[1]; });
    var show = ties.slice(0, 4).concat(ties.length > 4 ? ties.slice(-Math.min(3, ties.length - 4)) : []);
    var rel = p.k >= .4 || S.upgrades.hris ? (show.map(function (x) { var v = x[1]; return '<div class="rel v5"><span>' + esc(x[0].name) + ' <span class="muted small">' + esc(unit(x[0].dept).en) + '</span></span><span class="rel-d ' + (v > 0 ? 'pos' : 'neg') + '"><em>' + relWord(v) + '</em><span class="rel-bar"><i style="width:' + Math.min(100, Math.abs(v)) + '%"></i></span><b>' + (v > 0 ? '+' : '') + Math.round(v) + '</b></span></div>'; }).join('') || '<div class="empty">No strong ties either way.</div>') : '<div class="empty">Not known yet.</div>';
    var skills = Object.keys(p.skills).sort(function (a, b) { return p.skills[b].l - p.skills[a].l; }).map(function (id) { return '<div class="sk-row"><span>' + skillName(id) + '</span>' + dots(p.skills[id].l) + '</div>'; }).join('');
    var body = '<h3>How they are doing <span data-tip="How well you know them">' + meter(p.k * 100, p.k >= .5 ? 'good' : 'warn') + '</span></h3>' + st +
      '<div class="chips traits">' + (traits || '<span class="pill unk">No trait discovered yet</span>') + '</div>' +
      (p.promoHope ? '<div class="note">Reviewed for promotion in week ' + p.promoHope + '. They expect an answer by week ' + (p.promoHope + 8) + '.</div>' : '') +
      (p.mgrSeen ? '<div class="note">Promotion review, week ' + p.promoReview + ': manager potential looks <b>' + (E.mgrEff(S, p) >= .55 ? 'strong' : E.mgrEff(S, p) >= .4 ? 'solid' : 'weak') + '</b>.' + (S.week - p.promoReview > 8 ? ' Older than 8 weeks: redo it before a promotion.' : '') + '</div>' : '') +
      '<h3>Pay</h3>' + pay + '<h3>Facts</h3>' + facts +
      (ex.length ? '<h3>Extra work this week</h3>' + ex.map(function (x) { return '<div class="sk-row"><span data-tip="' + esc(x.src || '') + '">' + esc(x.name) + '</span><span class="mono small">+' + x.hrs + 'h</span></div>'; }).join('') : '') +
      '<h3>Tasks <span>skill has / needs</span></h3>' + tselBar() + tasks +
      (car.length ? '<h3>Carries for other seats <span>' + car.length + '</span></h3>' + car.map(function (x) { return taskRow(S, x.q, x.t, null, true).replace('<span>' + esc(x.t.name), '<span>' + esc(x.t.name) + ' <span class="th">' + esc(x.q.title) + '</span>'); }).join('') : '') +
      '<h3>Relationships <span>how deep</span></h3>' + rel +
      '<h3><button class="fold" data-act="tog" data-k="skOpen" aria-expanded="' + !!UI.skOpen + '">' + ico(UI.skOpen ? IC.down : IC.next, 14) + ' Skills</button> <span>' + Object.keys(p.skills).length + ' of ' + D.SKILLS.length + '</span></h3>' + (UI.skOpen ? skills : '');
    return '<div class="pane">' + head + quickBar(S, p) + body + '<div class="acts" style="margin-top:14px"><button class="btn small" data-act="moveAsk" data-pos="' + p.pos + '">Change manager…</button></div></div>';
  }
  /* an empty seat: its staffing lives in Recruitment */
  function vacantPane(S, q) {
    var key = E.openKey(S, q), og = E.openings(S).filter(function (g) { return g.key === key; })[0], nc = og ? og.cands.length : 0, bz = q.isMgr ? E.buzz(S, q.id) : null, m = q.mgr ? S.pos[q.mgr] : null;
    var tasks = q.tasks.map(function (t) { return taskRow(S, q, t, null, true); }).join('');
    return '<div class="pane"><div class="eyebrow">' + esc(unit(q.dept).en) + ' · level ' + q.lvl + '</div><h2>' + esc(q.title) + '</h2><div class="sub-h"><span class="vacant-tag">Vacant</span> since week ' + q.openSince + (m ? ' · reports to ' + esc(m.title) : '') + '</div>' +
      (bz ? '<div class="note">Most talked-about for this seat: <b>' + esc(bz.name) + '</b>. That is visibility, not ability.</div>' : '') +
      '<div class="acts"><button class="btn small primary" data-ic="userplus" data-act="tab" data-tab="recruit" data-rec="' + key + '">Recruitment: ' + nc + ' candidate' + (nc === 1 ? '' : 's') + '</button></div>' +
      '<h3>Tasks <span>skill has / needs</span></h3>' + tselBar() + tasks + '</div>';
  }
""", tag='profile')
rep('ui-views.js', "  U.views.org = function (S) {\n    var L = layout(S), sel = UI.sel && S.pos[UI.sel] ? UI.sel : null, selP = sel ? E.holder(S, sel) : null, mode = UI.orgMode;",
    "  U.views.org = function (S) {\n    if (UI.orgView === 'list') return listView(S);\n    var L = layout(S), sel = UI.sel && S.pos[UI.sel] ? UI.sel : null, selP = sel ? E.holder(S, sel) : null, mode = UI.orgMode === 'mood' ? 'load' : UI.orgMode;", tag='org head')
rep('ui-views.js', "        if (mode === 'mood' && E.knows(S, p)) flags += '<span class=\"flag\">M ' + Math.round(p.morale) + ' · S ' + E.shownStress(S, p) + '</span>';",
    "        if (mode === 'load' && E.knows(S, p)) flags += '<span class=\"flag mood\" data-tip=\"Morale ' + Math.round(p.morale) + ', stress ' + E.shownStress(S, p) + '\">' + ico(p.morale < 45 ? IC.frown : IC.smile, 10) + Math.round(p.morale) + ' · ' + E.shownStress(S, p) + '</span>';", tag='mood into heat')
rep('ui-views.js', "' data-tip=\"' + esc(E.blurb(S, p).text) + '\"' : '') + '><span class=\"t\">'", "(E.blurb(S, p).tone !== 'ok' ? ' data-tip=\"' + esc(E.blurb(S, p).text) + '\"' : '') : '') + '><span class=\"t\">'", tag='box tip')
rep('ui-views.js', """title="Cohesion × alignment"><b>' + esc(dp.en) + '</b>' + coh + ' × ' + al + '</span></div>';""", """title="Teamwork: work that depends on other people is worth this much more or less. Cohesion ' + coh + ', alignment ' + al + '."><b>' + esc(dp.en) + '</b>×' + E.teamMult(S, q.dept, 'reciprocal').toFixed(2) + '</span></div>';""", tag='frame label')
region('ui-views.js', "    var pane = sel ? (selP && sel !== 'ceo' ? profile(S, selP)", "  function ceoPane(S) {", """    var hint = mode === 'load' ? '<span><i class="hb h0"></i>room</span><span><i class="hb h1"></i>heavy</span><span><i class="hb h2"></i>overloaded</span><span><i class="hb hu"></i>not seen</span><span>faded = seen over 4 wk ago</span>' : mode === 'rel' ? '<span><i></i>likes</span><span><i class="neg"></i>dislikes</span><span>arrow = from who feels it</span>' : cov.n ? '<span><i class="cov"></i>carries tasks for that seat</span>' : '';
    return '<div class="ox">' + orgBar(S, '<div class="seg io" role="group">' + [['report', 'Reporting lines', 'lines'], ['rel', 'Relationships', 'link'], ['load', 'Workload and mood', 'gauge']].map(function (x) { return '<button data-act="orgMode" data-v="' + x[0] + '" data-ic="' + x[2] + '" aria-pressed="' + (mode === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      (mode === 'rel' ? '<div class="seg small"><button data-act="relAll" data-v="1" aria-pressed="' + (!!UI.relAll && !selP) + '">Show all</button><button data-act="relAll" data-v="0" aria-pressed="' + (!UI.relAll && !selP) + '">Hide all</button></div>' : '') +
      '<span class="small muted">' + (mode === 'rel' ? (selP ? esc(selP.name) + ' only. ' + nRel + ' shown.' : UI.relAll ? nRel + ' shown, for people you know.' : 'Click a person to see theirs.') : mode === 'load' ? 'As you last saw it.' : (sel && sel !== 'ceo' ? (h.small() ? '' : 'Drag the box onto a manager or a vacant seat.') : '')) + '</span>') +
      '<div class="ox-main' + drawerCls(sel) + '"><div class="canvas" id="canvas"><div class="stage" id="stage" style="width:' + L.w + 'px;height:' + L.h + 'px;transform:translate(' + UI.panX + 'px,' + UI.panY + 'px) scale(' + UI.zoom + ')" data-w="' + L.w + '" data-h="' + L.h + '">' + divs +
      '<svg class="wires" width="' + L.w + '" height="' + L.h + '">' + wires + '</svg>' + boxes +
      '<svg class="links" width="' + L.w + '" height="' + L.h + '" style="z-index:6"><defs><marker id="cov-arrow" viewBox="0 0 10 10" refX="8.500" refY="5" markerWidth="6.500" markerHeight="6.500" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#B4953F"/></marker><marker id="rel-pos" viewBox="0 0 10 10" refX="8.500" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#4F7942"/></marker><marker id="rel-neg" viewBox="0 0 10 10" refX="8.500" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#B2432E"/></marker></defs>' + links + cov.svg + '</svg></div>' +
      '<div class="zoom"><button data-act="zoom" data-v="1.15" aria-label="Zoom in" data-tip="Zoom in">+</button><button data-act="zoom" data-v="0.87" aria-label="Zoom out" data-tip="Zoom out">−</button><button data-act="zoomFit" aria-pressed="' + !!UI.fitAll + '" aria-label="' + (UI.fitAll ? 'Back to reading size' : 'See the whole chart') + '" data-tip="' + (UI.fitAll ? 'Back to reading size' : 'See the whole chart') + '">⤢</button></div>' +
      (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>' + drawerHtml(S, sel) + '</div></div>';
  };
  /* ---------- v0.5: the bar, the drawer and the List view are shared by Chart and List ---------- */
  function orgBar(S, inner) {
    return '<div class="ox-bar"><div class="seg io view-sw" role="group" aria-label="View">' + [['chart', 'Chart', 'org'], ['list', 'List', 'list']].map(function (x) { return '<button data-act="orgView" data-v="' + x[0] + '" data-ic="' + x[2] + '" aria-pressed="' + ((UI.orgView || 'chart') === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' + inner + '</div>';
  }
  function drawerCls(sel) { return !sel ? ' dr-none' : UI.drawer === false ? ' dr-closed' : ' dr-open'; }
  function drawerHtml(S, sel) {
    if (!sel) return '';
    var selP = E.holder(S, sel), pane = selP && sel !== 'ceo' ? profile(S, selP) : sel === 'ceo' ? ceoPane(S) : vacantPane(S, S.pos[sel]), open = UI.drawer !== false;
    return '<aside class="drawer' + (open ? ' open' : '') + '"><button class="drawer-tab" id="drawer-tab" aria-label="' + (open ? 'Close the profile' : 'Open the profile') + '" data-tip="' + (open ? 'Click or drag to close' : 'Click or drag to open') + '" aria-expanded="' + open + '">' + ico(IC.next, 14) + '</button>' +
      (open ? '<div class="drawer-b" data-scroll="orgpane"><button class="icon-btn pane-x" data-act="orgSel" data-id="" aria-label="Close">' + h.X + '</button>' + pane + '</div>' : '') + '</aside>';
  }
  function listView(S) {
    var ppl = E.people(S), us = h.units(), sel = UI.sel && S.pos[UI.sel] ? UI.sel : null, tab = UI.listTab === 'positions' ? 'positions' : 'people';
    if (UI.dept !== 'all' && us.indexOf(UI.dept) < 0) UI.dept = 'all';
    var tabs = '<div class="seg io" role="group">' + [['people', 'People', ppl.length, 'people'], ['positions', 'Positions', S.order.length - 1, 'seat']].map(function (x) { return '<button data-act="listTab" data-v="' + x[0] + '" data-ic="' + x[3] + '" aria-pressed="' + (tab === x[0]) + '">' + x[1] + ' <span class="count">' + x[2] + '</span></button>'; }).join('') + '</div>';
    var filters = '<select data-chg="dept" aria-label="Team"><option value="all">All teams</option>' + us.map(function (d) { return '<option value="' + d + '"' + (UI.dept === d ? ' selected' : '') + '>' + esc(unit(d).en) + '</option>'; }).join('') + '</select>' +
      (tab === 'people' ? '<input type="search" placeholder="Search name or position" value="' + esc(UI.q) + '" data-chg="q" aria-label="Search">' : '');
    var main = '';
    if (tab === 'people') {
      var ql = UI.q.toLowerCase();
      var list = ppl.filter(function (p) { return (UI.dept === 'all' || p.dept === UI.dept) && (!ql || (p.name + ' ' + E.posOf(S, p).title).toLowerCase().indexOf(ql) >= 0); }).sort(function (a, b) { return us.indexOf(a.dept) - us.indexOf(b.dept) || b.lvl - a.lvl; });
      main = '<div class="people">' + (list.map(function (p) {
        var known = E.knows(S, p), gap = E.payGap(S, p), nt = E.blurb(S, p);
        return '<button class="person-card' + (sel === p.pos ? ' on' : '') + '" data-act="orgSel" data-id="' + p.pos + '">' + h.avatar(p) + '<span class="pc-main"><b>' + esc(p.name) + (p.status === 'notice' ? ' <span class="pill bad">Resigned</span>' : '') + (p.sick > 0 ? ' <span class="pill bad">Sick</span>' : '') + '</b><span class="pc-pos">' + esc(E.posOf(S, p).title) + ' · ' + esc(unit(p.dept).en) + '</span>' + (nt.tone && nt.tone !== 'ok' ? '<span class="pc-note ' + nt.tone + '">' + esc(nt.text) + '</span>' : '') + '</span>' +
          '<span class="pc-tags">' + traitPills(p, 3) + '</span><span class="pc-mood">' + (known ? '<span>Morale ' + meter(p.morale, h.moodCls(p.morale)) + '</span><span>Stress ' + meter(E.shownStress(S, p), h.stressCls(E.shownStress(S, p))) + '</span>' : '<span>Not known yet</span>') + '</span>' +
          '<span class="pc-pay">' + h.loadTagP(S, p) + '<span class="pill ' + (gap < -.06 ? 'bad' : gap < 0 ? 'mixed' : 'good') + '">' + sgn(gap) + ' pay</span></span></button>';
      }).join('') || '<div class="empty" style="padding:14px">Nobody matches.</div>') + '</div>';
    } else {
      main = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Position</th><th>Team</th><th>Level</th><th>Holder</th><th>Reports to</th><th>Tasks, last result</th><th>Load</th></tr></thead><tbody>' +
        S.order.filter(function (id) { return id !== 'ceo' && (UI.dept === 'all' || S.pos[id].dept === UI.dept); }).map(function (id) {
          var q = S.pos[id], p = E.holder(S, id);
          return '<tr class="click' + (sel === id ? ' on' : '') + '" data-act="orgSel" data-id="' + id + '"><td><b>' + esc(q.title) + '</b><br><span class="th">' + esc(q.th || '') + '</span></td><td>' + esc(unit(q.dept).en) + '</td><td><span class="lv-chip">' + q.lvl + '</span></td><td>' + (p ? esc(p.name) : '<span class="vacant-tag">Vacant</span>') + '</td><td>' + esc(S.pos[q.mgr] ? S.pos[q.mgr].title : '') + '</td>' +
            '<td><span class="tiles">' + q.tasks.map(function (t) { var l = t.hist.length ? t.hist[t.hist.length - 1] : null; return '<i class="tile ' + (l == null ? '' : l === 0 ? 'fail' : l === 2 ? 'res' : 'ok') + '" title="' + esc(t.name) + '"></i>'; }).join('') + '</span></td><td>' + (p ? h.loadTagP(S, p) : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    return '<div class="ox">' + orgBar(S, tabs + filters) + '<div class="ox-main list' + drawerCls(sel) + '"><div class="list-main" data-scroll="orglist">' + main + '</div>' + drawerHtml(S, sel) + '</div></div>';
  }
  U.ACT.orgView = function (d) { UI.orgView = d.v; UI.fitted = false; UI.tsel = []; render(); };
  U.ACT.listTab = function (d) { UI.listTab = d.v; render(); };
  U.ACT.tog = function (d) { UI[d.k] = !UI[d.k]; render(); };
  /* the slide tab: a click toggles the drawer, a drag opens (to the left or up) or closes it */
  var tabDown = null;
  document.addEventListener('pointerdown', function (e) { var t = e.target.closest ? e.target.closest('#drawer-tab') : null; tabDown = t ? { x: e.clientX, y: e.clientY } : null; });
  document.addEventListener('pointerup', function (e) {
    if (!tabDown) return; var dx = e.clientX - tabDown.x, dy = e.clientY - tabDown.y, phone = h.small(), d = phone ? dy : dx; tabDown = null;
    UI.drawer = Math.abs(d) > 20 ? d < 0 : UI.drawer === false; render();
  });
""", tag='org tail')
rep('ui-views.js', "U.ACT.orgSel = function (d) { if (UI.suppress) return; UI.tsel = []; UI.sel = d.id || null; UI.profTab = UI.profTab || 'public'; render(); };",
    "U.ACT.orgSel = function (d) { if (UI.suppress) return; UI.tsel = []; UI.sel = d.id || null; UI.drawer = true; render(); };", tag='orgSel')
rep('ui-views.js', "    if (!UI.fitted) { UI.fitted = true; fit(); }\n", """    if (!UI.fitted) { UI.fitted = true; fit(); }
    /* v0.5: "See on the chart" brings the seat to the middle */
    if (UI.centerOn) {
      var bx = document.querySelector('.box[data-id="' + UI.centerOn + '"]'), stg = document.getElementById('stage'); UI.centerOn = null;
      if (bx && stg) { UI.panX = cv.clientWidth / 2 - (parseFloat(bx.style.left) + BW / 2) * UI.zoom; UI.panY = cv.clientHeight / 2 - (parseFloat(bx.style.top) + BH / 2) * UI.zoom; stg.style.transform = 'translate(' + UI.panX + 'px,' + UI.panY + 'px) scale(' + UI.zoom + ')'; bx.classList.add('ping'); }
    }
""", tag='center on')
rep('ui-views.js', "U.ACT.goOrg = function (d) { U.go('org'); UI.sel = d.id; render(); };", "U.ACT.goOrg = function (d) { U.go('org'); UI.orgView = 'chart'; UI.orgMode = 'report'; UI.sel = d.id; UI.drawer = true; UI.fitted = false; UI.centerOn = d.id; UI.dlg = null; render(); };", tag='goOrg')
done()
