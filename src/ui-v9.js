/* People Ops v0.9 - screens, part 10. Loaded last. */
(function () {
  'use strict';
  var D = window.PO_DATA, E = window.PO, U = window.PO_UI, UI = U.UI, IC = U.IC, h = U.h;
  var esc = h.esc, baht = h.baht, full = h.full, pc = h.pc, ico = h.ico, meter = h.meter, dlg = h.dlg, toast = h.toast, save = h.save, rich = h.rich;
  function render() { U.render(); }
  function first(n) { return String(n).split(' ')[0]; }

  /* ---------- A1: the menu: Dashboard, Calendar, People, Company, Results; People and Company have sub-menus ---------- */
  var GROUPS = {
    people: { en: 'People', icon: (U.TABS.filter(function (t) { return t.id === 'org'; })[0] || {}).icon, kids: [['org', 'Org Explorer', 'org'], ['roster', 'Directory', 'list'], ['recruit', 'Recruitment', 'userplus']] },
    company: { en: 'Company Hub', short: 'Company', icon: (U.TABS.filter(function (t) { return t.id === 'company-hub'; })[0] || {}).icon, kids: [['clients', 'Clients', 'clients'], ['policies', 'Policies', 'shield'], ['office', 'Office', 'office']] }
  };
  GROUPS.people.icon = IC.people;
  U.GROUPS9 = GROUPS;
  var POLICY_TABS = ['policies', 'benefits', 'practices'], OFFICE_TABS = ['office', 'branches'];
  function groupOf(tab) { for (var g in GROUPS) if (GROUPS[g].kids.some(function (k) { return k[0] === tab; })) return g; return null; }
  U.groupOf9 = groupOf;
  var NAV = [['dashboard'], ['calendar'], ['people', 'group'], ['company', 'group'], ['results']];
  function navItem(id) { if (GROUPS[id]) return { id: id, label: GROUPS[id].en, short: GROUPS[id].short, icon: GROUPS[id].icon }; var t = U.TABS.filter(function (x) { return x.id === id; })[0]; return t ? { id: id, label: t.label, icon: t.icon } : null; }
  U.ACT.navGroup = function (d) { var g = GROUPS[d.g]; UI.dlg = null; UI.bell = false; U.ACT.tab({ tab: UI['last_' + d.g] && groupOf(UI['last_' + d.g]) === d.g ? UI['last_' + d.g] : g.kids[0][0] }); };
  var shell9 = U.shell;
  U.shell = function () {
    var S = U.state;
    if (UI.tab === 'company-hub') UI.tab = OFFICE_TABS.indexOf(UI.hubTab) >= 0 ? 'office' : 'policies';
    if (UI.tab === 'directory') UI.tab = 'roster';
    if (UI.tab === 'org') UI.orgView = 'chart';
    var g = groupOf(UI.tab); if (g) UI['last_' + g] = UI.tab;
    var out = shell9.apply(this, arguments);
    var nOpen = S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder; }).length;
    function badge(id) { var n = id === 'people' ? nOpen : 0; var m = /<button class="side-item[^"]*" data-act="tab" data-tab="calendar"[^>]*>[\s\S]*?(<span class="dotn">\d+<\/span>)?<\/button>/.exec(out); if (id === 'calendar' && m && m[1]) return m[1]; return n ? '<span class="dotn">' + n + '</span>' : ''; }
    function on(id) { return UI.tab === id || groupOf(UI.tab) === id; }
    var side = NAV.map(function (x) { var t = navItem(x[0]); if (!t) return ''; return '<button class="side-item' + (on(t.id) ? ' on' : '') + '" ' + (x[1] ? 'data-act="navGroup" data-g="' + t.id + '"' : 'data-act="tab" data-tab="' + t.id + '"') + ' data-tip="' + t.label + '" aria-label="' + t.label + '">' + ico(t.icon, 20) + badge(t.id) + '</button>'; }).join('');
    out = out.replace(/<div class="side-list">[\s\S]*?<\/div><div class="side-foot">/, '<div class="side-list">' + side + '</div><div class="side-foot">');
    var bottom = NAV.slice(0, 4).map(function (x) { var t = navItem(x[0]); return '<button class="bt-item' + (on(t.id) ? ' on' : '') + '" ' + (x[1] ? 'data-act="navGroup" data-g="' + t.id + '"' : 'data-act="tab" data-tab="' + t.id + '"') + '>' + ico(t.icon, 20) + '<span>' + (t.id === 'dashboard' ? 'Home' : t.short || t.label) + '</span>' + badge(t.id) + '</button>'; }).join('') +
      '<button class="bt-item' + (UI.tab === 'results' ? ' on' : '') + '" data-act="more">' + ico(IC.more, 20) + '<span>More</span></button>';
    out = out.replace(/<nav class="bottom">[\s\S]*?<\/nav>/, '<nav class="bottom">' + bottom + '</nav>');
    if (g) out = out.replace('<div class="content">', '<nav class="subnav" aria-label="' + GROUPS[g].en + '">' + GROUPS[g].kids.map(function (k) { return '<button class="sn-item' + (UI.tab === k[0] ? ' on' : '') + '" data-act="tab" data-tab="' + k[0] + '" aria-current="' + (UI.tab === k[0]) + '">' + ico(IC[k[2]] || IC.list, 15) + '<span>' + k[1] + '</span></button>'; }).join('') + '</nav><div class="content">');
    return out.replace('data-tip="People Ops v0.8 prototype"', 'data-tip="People Ops v0.9 prototype"');
  };
  U.dialogs.more = function (S) {
    var rows = [['tab', 'results', 'Results', (U.TABS.filter(function (t) { return t.id === 'results'; })[0] || {}).icon], ['saveMenu', '', 'Save point', IC.save], ['help', '', 'Tutorial', IC.help], ['newAsk', '', 'New game', IC.refresh]];
    return dlg('More', '', '<div class="more-list">' + rows.map(function (r) { return '<button class="side-item" style="color:var(--ink)" data-act="' + r[0] + '"' + (r[1] ? ' data-tab="' + r[1] + '"' : '') + '>' + ico(r[3]) + '<span>' + r[2] + '</span></button>'; }).join('') + '</div>', '');
  };
  /* Company: Policies (Policies, Benefits, Practices) and Office (Office and systems, Branches) are the old Company Hub, split */
  var hub9 = U.views['company-hub'];
  function hubPart(S, tabs, title) {
    if (tabs.indexOf(UI.hubTab) < 0) UI.hubTab = tabs[0];
    var out = hub9(S);
    out = out.replace(/<button data-act="hubTab" data-v="([a-z]+)"[\s\S]*?<\/button>/g, function (m, v) { return tabs.indexOf(v) >= 0 ? m : ''; });
    return out.replace('<h1>Company Hub</h1>', '<h1>' + title + '</h1>');
  }
  U.views.policies = function (S) { return hubPart(S, POLICY_TABS, 'Policies'); };
  U.views.office = function (S) { return hubPart(S, OFFICE_TABS, 'Office'); };
  U.views['company-hub'] = function (S) { return OFFICE_TABS.indexOf(UI.hubTab) >= 0 ? U.views.office(S) : U.views.policies(S); };
  var hubTab9 = U.ACT.hubTab; U.ACT.hubTab = function (d) { if (['policies', 'office', 'company-hub'].indexOf(UI.tab) >= 0) U.go(OFFICE_TABS.indexOf(d.v) >= 0 ? 'office' : 'policies'); hubTab9(d); };
  var hubGo9 = U.ACT.hubGo; U.ACT.hubGo = function (d) { U.go(OFFICE_TABS.indexOf(d.tab) >= 0 ? 'office' : 'policies'); hubGo9(d); };
  /* Org Explorer is the chart only */
  var org9 = U.views.org;
  U.views.org = function (S) { UI.orgView = 'chart'; return org9(S).replace(/<div class="seg io view-sw"[\s\S]*?<\/div>/, ''); };

  /* ---------- A2: the Roster: everyone as a list, with what you know about them; capacity on top ---------- */
  function skillsTop(p, n) { return Object.keys(p.skills || {}).map(function (k) { return { k: k, l: p.skills[k].l }; }).filter(function (x) { return D.SKILL[x.k] && x.l > 0; }).sort(function (a, b) { return b.l - a.l; }).slice(0, n); }
  U.views.roster = function (S) {
    var us = h.units(), ql = (UI.q || '').toLowerCase();
    if (UI.dept !== 'all' && us.indexOf(UI.dept) < 0) UI.dept = 'all';
    var ppl = E.people(S).filter(function (p) { return p.id !== 'ceo' && (UI.dept === 'all' || p.dept === UI.dept) && (!ql || (p.name + ' ' + E.posOf(S, p).title).toLowerCase().indexOf(ql) >= 0); })
      .sort(function (a, b) { return us.indexOf(a.dept) - us.indexOf(b.dept) || (E.posOf(S, b).isMgr ? 1 : 0) - (E.posOf(S, a).isMgr ? 1 : 0) || a.name.localeCompare(b.name); });
    var filters = '<div class="filters ro-f"><select data-chg="dept" aria-label="Team"><option value="all">All teams</option>' + us.map(function (d) { return '<option value="' + d + '"' + (UI.dept === d ? ' selected' : '') + '>' + esc(h.unit(d).en) + '</option>'; }).join('') + '</select><input type="search" placeholder="Search name or position" value="' + esc(UI.q || '') + '" data-chg="q" aria-label="Search"></div>';
    function cells(p) {
      var q = E.posOf(S, p), known = E.knows(S, p), gap = E.payGap(S, p), st = E.shownStress ? E.shownStress(S, p) : p.stress, lk = E.loadKnown ? E.loadKnown(S, p) : true, lv = lk && E.working(p) ? E.loadView(S, p) : null;
      var lw = lv ? U.v6.loadWord(lv.L) : null, c = p.contract;
      return {
        who: h.avatar(p) + '<span class="ro-n"><b>' + esc(p.name) + '</b>' + (p.status === 'notice' ? ' <span class="pill bad">' + (p.letgo13 ? 'Leaving' : 'Resigned') + '</span>' : '') + (p.sick > 0 && p.offWhy === 'start' ? ' <span class="pill info">' + (p.startW13 ? 'Starts week ' + p.startW13 : 'Starts next week') + '</span>' : '') + '<small>' + esc(q ? q.title : '') + '</small></span>',
        team: '<span class="grp-dot" style="display:inline-block;background:' + h.unit(p.dept).color + '"></span> ' + esc(h.unit(p.dept).en),
        time: esc(E.service8 ? E.service8(p.tenure || 0) : (p.tenure || 0) + ' wk'),
        contract: c ? '<span class="pill ' + (c.end - S.week <= 4 ? 'bad' : 'mixed') + '">' + c.term + '-month, ends week ' + c.end + '</span>' : '<span class="small muted">Permanent</span>',
        pay: '<span class="pill ' + (gap < -.06 ? 'bad' : gap < 0 ? 'mixed' : 'good') + '">' + h.sgn(gap) + '</span>',
        skills: skillsTop(p, 3).map(function (x) { return '<span class="ro-sk">' + esc(D.SKILL[x.k].en) + ' <b>' + x.l + '</b></span>'; }).join('') || '<span class="small muted">None yet</span>',
        traits: h.traitPills(p, 3) || '<span class="small muted">Not seen yet</span>',
        morale: known ? meter(p.morale, h.moodCls(p.morale)) : '<span class="unk" data-tip="Not known: spend time with them">?</span>',
        stress: known ? meter(st, h.stressCls(st)) : '<span class="unk" data-tip="Not known: spend time with them">?</span>',
        hours: lw ? '<span class="pill ' + lw[1] + '">' + lw[0] + '</span>' : '<span class="unk" data-tip="Not seen this week">?</span>'
      };
    }
    var COLS = [['who', 'Person'], ['team', 'Team'], ['time', 'Time here'], ['contract', 'Contract'], ['pay', 'Pay vs market'], ['skills', 'Top skills'], ['traits', 'Traits seen'], ['morale', 'Morale'], ['stress', 'Stress'], ['hours', 'This week']];
    var rows = ppl.map(function (p) { var c = cells(p); return '<tr class="click" data-act="seePerson" data-id="' + p.id + '">' + COLS.map(function (k) { return '<td class="ro-' + k[0] + '">' + (k[0] === 'who' ? '<div class="ro-wf">' + c.who + '</div>' : c[k[0]]) + '</td>'; }).join('') + '</tr>'; }).join('');
    var cards = ppl.map(function (p) { var c = cells(p); return '<button class="ro-card" data-act="seePerson" data-id="' + p.id + '"><div class="ro-ch">' + c.who + '</div><dl>' + COLS.slice(1).map(function (k) { return '<div><dt>' + k[1] + '</dt><dd>' + c[k[0]] + '</dd></div>'; }).join('') + '</dl></button>'; }).join('');
    return '<div class="page ro-page" data-scroll="roster"><h1>Directory</h1><p class="sub-h">Everyone, with what you know about them. Tap a person for their card.</p>' + filters +
      '<div class="card ro-card-wrap">' + (ppl.length ? '<table class="tbl ro-tbl"><thead><tr>' + COLS.map(function (k) { return '<th>' + k[1] + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table><div class="ro-cards">' + cards + '</div>' : '<div class="empty">Nobody matches.</div>') + '</div>' +
      U.v6.capCard(S) + '</div>';
  };
  U.TABS.push({ id: 'roster', label: 'Directory', icon: IC.list });

  IC.workload9 = '<path d="M3 20h18"/><rect x="4" y="12" width="4" height="8" rx="1"/><rect x="10" y="8" width="4" height="12" rx="1"/><rect x="16" y="4" width="4" height="16" rx="1"/><path d="M2.500 6.500h21" stroke-dasharray="2 2"/>';
  /* ---------- A3: Team directions on the Dashboard: one line per team, the head's call, their record, a Change button ---------- */
  U.dirCard9 = function (S) {
    var rows = (E.DIR_TEAMS || []).map(function (d) {
      var x = (S.dirs && S.dirs[d]) || {}, p = E.dirHead(S, d), u = E.unit(S, d), rec = E.dirRecord(S, d), v = x.v;
      var who = x.by === 'you' ? '<span class="dir-by you">Your call</span>' : p ? '<span class="dir-by">' + esc(first(p.name)) + '\'s call</span>' : '<span class="dir-by none">No head</span>';
      return '<div class="dir9-row"><span class="dir9-t"><span class="grp-dot" style="display:inline-block;background:' + u.color + '"></span> ' + esc(u.en) + '</span>' + who +
        '<b class="dir9-v">' + (v ? esc(E.dirName(d, v)) : '<span class="muted">None set</span>') + '</b>' +
        '<small class="dir9-rec">' + (rec && rec.n ? 'Matched the week ' + rec.hit + ' of ' + rec.n : p ? 'No record yet' : '') + '</small>' +
        '<button class="btn small" data-act="dirOpen" data-d="' + d + '"' + (S.over ? ' disabled' : '') + '>Change</button></div>';
    }).join('');
    var yours = (E.DIR_TEAMS || []).filter(function (d) { return S.dirs && S.dirs[d] && S.dirs[d].by === 'you'; }).length;
    return '<div class="card dir9"><h3>' + ico(IC.target, 15) + ' Team directions <span>' + (yours ? yours + ' set by you' : 'all left to the heads') + '</span></h3>' + rows + '</div>';
  };
  function first(n) { return String(n || '').split(' ')[0]; }
  U.ACT.dirOpen = function (d) { UI.dlg = { type: 'dir9', d: d.d }; render(); };
  U.dialogs.dir9 = function (S, d) {
    var x = (S.dirs && S.dirs[d.d]) || {}, p = E.dirHead(S, d.d), u = E.unit(S, d.d);
    var opts = E.DIRS[d.d].map(function (o) { return '<button class="dir9-opt' + (x.v === o.id ? ' on' : '') + '" data-act="dirPick9" data-d="' + d.d + '" data-v="' + o.id + '"><b>' + esc(o.en) + (x.headV === o.id && p ? ' <span class="pill mixed">' + esc(first(p.name)) + '\'s pick</span>' : '') + '</b><small>' + esc(o.tip) + '</small></button>'; }).join('');
    return dlg(u.en + ': this week\'s direction', p ? first(p.name) + ' picks each week unless you overrule' : 'Nobody leads this team', '<div class="dir9-opts">' + opts + '</div><p class="small muted">Overrule a head and it stays your call until you hand it back. Heads mind being overruled, more when they were right.</p>',
      '<button class="btn" data-act="closeDlg">Close</button><span class="top-gap"></span>' + (x.by === 'you' && p ? '<button class="btn" data-act="dirPick9" data-d="' + d.d + '" data-v="head">Let ' + esc(first(p.name)) + ' decide again</button>' : ''));
  };
  U.ACT.dirPick9 = function (d) { var S = U.state; if (S.over) return; var r = E.setDir(S, d.d, d.v); toast(r.err || r.msg); UI.dlg = null; save(); render(); };

  /* ---------- A4: the Clients page: the clients and one flow from lead to delivered ---------- */
  IC.flow9 = '<path d="M3 7h6l2 5-2 5H3"/><path d="M13 7h4l4 5-4 5h-4"/>';
  U.flow9 = function (S) {
    var cs = S.clients || [], wk = S.week, kp = E.knowOf(S, 'pipeline'), kw = E.knowOf(S, 'wait'), H = S.history || [], last = H[H.length - 1];
    function sum(l) { var t = 0; l.forEach(function (c) { t += c.mo; }); return t; }
    var leads = cs.filter(function (c) { return c.st === 'lead'; }), props = cs.filter(function (c) { return c.st === 'proposal'; }), won = cs.filter(function (c) { return c.st === 'active' && c.since >= Math.max(1, wk - 8) && c.since > 0; });
    function stage(cls, label, big, sub, tip) { return '<div class="fl9-st ' + cls + '" data-tip="' + esc(tip) + '"><span class="fl9-k">' + label + '</span><b>' + big + '</b><small>' + sub + '</small></div>'; }
    function arrow() { return '<div class="fl9-ar" aria-hidden="true"><i></i></div>'; }
    function pipe(cls, v, max, label) { var hgt = Math.round(6 + 34 * Math.min(1, v / Math.max(1, max))); return '<div class="fl9-pipe ' + cls + '" aria-hidden="true"><i style="height:' + hgt + 'px"></i><small>' + label + '</small></div>'; }
    var unk = '<span class="unk">?</span>';
    var s1 = kp ? stage('lead', 'Leads', leads.length, leads.length ? baht(sum(leads)) + ' a month' : 'none open', 'Interested companies. A lead left for 10 weeks goes cold.') : stage('lead', 'Leads', unk, 'your Head of Sales reports it', 'Not known yet');
    var s2 = kp ? stage('prop', 'Proposals', props.length, props.length ? baht(sum(props)) + ' a month' : 'none out', 'Proposals sent. Good selling turns them into signed work.') : stage('prop', 'Proposals', unk, 'not known yet', 'Not known yet');
    var s3 = stage('won', 'Signed', last ? baht(last.sales) : '-', last ? 'last week · ' + won.length + ' new client' + (won.length === 1 ? '' : 's') + ' in 8 weeks' : 'no weeks run yet', 'Work signed last week goes into the queue.');
    var ww = kw ? kw.v : null, cls = ww == null ? '' : ww > 4 ? 'bad' : ww > 3 ? 'warn' : 'good';
    var tank = '<div class="fl9-tank ' + cls + '" data-tip="Signed work not yet delivered. Clients start to mind after 3 weeks of waiting; past 4 they leave."><span class="fl9-k">Waiting</span>' +
      (kw ? '<div class="fl9-tk"><i style="height:' + Math.min(100, (ww / 6) * 100) + '%"></i><em class="m3"></em><em class="m4"></em></div><b>' + ww.toFixed(1) + ' wk</b><small>' + baht(S.backlogTHB) + '</small>' : '<div class="fl9-tk"></div><b>' + unk + '</b><small>your Head of Delivery reports it</small>') + '</div>';
    var inV = last ? last.sales : 0, capV = last ? last.cap : 0, mx = Math.max(inV, capV, 1);
    var s5 = kw && last ? stage('out', 'Delivered', baht(last.rev), 'last week · capacity ' + baht(capV) + ' a week', 'Delivered and billed. Capacity is what Delivery can do in a week.') : stage('out', 'Delivered', last ? baht(last.rev) : '-', last ? 'last week · capacity not known' : 'no weeks run yet', 'Delivered and billed last week.');
    var note = !last ? 'Run a week to see work flow in and out.' : !kw ? 'Your Head of Delivery reports the queue in the management meeting; a walk through Delivery shows it too.' : capV < inV ? 'More is signed than Delivery can do in a week: the queue grows.' : 'Delivery keeps up with what is signed.';
    return '<div class="card flow9"><h3>' + ico(IC.flow9, 15) + ' From lead to delivered</h3><div class="fl9-row">' + s1 + arrow() + s2 + arrow() + s3 +
      (last ? pipe('in', inV, mx, 'in') : arrow()) + tank + (last && kw ? pipe('outp', capV, mx, 'out') : arrow()) + s5 + '</div><p class="small muted">' + esc(note) + '</p></div>';
  };
  var clients9 = U.views.clients;
  U.views.clients = function (S) {
    if (!S.clients) return clients9(S);
    var out = clients9(S);
    var a = out.indexOf('<div class="grid g2 cl-grid">'), b = out.indexOf('<div class="cl-wide">');
    if (a < 0 || b < 0) return out;
    return out.slice(0, a).replace('Who pays you, what is coming in, and where each team puts its week.', 'Who pays you, and how work flows from lead to delivered.') + U.flow9(S) + '<div class="cl-wide">' + U.v6.clientsCard(S) + '</div></div>';
  };

  /* ---------- A6: the tutorial: a big isometric scene per page, a short lead, small cards with the game's icons ---------- */
  IC.align9 = '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v3M12 17.500v3M3.500 12h3M17.500 12h3"/><path d="M8.500 12h7M13 9.500l2.500 2.500-2.500 2.500"/>';
  /* isometric drawing: P maps world (x, y, z) to the page; boxes are drawn back to front */
  function scene(build) {
    var s = 12, ox = 120, oy = 44, items = [];
    function P(x, y, z) { return [ox + (x - y) * .866 * s, oy + (x + y) * .5 * s - z * s]; }
    function pts(a) { return a.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }
    function box(x, y, z, w, d, hh, c) { items.push({ k: (z > .01 ? 1000 : 0) + x + w / 2 + y + d / 2, svg: '<polygon points="' + pts([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + hh), P(x, y + d, z + hh)]) + '" fill="' + c[1] + '"/><polygon points="' + pts([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + hh), P(x + w, y, z + hh)]) + '" fill="' + c[2] + '"/><polygon points="' + pts([P(x, y, z + hh), P(x + w, y, z + hh), P(x + w, y + d, z + hh), P(x, y + d, z + hh)]) + '" fill="' + c[0] + '" stroke="rgba(255,255,255,.6)" stroke-width=".6"/>' }); }
    function fig(x, y, z, c) { var hd = P(x + .3, y + .3, z + 1.75); box(x, y, z, .6, .6, 1.2, c); items.push({ k: 1000 + x + y + .62, svg: '<circle cx="' + hd[0].toFixed(1) + '" cy="' + hd[1].toFixed(1) + '" r="' + (s * .36).toFixed(1) + '" fill="#E9C9A8" stroke="#172629" stroke-width=".6"/>' }); }
    function top(svg, k) { items.push({ k: k == null ? 99999 : k, svg: svg }); }
    build(box, fig, top, P);
    items.sort(function (a, b) { return a.k - b.k; });
    return '<svg class="iso8 iso9" viewBox="0 0 240 172" aria-hidden="true"><ellipse cx="120" cy="156" rx="100" ry="12" fill="#D4DCDB" opacity=".55"/>' + items.map(function (i) { return i.svg; }).join('') + '</svg>';
  }
  var C9 = { plat: ['#EEF2F1', '#CBD5D4', '#A9B6B5'], gold: ['#F2E3B0', '#D9BF6E', '#B89A45'], ink: ['#4A5F63', '#31464A', '#22363A'], green: ['#B9D9B0', '#7FA873', '#5E8A54'], blue: ['#B5CFE0', '#6F9CBB', '#4C7D9E'], red: ['#F0B8AA', '#D07A64', '#B2432E'], wood: ['#E9D5B7', '#C9A97E', '#A88659'], teal: ['#B7E0E2', '#69AEB3', '#478C91'], free: ['#F7F9F8', '#E1E7E6', '#CDD6D5'] };
  var SCENES = {
    job: function (box, fig, top, P) { box(0, 0, 0, 9, 9, .5, C9.plat); box(2, 2, .5, 4, 4, 4.2, C9.gold); [1.2, 2.6, 4].forEach(function (z) { box(2.6, 6, z + .5, 2.8, .05, .5, C9.ink); box(6, 2.6, z + .5, .05, 2.8, .5, C9.ink); }); fig(7, 1, .5, C9.blue); fig(7.2, 3.6, .5, C9.green); fig(1, 7, .5, C9.red); fig(3.6, 7.2, .5, C9.teal); },
    week: function (box, fig, top) { box(0, 0, 0, 10, 8, .4, C9.plat); var pat = ['ink', 'green', 'ink', 'free', 'blue', 'green', 'ink', 'red', 'free', 'ink', 'blue', 'free', 'green', 'ink', 'free', 'red', 'ink', 'green', 'free', 'blue']; for (var c = 0; c < 5; c++) for (var r = 0; r < 4; r++) { var k = pat[c * 4 + r]; box(.5 + c * 1.9, .5 + r * 1.85, .4, 1.4, 1.4, k === 'free' ? .15 : .9, C9[k]); } },
    events: function (box, fig, top, P) { box(0, 0, 0, 9, 9, .4, C9.plat); box(1, 1, .4, 1.4, 1.4, .9, C9.ink); box(1, 3, .4, 1.4, 1.4, .9, C9.green); box(3, 1, .4, 1.4, 1.4, .9, C9.blue); box(4.4, 4.4, .4, .25, .25, 6, C9.ink); box(4.65, 4.45, 4.6, 2.6, .12, 1.7, C9.red); var b = P(7.5, 2, 6); top('<circle cx="' + b[0].toFixed(1) + '" cy="' + b[1].toFixed(1) + '" r="11" fill="#fff" stroke="#B2432E" stroke-width="1.6"/><text x="' + b[0].toFixed(1) + '" y="' + (b[1] + 5).toFixed(1) + '" text-anchor="middle" font-size="15" font-weight="700" fill="#B2432E">!</text>'); fig(6.5, 6.5, .4, C9.gold); },
    people: function (box, fig, top, P) { box(0, 0, 0, 9, 9, .4, C9.plat); box(3.6, 3.6, .4, 1.8, 1.8, 1, C9.wood); fig(1.8, 4.2, .4, C9.gold); fig(6.4, 4.2, .4, C9.blue); var b = P(3, 3, 5.4); top('<rect x="' + (b[0] - 22).toFixed(1) + '" y="' + (b[1] - 13).toFixed(1) + '" width="44" height="22" rx="8" fill="#fff" stroke="#172629" stroke-width="1"/><circle cx="' + (b[0] - 9).toFixed(1) + '" cy="' + (b[1] - 2).toFixed(1) + '" r="2" fill="#172629"/><circle cx="' + b[0].toFixed(1) + '" cy="' + (b[1] - 2).toFixed(1) + '" r="2" fill="#172629"/><circle cx="' + (b[0] + 9).toFixed(1) + '" cy="' + (b[1] - 2).toFixed(1) + '" r="2" fill="#172629"/>'); },
    know: function (box, fig, top, P) { box(0, 0, 0, 10, 8, .4, C9.plat); box(2.6, 2.8, .4, 4.8, 2.2, 1, C9.wood); fig(3, 1.2, .4, C9.green); fig(6, 1.2, .4, C9.blue); fig(3, 5.6, .4, C9.red); fig(6, 5.6, .4, C9.teal); [[1.2, 1.2], [4.6, .4], [8.2, 2.6]].forEach(function (q) { var b = P(q[0], q[1], 4.6); top('<rect x="' + (b[0] - 10).toFixed(1) + '" y="' + (b[1] - 10).toFixed(1) + '" width="20" height="20" rx="5" fill="#fff" stroke="#879899" stroke-width="1.2"/><text x="' + b[0].toFixed(1) + '" y="' + (b[1] + 5).toFixed(1) + '" text-anchor="middle" font-size="14" font-weight="700" fill="#496366">?</text>'); }); },
    heads: function (box, fig, top, P) { box(0, 0, 0, 10, 10, .6, C9.plat); box(3, 3, .6, 4, 4, 1.8, C9.gold); fig(4.7, 4.7, 2.4, C9.ink); [[1, 1, C9.blue], [8.2, 1.2, C9.green], [1.2, 8.2, C9.red], [8.2, 8.2, C9.teal]].forEach(function (f) { fig(f[0], f[1], .6, f[2]); }); [[1.3, 1.3], [8.5, 1.5]].forEach(function (f) { var a = P(f[0] + .3, f[1] + .3, 2.6), b = P(4.9, 4.9, 3.6); top('<path d="M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ' L' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + '" stroke="#C47F0A" stroke-width="1.8" stroke-dasharray="3 3" marker-end="url(#ar9)"/>'); }); top('<defs><marker id="ar9" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#C47F0A"/></marker></defs>', -1); },
    cohesion: function (box, fig, top, P) { box(0, 0, 0, 10, 10, .4, C9.plat); var ps = [[2, 2], [7, 2.6], [4.2, 7]]; var hs = ps.map(function (q) { return P(q[0] + .3, q[1] + .3, 1.75); }); top('<polygon points="' + hs.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '" fill="rgba(71,140,145,.14)" stroke="#478C91" stroke-width="2.4" stroke-linejoin="round"/>', 500); ps.forEach(function (q, i) { fig(q[0], q[1], .4, [C9.teal, C9.gold, C9.blue][i]); }); }
  };
  function card9(icon, term, text) { return '<div class="tut9-c"><span class="tut9-ci">' + ico(IC[icon], 16) + '</span><span><b>' + esc(term) + '</b> ' + esc(text) + '</span></div>'; }
  var TUT9 = [
    { t: 'Your job', ic: 'org', sc: 'job', x: 'You run the company; your people do the work. Skills land tasks, traits shape how people react.',
      more: function () { return '<div class="tut9-chain">' + [['people', 'People'], ['lines', 'Culture'], ['ops', 'Output'], ['money', 'Revenue']].map(function (c) { return '<span>' + ico(IC[c[0]], 15) + c[1] + '</span>'; }).join('<i>' + ico('<path d="M5 12h14M13 6l6 6-6 6"/>', 14) + '</i>') + '</div>' + card9('coach', 'Skills', 'decide whether a task lands.') + card9('half', 'Traits', 'decide how people react and get on.'); } },
    { t: 'Your week', ic: 'cal', sc: 'week', x: 'Twenty blocks a week, and every action costs one. Plan, press Run, and the week plays out day by day.',
      more: function () { return card9('play', 'Run', 'plays the week a day at a time.') + card9('loop', 'Auto', 'runs weeks until something needs you.'); } },
    { t: 'Events', ic: 'flag', sc: 'events', x: 'Events land on your week. Go yourself, send someone, or let it pass and live with what follows.',
      more: function () { return card9('flag', 'Event', 'takes a block on the day it lands.') + card9('problem', 'Problem', 'waits in the log until someone fixes it.'); } },
    { t: 'Your people', ic: 'one', sc: 'people', x: 'Mood, traits and workload stay hidden until you spend time with someone.',
      more: function () { return card9('one', '1:1', 'one person, one block.') + card9('coffee', 'Coffee chat', 'a few people at once.') + card9('walk', 'Walk the floor', 'the whole office while it is small.'); } },
    { t: 'What you know', ic: 'meeting', sc: 'know', x: 'Morale, stress, delivery and credit stay unknown until a head reports them at the management meeting, or you see for yourself.',
      more: function () { return card9('meeting', 'Management meeting', 'your heads report their figures.') + card9('walk', 'Seeing for yourself', 'walks and 1:1s show it too.'); } },
    { t: 'Your heads', ic: 'passup', sc: 'heads', x: 'Heads with good judgement settle issues themselves. Weak judgement sends everything up to you.',
      more: function () { return card9('passup', 'Passed up', 'an issue a head sent to you.') + card9('coach', 'Decision Making', 'coaching it grows faster than other skills.'); } },
    { t: 'Cohesion', ic: 'cohesion', sc: 'cohesion', x: 'How well a team gets on. It amplifies direction: a close team pulling your way gains most; one pulling against you loses most.',
      more: function () { return card9('align9', 'Alignment', 'whether the team pulls your way.') + '<div class="coh8"><span class="small muted">How much cohesion counts</span>' + [['Work that goes back and forth', 1], ['Hand-offs', .6], ['Solo work', .25]].map(function (r) { return '<div class="coh8-r"><span>' + r[0] + '</span><i style="width:' + (r[1] * 100) + '%"></i><b>' + (r[1] === 1 ? 'full' : r[1] === .6 ? '60%' : 'a quarter') + '</b></div>'; }).join('') + '</div>'; } }
  ];
  U.TUT8 = TUT9;
  U.dialogs.tut = function (S, d) {
    var i = Math.max(0, Math.min(TUT9.length - 1, d.page || 0)), p = TUT9[i], last = i === TUT9.length - 1;
    var dots = '<div class="tut-dots">' + TUT9.map(function (x, k) { return '<button data-act="tutGo" data-v="' + k + '" aria-label="' + esc(x.t) + '" aria-current="' + (k === i) + '"></button>'; }).join('') + '</div>';
    var card = '<div class="tut8 tut9"><div class="tut8-pic">' + scene(SCENES[p.sc]) + '</div><div class="tut8-t"><span class="tut8-ic">' + ico(IC[p.ic], 18) + '</span><h3>' + esc(p.t) + '</h3></div><p class="tut8-x">' + esc(p.x) + '</p><div class="tut9-cards">' + p.more() + '</div>' +
      (last ? '<p class="small muted tut8-n">Next you choose one objective. People, companies and events are fictional; costs and rules are game rules, not legal guidance.</p>' : '') + '</div>';
    return dlg('How it works', (i + 1) + ' of ' + TUT9.length, card, dots + '<span class="top-gap"></span>' + (i > 0 ? '<button class="btn" data-act="tutGo" data-v="' + (i - 1) + '">Back</button>' : '<button class="btn" data-act="tutSkip">Skip</button>') +
      '<button class="btn primary" data-act="' + (last ? 'tutSkip' : 'tutGo') + '" data-v="' + (i + 1) + '">' + (last ? (S.objective ? 'Done' : 'Choose my objective') : 'Next') + '</button>');
  };
  U.ACT.tutGo = function (d) { UI.dlg.page = Math.max(0, Math.min(TUT9.length - 1, +d.v)); render(); };

  /* ==================== Part B (the v0.9 prompt) ==================== */
  /* ---------- icons: one drawing per new thing ---------- */
  IC.lnTime = '<circle cx="11" cy="13" r="8"/><path d="M11 9v4l2.500 2"/><path d="M19.500 2.500l-2 3.500h3l-2 3.500"/>';
  IC.lnDeleg = '<path d="M3 16.500L21 9.500"/><path d="M9.500 21l2.500-6.200 2.500 6.200z"/><circle cx="5" cy="12.300" r="2.200"/>';
  IC.lnJudge = '<circle cx="10" cy="10" r="6.500"/><path d="M15 15l5.500 5.500"/><path d="M7.200 10.200l2 2 3.300-3.700"/>';
  IC.lnDev = '<path d="M12 21v-9"/><path d="M12 12c0-4 3-6.500 7.500-6.500 0 4.300-3 6.500-7.500 6.500z"/><path d="M12 15.500c0-3-2.300-5.500-6.300-5.500 0 3.300 2.400 5.500 6.300 5.500z"/>';
  IC.lnRel = '<circle cx="8.500" cy="12" r="5.500"/><circle cx="15.500" cy="12" r="5.500"/>';
  IC.lnFair = '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.500h6V4"/><path d="M8.500 10.500l1.500 1.500 3-3M8.500 16.500l1.500 1.500 3-3M15.500 11h1M15.500 17h1"/>';
  IC.warn9 = '<circle cx="12" cy="11" r="1.600"/><path d="M8.600 7.600a4.800 4.800 0 016.800 0M6 5a8.500 8.500 0 0112 0"/><path d="M12 12.600V21M9 21h6"/>';
  IC.woChk = '<path d="M1.500 10S4.500 5 9 5s7.500 5 7.500 5-3 5-7.500 5S1.500 10 1.500 10z"/><circle cx="9" cy="10" r="2"/><path d="M14 19.500h7M18 16.500l3 3-3 3"/>';
  IC.woAct = '<path d="M13.500 2L5 13.500h6.500L10.500 22 19 10.500h-6.500z"/>';
  IC.woHand = '<path d="M2.500 14h5l3 3h5.500a2 2 0 000-4h-4"/><path d="M2.500 20h12.500l6.500-4.500"/><path d="M15.500 4l3 3-3 3M18.500 7h-7"/>';
  IC.woLook = '<path d="M1.500 12S4.500 7 9 7s7.500 5 7.500 5-3 5-7.500 5S1.500 12 1.500 12z"/><circle cx="9" cy="12" r="2"/><path d="M19.500 9v6M22.500 9v6"/>';
  IC.woNone = '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>';
  IC.drift9 = '<path d="M3 8.500c3-3 5 3 8 0s5 3 8 0"/><path d="M3 15.500c3-3 5 3 8 0s5 3 8 0"/><path d="M18.500 12.500l2.500 3-3.300.800"/>';
  IC.gauge9 = '<path d="M3.500 17.500a8.500 8.500 0 0117 0"/><path d="M12 17.500l4.300-5.500"/><circle cx="12" cy="17.500" r="1.400"/><path d="M6.500 12.500l1 .800M12 9v1.300M17.500 12.500l-1 .800"/>';
  IC.polNever = '<path d="M3 6.500h6l2 2h10v11H3z"/><path d="M9 14h6"/>';
  IC.polSeen = '<path d="M3 6.500h6l2 2h10v11H3z"/><path d="M7.500 14s2-2.500 4.500-2.500 4.500 2.500 4.500 2.500-2 2.500-4.500 2.500S7.500 14 7.500 14z"/>';
  IC.polOn = '<rect x="2.500" y="7.500" width="19" height="9.500" rx="4.750"/><circle cx="16.700" cy="12.250" r="2.900"/>';
  IC.inc9 = '<circle cx="6.500" cy="7.500" r="2.500"/><circle cx="17.500" cy="7.500" r="2.500"/><path d="M2.500 19c0-3 1.800-5 4-5M21.500 19c0-3-1.800-5-4-5"/><path d="M12.800 9.500l-1.800 3.200h2.200l-1.800 3.300"/>';
  IC.gap9 = '<path d="M3 20.500h5v-5h4"/><path d="M15.500 10.500h5v-5"/><path d="M12.500 15.500l3-5" stroke-dasharray="1.400 1.600"/>';
  IC.skills9 = '<path d="M5 8.500h3.500a2.200 2.200 0 114.400 0H17v4a2.200 2.200 0 110 4.400V21h-4.100a2.200 2.200 0 10-4.400 0H5v-4.100a2.200 2.200 0 100-4.400z"/>';
  IC.commit9 = '<path d="M3 20.500h18"/><path d="M14.500 3.500l4 4-9 9H5.500v-4z"/><path d="M12.500 5.500l4 4"/>';
  IC.hands9 = '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.500"/><path d="M3.500 10.500h6M14.500 10.500h6M12 14.500V21"/>';
  IC.method9 = '<path d="M4 20L20 4"/><path d="M7.200 16.800l-1.800-1.800M10.200 13.800l-1.300-1.300M13.200 10.800l-1.800-1.800M16.200 7.800l-1.300-1.300"/><path d="M20 4v4M20 4h-4"/>';
  IC.momUp = '<path d="M3 17.500l6-6 4 4 7.500-7.500"/><path d="M14.500 8h6v6"/>';
  IC.momDown = '<path d="M3 6.500l6 6 4-4 7.500 7.500"/><path d="M14.500 16h6v-6"/>';
  IC.outcome9 = '<path d="M3 20.500h18"/><rect x="9" y="6" width="6" height="14.500"/><rect x="3" y="12.500" width="6" height="8"/><rect x="15" y="9.500" width="6" height="11"/>';

  /* ---------- B1: warnings in the bell: what it looks like, hand it to the head, or go and look ---------- */
  var waiting96 = E.waiting;
  E.waiting = function (S) { var W = waiting96.apply(this, arguments), ow = E.openWarns9 ? E.openWarns9(S) : []; W.warn9 = ow; W.n += ow.length; return W; };
  U.warnCard9 = function (S, w) {
    var hd = w.subj.dept && E.dirHead ? E.dirHead(S, w.subj.dept) : null, p = w.subj.pids[0] ? S.people[w.subj.pids[0]] : null, look = '';
    if (p && E.working(p)) look = '<button class="btn small" data-act="book" data-t="one" data-pid="' + p.id + '">' + ico(IC.one, 14) + ' 1:1 with ' + esc(first(p.name)) + '</button>';
    else if (w.subj.dept && S.depts[w.subj.dept]) look = '<button class="btn small" data-act="book" data-t="walk" data-dept="' + (E.walkWhole(S) && !(S.branch && w.subj.dept === S.branch.id) ? 'all' : w.subj.dept) + '">' + ico(IC.walk, 14) + ' Walk the floor</button>';
    var hand = hd && E.working(hd) && !(w.cause && w.cause.pids && w.cause.pids.indexOf(hd.id) >= 0) ? '<button class="btn small" data-act="handWarn9" data-id="' + w.id + '">' + ico(IC.woHand, 14) + ' Hand to ' + esc(first(hd.name)) + '</button>' : '';
    return '<div class="bl-card dec warn9-card"><h4>' + ico(IC.warn9, 15) + ' Warning <span class="pill mixed">week ' + w.w + '</span></h4><p>' + h.rich(w.x) + '</p><p class="small muted">The cause is not known yet. Look into it, act on it, or hand it on. With no action in three weeks it is recorded as no response.</p><div class="bl-act">' + look + hand + '</div></div>';
  };
  U.ACT.handWarn9 = function (d) { var r = E.handWarn9(U.state, d.id); if (r.err) toast(r.err); else toast('Handed on.'); save(); render(); };
  var decisions96 = U.decisionsHtml;
  U.decisionsHtml = function (S) { var ow = E.openWarns9 ? E.openWarns9(S) : []; return ow.map(function (w) { return U.warnCard9(S, w); }).join('') + decisions96.apply(this, arguments); };

  /* ---------- B3: the Runs-without-you gauge; B4: skill stats as a people-side tile ---------- */
  U.gauge9 = function (S) {
    var R = E.r9 ? E.r9(S) : null, last = R && R.reach.length ? R.reach[R.reach.length - 1] : null;
    var tot = last ? last.heads + last.you + last.none : 0, pctv = tot ? Math.round(last.heads / tot * 100) : null;
    var a = pctv == null ? 0 : pctv / 100, ang = Math.PI * (1 - a), x = 60 + 44 * Math.cos(ang), y = 58 - 44 * Math.sin(ang);
    var svg = '<svg class="g9-svg" viewBox="0 0 120 66" aria-hidden="true"><path d="M16 58a44 44 0 0188 0" fill="none" stroke="#E5EBEA" stroke-width="10" stroke-linecap="round"/>' +
      (pctv ? '<path d="M16 58A44 44 0 0 1 ' + x.toFixed(1) + ' ' + y.toFixed(1) + '" fill="none" stroke="#2E8B57" stroke-width="10" stroke-linecap="round"/>' : '') + '</svg>';
    return '<div class="card gauge9" data-tip="Of the items that came up in the last week your heads looked at, the share your team handled without them reaching you.">' +
      '<h3>' + ico(IC.gauge9, 15) + ' Runs without you</h3><div class="g9-body">' + svg + '<div class="g9-v"><b>' + (pctv == null ? '-' : pctv + '%') + '</b><small>' + (last ? last.heads + ' of ' + tot + ' items, week ' + last.w : 'from your first week') + '</small></div></div></div>';
  };
  /* the policies a player has looked at, for the report */
  var pols96 = U.views.policies;
  U.views.policies = function (S) { var out = pols96.apply(this, arguments); if (UI.hubTab === 'policies' && E.polSeen9) E.polSeen9(S, (D.POLICIES || []).map(function (p) { return p.id; }), UI.hubLoc || 'hq'); return out; };
  /* weeks run on Auto are marked so the report can show them */
  var auto96 = U.ACT.auto; U.ACT.auto = function () { auto96.apply(this, arguments); if (U.state) U.state.auto9 = UI.auto ? 1 : 0; };
  var run96 = U.ACT.run; U.ACT.run = function () { if (U.state) U.state.auto9 = UI.auto ? 1 : 0; return run96.apply(this, arguments); };

  /* ---------- B6: the commitment screen after the objective; the clock waits for it ---------- */
  var objPick96 = U.ACT.objPick;
  U.ACT.objPick = function (d) { var S = U.state, had = !!S.objective; objPick96.apply(this, arguments); if (!had && S.objective && !S.commit9) { S.commit9Wait = 1; UI.dlg = { type: 'commit9' }; save(); render(); } };
  U.dialogs.commit9 = function (S) {
    var span = E.lenOf(S) === 12 ? 'this quarter' : 'this year';
    return dlg('Before week 1', '', '<div class="commit9">' + ico(IC.commit9, 40) + '<h2>Run this company as if it is your job ' + span + '.</h2><p class="muted">' + esc(D.COMPANY.en) + ' · ' + (E.lenOf(S) === 12 ? '12 weeks' : '52 weeks') + (S.assess ? ' · ' + S.assess.min + ' minutes' : '') + '</p></div>',
      '<span class="top-gap"></span><button class="btn primary" data-act="commit9">' + ico(IC.play, 15) + ' Start</button>');
  };
  U.ACT.commit9 = function () { var S = U.state; S.commit9 = { at: Date.now() }; delete S.commit9Wait; UI.dlg = null; save(); render(); };
  var closeDlg96 = U.ACT.closeDlg; U.ACT.closeDlg = function () { if (UI.dlg && UI.dlg.type === 'commit9') return; return closeDlg96.apply(this, arguments); };

  /* ---------- B5: the report on screen: outcome band, the map by lens, six lens cards, key moments, hands-off weeks, method ---------- */
  U.WOUT9C = { chk_act: '#2563B0', act: '#C47F0A', handed: '#00a888', chk_none: '#6a4ce2', none: '#e24d8b' };   /* validated: all checks pass on white */
  U.TMIX9 = [['pre', 'Yours, before Run', '#2563B0'], ['std', 'Standing week', '#7FA6DA'], ['sec', 'Secretary', '#BCD0EE'], ['mid', 'Added during the week', '#C47F0A'], ['fixed', 'Fixed by a policy', '#879899'], ['event', 'Events', '#5E6E70'], ['free', 'Free', '#E5EBEA']];
  U.SIZE9 = [0, 3.4, 5.6, 8.2];
  function lensOf(id) { return E.LENS9_OF[id]; }
  function rk(refs) { UI.rp9 = UI.rp9 || {}; var k = 'r' + (UI.rp9n = (UI.rp9n || 0) + 1); UI.rp9[k] = refs; return k; }
  function numBtn(txt, refs, cls) { return refs && refs.length ? '<button class="rp9-n' + (cls ? ' ' + cls : '') + '" data-act="rp9Refs" data-k="' + rk(refs) + '" data-t="' + esc(txt) + '">' + esc(String(txt)) + '</button>' : '<b class="rp9-n' + (cls ? ' ' + cls : '') + '">' + esc(String(txt)) + '</b>'; }
  U.dialogs.rp9Refs = function (S, d) {
    var refs = (UI.rp9 || {})[d.k] || [];
    return dlg(d.t || 'Behind this number', refs.length + ' item' + (refs.length === 1 ? '' : 's') + ' from the game records', refs.length ? '<ul class="rp9-refs">' + refs.map(function (r) { return '<li>' + (r.w != null ? '<span class="pill">W' + r.w + (r.d != null ? ' ' + D.DAYS[r.d] : '') + '</span>' : '') + '<span>' + h.rich(r.x) + '</span></li>'; }).join('') + '</ul>' : '<div class="empty">Nothing behind this number yet.</div>', '<span class="top-gap"></span><button class="btn primary" data-act="closeDlg">Close</button>');
  };
  U.ACT.rp9Refs = function (d) { UI.dlg = { type: 'rp9Refs', k: d.k, t: d.t }; render(); };
  U.ACT.rp9Dot = function (d) { UI.dlg = { type: 'rp9Dot', n: +d.n, i: +d.i }; render(); };
  U.dialogs.rp9Dot = function (S, d) {
    var R = UI.rp9R || E.report9(S), dot = R.map.dots[d.i], j = dot && dot.n != null ? (S.journal || []).filter(function (x) { return x.n === dot.n; })[0] : null, L = lensOf(dot ? dot.l : 'time');
    if (!dot) return dlg('Decision', '', '<div class="empty">Not found.</div>', '<button class="btn primary" data-act="closeDlg">Close</button>');
    var ef = j && j.eff9, who = U.WHO8[dot.who].en;
    var rows = [['Week', 'W' + dot.w + (j ? ' ' + D.DAYS[j.d] : '')], ['Lens', ico(IC[L.ic], 14) + ' ' + esc(L.en)], ['Who decided', esc(who)]];
    if (ef) rows.push(['Moved directly', (ef.cash ? E.money(ef.cash) : 'no cash') + ', ' + ef.ppl + ' ' + (ef.ppl === 1 ? 'person' : 'people') + ' touched (' + ['', 'small', 'medium', 'large'][ef.size] + ')']);
    if (j && j.big9) rows.push(['Information before', j.chk9 ? 'Yes: a 1:1, coffee chat, walk or meeting report in the 4 weeks before' : 'None in the 4 weeks before']);
    if (j && j.tk != null) rows.push(['On screen', U.secs8(j.tk) + ' before you decided, idle time included']);
    return dlg('Decision', '', '<p class="rp9-dx">' + h.rich(dot.x) + '</p><table class="lg-terms">' + rows.map(function (r) { return '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join('') + '</table>', '<span class="top-gap"></span><button class="btn primary" data-act="closeDlg">Close</button>');
  };
  function vw() { return U.vw8 ? U.vw8() : 900; }
  U.mapSvg9 = function (R, width) {
    var M = R.map, W = Math.max(1, M.weeks), tw = width || vw(), narrow = tw < 520, lx = narrow ? 34 : 200, cw = Math.max(4, Math.min(80, (tw - lx - 6) / W)), rh = 38, top = 18;
    var w = Math.round(lx + W * cw + 6), hh = top + 6 * rh + 4, s = '<svg class="rp-map rp9-map" width="' + w + '" viewBox="0 0 ' + w + ' ' + hh + '" role="img" aria-label="Decision map: weeks across, the six lenses down">';
    for (var i = 0; i < W; i++) { var x = lx + i * cw; if (i % 2 === 0) s += '<rect x="' + x.toFixed(1) + '" y="' + top + '" width="' + cw.toFixed(1) + '" height="' + (6 * rh) + '" fill="#F1F4F3"/>'; if (cw >= 26 || (i % Math.ceil(26 / cw)) === 0) s += '<text x="' + (x + cw / 2).toFixed(1) + '" y="12" text-anchor="middle" class="rp-ax">' + (cw >= 26 ? 'W' : '') + (i + 1) + '</text>'; }
    E.LENS9.forEach(function (L, r) {
      var y = top + r * rh;
      s += '<g transform="translate(' + (narrow ? 6 : 8) + ',' + (y + rh / 2 - 8) + ') scale(.68)" fill="none" stroke="#496366" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + IC[L.ic] + '</g>';
      if (!narrow) s += '<text x="' + (lx - 8) + '" y="' + (y + rh / 2 + 4) + '" text-anchor="end" class="rp-ax">' + esc(L.en) + '</text>';
      s += '<line x1="' + lx + '" x2="' + (w - 6) + '" y1="' + (y + rh) + '" y2="' + (y + rh) + '" stroke="#D4DCDB" stroke-width="1"/>';
      for (var wk = 1; wk <= W; wk++) {
        var cell = []; M.dots.forEach(function (d, k) { if (d.l === L.id && d.w === wk) cell.push({ d: d, k: k }); }); if (!cell.length) continue;
        cell.sort(function (a, b) { return b.d.size - a.d.size; });
        var per = Math.max(1, Math.floor((cw - 3) / 11)), rows = Math.max(1, Math.floor((rh - 3) / 11)), cap = per * rows, cx0 = lx + (wk - 1) * cw + cw / 2, cy0 = y + rh / 2, shown = cell.slice(0, cap), nc = Math.min(per, shown.length), nr = Math.ceil(shown.length / per);
        shown.forEach(function (c, j) {
          var d = c.d, cx = cx0 + (j % per - (nc - 1) / 2) * 11, cy = cy0 + (Math.floor(j / per) - (nr - 1) / 2) * 11, rr = Math.min(U.SIZE9[d.size], shown.length > 1 ? 5.2 : 9), col = U.WHO8[d.who].c;
          var tip = esc('Week ' + d.w + ', ' + U.WHO8[d.who].en + ', ' + ['', 'small', 'medium', 'large'][d.size] + ': ' + d.x);
          var at = ' data-act="rp9Dot" data-i="' + c.k + '" class="rp9-dot"';
          s += d.who === 'head' ? '<circle' + at + ' cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + rr.toFixed(1) + '" fill="#fff" stroke="' + col + '" stroke-width="2"><title>' + tip + '</title></circle>'
            : '<circle' + at + ' cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + rr.toFixed(1) + '" fill="' + col + '" stroke="' + (d.who === 'up' ? '#172629' : '#fff') + '" stroke-width="' + (d.who === 'up' ? 1.6 : 1.2) + '"><title>' + tip + '</title></circle>';
        });
        if (cell.length > cap) s += '<text x="' + (cx0 + cw / 2 - 2) + '" y="' + (y + rh - 3) + '" text-anchor="end" class="rp-more">+' + (cell.length - cap) + '</text>';
      }
    });
    return s + '</svg>';
  };
  function sizeLegend() { return '<div class="rp-leg rp9-sz">' + [[1, 'Small'], [2, 'Medium'], [3, 'Large']].map(function (z) { return '<span><svg width="' + (U.SIZE9[z[0]] * 2 + 2) + '" height="' + (U.SIZE9[z[0]] * 2 + 2) + '" aria-hidden="true"><circle cx="' + (U.SIZE9[z[0]] + 1) + '" cy="' + (U.SIZE9[z[0]] + 1) + '" r="' + U.SIZE9[z[0]] + '" fill="#879899"/></svg>' + z[1] + '</span>'; }).join('') + '<span class="muted">' + esc(E.EFF9_NOTE.replace(/^Dot size: /, 'Size: ')) + '</span></div>'; }
  function whoLeg(R) { var c = R.map.counts; return '<div class="rp-leg">' + [['You', c.you - c.up, 'background:' + U.WHO8.you.c], ['Passed up to you', c.up, 'background:' + U.WHO8.up.c + ';box-shadow:0 0 0 1.5px #172629'], ['Your heads', c.heads, 'background:#fff;box-shadow:inset 0 0 0 2px ' + U.WHO8.head.c]].map(function (x) { return '<span><i style="' + x[2] + '"></i>' + x[0] + ' <b>' + x[1] + '</b></span>'; }).join('') + '</div>'; }
  /* a dial: two poles, the count under each, a marker where the split falls; never good or bad */
  function dialHtml(d) {
    var tot = d.ln + d.rn, at = tot ? d.rn / tot * 100 : 50;
    return '<div class="rp9-dial"><div class="rp9-poles"><span>' + esc(d.l) + '</span><span>' + esc(d.r) + '</span></div><div class="rp9-track' + (tot ? '' : ' none') + '">' + (tot ? '<i style="left:' + at.toFixed(1) + '%"></i>' : '') + '</div>' + (tot ? '' : '<p class="rp9-empty">Nothing to place yet.</p>') +
      '<div class="rp9-counts"><span>' + numBtn(d.ln, d.lrefs) + ' <small>' + esc(d.lsub) + '</small></span><span>' + numBtn(d.rn, d.rrefs) + ' <small>' + esc(d.rsub) + '</small></span></div></div>';
  }
  function stackRow(parts, total) { if (!total) return '<div class="rp9-stack empty"></div>'; return '<div class="rp9-stack">' + parts.filter(function (p) { return p.n; }).map(function (p) { return '<i style="width:' + (p.n / total * 100).toFixed(2) + '%;background:' + p.c + '" title="' + esc(p.en + ' ' + p.n) + '"></i>'; }).join('') + '</div>'; }
  function lensBody(S, L, noDial) {
    var b = '';
    if (L.dial && !noDial) b += dialHtml(L.dial);
    if (L.id === 'time' && L.weeks.length) {
      var mx = 20, wsv = Math.min(520, vw() - 60), n = L.weeks.length, slot = (wsv - 22) / n, bw = Math.max(3, slot - Math.min(6, slot * .3)), hgt = 70, sv = '<svg class="rp-stack rp9-tmix" width="' + wsv + '" viewBox="0 0 ' + wsv + ' ' + (hgt + 16) + '" role="img" aria-label="Your 20 blocks each week, by where they came from">';
      L.weeks.forEach(function (o, i) { var x = 22 + i * slot, y = hgt; U.TMIX9.forEach(function (k) { var v = o.v[k[0]] || 0; if (!v) return; var hh2 = v / mx * hgt; y -= hh2; sv += '<rect x="' + x.toFixed(1) + '" y="' + (y + .6).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0, hh2 - 1.2).toFixed(1) + '" rx="1.2" fill="' + k[2] + '"><title>W' + o.w + ' ' + esc(k[1]) + ' ' + v + '</title></rect>'; }); if (slot >= 18 || i % Math.ceil(18 / slot) === 0) sv += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (hgt + 12) + '" text-anchor="middle" class="rp-ax">' + o.w + '</text>'; });
      b += sv + '</svg><div class="rp-leg">' + U.TMIX9.map(function (k) { return '<span><i style="background:' + k[2] + ';border-radius:2px"></i>' + esc(k[1]) + '</span>'; }).join('') + '</div>';
    }
    if (L.id === 'deleg' && L.reach.length) { var mr = Math.max.apply(null, L.reach.map(function (x) { return x.v; }).concat([1])); b += '<div class="rp9-mini"><span class="small muted">Items that reached you, by week</span><div class="rp9-bars">' + L.reach.map(function (x) { return '<i style="height:' + Math.max(2, x.v / mr * 34) + 'px" title="W' + x.w + ': ' + x.v + '"></i>'; }).join('') + '</div></div>'; }
    if (L.id === 'judge') {
      var tot = 0; L.outs.forEach(function (o) { tot += o.n; });
      b += '<div class="rp9-wo"><span class="small muted">Warning outcomes: ' + L.nWarn + ' warning' + (L.nWarn === 1 ? '' : 's') + (L.open ? ', ' + L.open + ' still open' : '') + '</span>' + stackRow(L.outs.map(function (o) { return { n: o.n, c: U.WOUT9C[o.id], en: o.en }; }), tot) +
        '<div class="rp9-wol">' + L.outs.map(function (o) { return '<span><i style="background:' + U.WOUT9C[o.id] + '"></i>' + ico(IC[o.ic], 13) + esc(o.en) + ' ' + numBtn(o.n, o.refs) + '</span>'; }).join('') + '</div></div>';
    }
    if (L.id === 'rel') {
      var B = L.bars, a = B.acts || 1, t = B.ticks || 1;
      b += '<div class="rp9-two">' + [['Results-oriented', B.res], ['People-oriented', B.ppl]].map(function (x) { return '<div><b>' + x[0] + '</b><div class="rp9-hb"><span>Blocks</span><i><em style="width:' + (x[1].n / a * 100).toFixed(1) + '%"></em></i><small>' + x[1].n + ' of ' + B.acts + '</small></div><div class="rp9-hb"><span>Focus ticks</span><i><em style="width:' + (x[1].f / t * 100).toFixed(1) + '%"></em></i><small>' + x[1].f + ' of ' + B.ticks + '</small></div></div>'; }).join('') + '</div>';
      b += '<div class="rp9-strip"><span class="small muted">What you kept ticking, week by week</span><div>' + L.strip.map(function (x) { return '<span class="rp9-fw" title="Week ' + x.w + '"><b>W' + x.w + '</b>' + (x.f.length ? x.f.map(function (f) { return '<i class="' + (E.BIZ9[f] ? 'biz' : 'ppl') + '">' + esc(D.FOCUS_NAME[f] || f) + '</i>'; }).join('') : '<i class="none">none</i>') + '</span>'; }).join('') + '</div></div>';
    }
    if (L.id === 'fair') {
      var ST = { never: ['polNever', 'Never opened'], seen: ['polSeen', 'Opened and left off'], on: ['polOn', 'Turned on'] };
      b += '<div class="rp9-pols"><span class="small muted">Policies that start off</span>' + L.pols.map(function (p) { var st = ST[p.st]; return '<div class="rp9-pol ' + p.st + '">' + ico(IC[st[0]], 14) + '<b>' + esc(p.en) + '</b><span>' + st[1] + (p.st === 'on' ? ' (week ' + p.w + ')' : '') + '</span>' + (p.prob ? '<small>' + esc(p.prob) + '</small>' : '') + '</div>'; }).join('') + '</div>';
    }
    b += '<ul class="rp9-facts">' + L.facts.map(function (f) { return '<li>' + (f.refs && f.refs.length ? '<button class="rp9-fact" data-act="rp9Refs" data-k="' + rk(f.refs) + '" data-t="' + esc(f.t) + '">' + h.rich(f.t) + ' <span class="rp9-open">' + ico(IC.next, 12) + '</span></button>' : '<span>' + h.rich(f.t) + '</span>') + '</li>'; }).join('') + '</ul>';
    b += '<p class="rp9-noteline">' + esc(L.note) + '</p>';
    return b;
  }
  U.reportCard9 = function (S) {
    UI.rp9 = {}; UI.rp9n = 0;
    var R = E.report9(S), Lv = U.LVL8[R.level], O = R.outcome; UI.rp9R = R;
    var head = '<h3>' + ico(IC.report8, 15) + ' Your decisions, in numbers <span class="pill ' + Lv[1] + '">' + Lv[0] + '</span><button class="btn small" data-act="rpPdf" data-tip="A presentation-style PDF of this report">' + ico(IC.pdf8, 14) + ' Export PDF</button></h3>';
    var P = R.play, play = '<p class="small muted rp-cover">' + esc(U.coverLine8(R)) + ' · weeks auto-run: ' + P.auto + (P.firstAuto ? ' (from week ' + P.firstAuto + ')' : '') + ' · actions on people: ' + P.pplActs + '</p>';
    var body = play + '<div class="rp-note ' + R.level + '">' + esc(R.level === 'none' ? 'Not enough play to read yet: ' + R.weeks + ' week' + (R.weeks === 1 ? '' : 's') + ' played. The lenses start from week 5; until then the report shows what happened only.' : U.levelNote8(R)) + (R.final ? '' : ' Figures your heads have not reported stay hidden until the game ends.') + '</div>';
    /* 1a. outcome band */
    function tile(ic, label, a, b2, fmt, sub, refs) { var inner = '<span class="ob9-k">' + ico(IC[ic], 14) + ' ' + label + '</span><b>' + (a == null ? '' : fmt(a) + ' <i>' + ico(IC.next, 12) + '</i> ') + fmt(b2) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '');
      return refs && refs.length ? '<button class="ob9-t" data-act="rp9Refs" data-k="' + rk(refs) + '" data-t="' + esc(label.replace(/<[^>]+>/g, '')) + '">' + inner + '</button>' : '<div class="ob9-t">' + inner + '</div>'; }
    function pctf(x) { return Math.round(x * 100) + '%'; }
    body += '<h4>' + ico(IC.outcome9, 14) + ' What happened</h4><div class="ob9">' +
      tile('trophy', O.obj.en ? esc(O.obj.en) : 'Objective', O.obj.start, O.obj.end, pctf, O.obj.met ? 'met' : 'start to now', O.refs.obj) +
      tile('money', 'Cash', O.cash[0], O.cash[1], E.money, 'start to now', O.refs.cash) +
      tile('chart', 'Profit, 4 weeks', O.profit[0], O.profit[1], E.money, 'first 4 weeks to last 4', O.refs.profit) +
      (O.coh ? tile('cohesion', 'Cohesion', O.coh[0], O.coh[1], function (x) { return String(x); }, 'average across teams', O.refs.coh) : '') +
      tile('warn', 'Lost to failed tasks', null, O.lost, E.money, 'leaked cash and work that walked away', O.refs.lost) + '</div>';
    body += '<div class="ob9-x"><b>' + ico(IC.door, 14) + ' Key people who left</b> ' + (O.exits.length ? '<ul>' + O.exits.map(function (x) { return '<li><b>' + esc(x.name) + '</b>, ' + esc(x.pos) + ', week ' + x.w + '. ' + esc(x.outside ? 'Resigned: ' + x.outside + '.' : x.why === 'contract' ? 'Contract ended.' : x.why === 'released' ? 'Let go.' : 'Resigned.') + ' ' + (x.top ? 'Top quarter by output. ' : '') + (x.only.length ? 'Only one holding ' + x.only.map(function (k) { return D.SKILL[k].en; }).join(', ') + '. ' : '') + (x.contact ? 'You had contact with them in the 4 weeks before' + (x.lastMet != null ? ' (last in week ' + x.lastMet + ')' : '') + '.' : 'No contact with you in the 4 weeks before.') + '</li>'; }).join('') + '</ul>' : '<span class="muted">' + (O.allExits ? 'None of the ' + O.allExits + ' who left was a key person.' : 'Nobody left.') + '</span>') + '</div>';
    UI.rp9P = { play: play, exits: null };
    if (O.market.length) body += '<div class="ob9-m"><span class="small muted">Outside your control:</span>' + O.market.map(function (m) { return '<span class="rp-chip">' + ico(IC.flag, 12) + ' W' + m.w + ' ' + esc(m.x) + '</span>'; }).join('') + '</div>';
    UI.rp9P.top = body;
    if (R.level !== 'none') {
      body += '<h4>Decision map</h4><p class="small muted">Weeks across, the six lenses down. One dot per decision: its size is what it moved directly, its colour who decided. Tap a dot for the decision.</p>' + whoLeg(R) + sizeLegend() + (R.map.ok ? '<div class="rp-map-wrap">' + U.mapSvg9(R) + '</div>' : '<div class="rp-need">' + ico(IC.info, 14) + ' Too few decisions to map yet.</div>');
      body += '<h4>Six lenses</h4><p class="small muted">Each lens reads what you did. A dial is a style, not a grade: both ends can win. Tap a number for the decisions behind it.</p><div class="rp9-lenses">' + R.lenses.map(function (L) {
        return '<section class="rp9-lens' + (L.ok ? '' : ' wait') + '" data-l="' + L.id + '"><header>' + ico(IC[L.ic], 18) + '<b>' + esc(L.en) + '</b><span class="pill ' + (L.ok ? '' : 'unk') + '">' + esc(L.opp) + '</span></header>' + (L.ok ? lensBody(S, L) : '<div class="rp-need">' + ico(IC.info, 14) + ' Not enough yet: ' + esc(L.opp) + '.</div>') + '</section>';
      }).join('') + '</div>';
      var mm = R.moments;
      function momLi(m) { return '<li><span class="pill">W' + m.w + '</span><div><b>' + h.rich(m.x) + '</b><small>' + esc(m.knew) + '</small><small>' + esc(m.next) + '</small></div></li>'; }
      body += '<h4>Biggest swings, up and down</h4><div class="grid g2 rp9-mom"><div><h5>' + ico(IC.momUp, 14) + ' Up</h5>' + (mm.up.length ? '<ul>' + mm.up.map(momLi).join('') + '</ul>' : '<p class="muted small">None yet.</p>') + '</div><div><h5>' + ico(IC.momDown, 14) + ' Down</h5>' + (mm.down.length ? '<ul>' + mm.down.map(momLi).join('') + '</ul>' : '<p class="muted small">None yet.</p>') + '</div></div>';
      body += '<h4>' + ico(IC.hands9, 14) + ' Hands-off weeks</h4>' + (R.hands.length ? '<ul class="rp9-hands">' + R.hands.map(function (x) { return '<li><span class="pill">W' + x.w + '</span><b>' + esc(x.kind) + '</b><span>' + (x.cash != null ? 'cash ' + (x.cash >= 0 ? '+' : '-') + E.money(Math.abs(x.cash)) + '. ' : '') + esc(x.moved.join('. ') || 'Nothing else moved that you were told about.') + '</span></li>'; }).join('') + '</ul>' : '<p class="small muted">None: every week had a decision or a block of yours.</p>');
    }
    body += '<details class="rp9-method"><summary>' + ico(IC.method9, 14) + ' How this report reads the game</summary><p>Facts from the game records only: counts as "X of Y", what came next, and one or two lines written from those facts. No score, no grade, nothing about what another route would have done. Numbers your heads have not reported stay hidden until the game ends.</p>' +
      '<table class="tbl"><thead><tr><th>Lens</th><th>Decisions on this row</th></tr></thead><tbody>' + R.lensTable.map(function (x) { return '<tr><td>' + ico(IC[lensOf(x.id).ic], 13) + ' ' + esc(x.en) + '</td><td>' + esc(x.kinds.join(', ')) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<p class="small">Each lens shows once the game has created enough for it: 4 weeks (Time & Energy), 10 items that could be handed on (Delegation), 4 warnings (Diagnosis), 8 weeks and 2 promotion or recognition requests (Developing People), 4 weeks and 2 relationship incidents (Relationships), 4 process events (Fair Process).</p><p class="small">' + esc(E.EFF9_NOTE) + '</p></details>';
    return '<div class="card rp-card rp9" id="the-report">' + head + body + '</div>';
  };
  U.reportCard8 = U.reportCard9;
  U.h9 = { numBtn: numBtn, rk: rk, dialHtml: dialHtml, lensBody: lensBody, vw: vw, lensOf: lensOf };

  /* ---------- B5: the PDF: cover with the outcome band, the map by lens, six lens cards, key moments, method, every decision; numbers link to the appendix ---------- */
  U.reportPdf9 = function (S, jsPDF) {
    var R = E.report9(S), doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), PW = 297, PH = 210, mx = 16, page = 1, latin = U.latin8;
    var INK = '#172629', INK2 = '#496366', INK3 = '#879899', RULE = '#D4DCDB', PAPER = '#F1F4F3', GOLD = '#D1BB71', LINK = '#2563B0';
    function rgb(h0) { h0 = h0.replace('#', ''); return [parseInt(h0.slice(0, 2), 16), parseInt(h0.slice(2, 4), 16), parseInt(h0.slice(4, 6), 16)]; }
    function fill(c) { var a = rgb(c); doc.setFillColor(a[0], a[1], a[2]); }
    function stroke(c) { var a = rgb(c); doc.setDrawColor(a[0], a[1], a[2]); }
    function ink(c) { var a = rgb(c); doc.setTextColor(a[0], a[1], a[2]); }
    function txt(s, x, y, o) { o = o || {}; doc.setFont('helvetica', o.b ? 'bold' : o.i ? 'italic' : 'normal'); doc.setFontSize(o.size || 10); ink(o.c || INK); doc.text(latin(s), x, y, { align: o.align || 'left', maxWidth: o.w || undefined }); }
    function wrap(s, w, size, b) { doc.setFont('helvetica', b ? 'bold' : 'normal'); doc.setFontSize(size || 10); return doc.splitTextToSize(latin(s), w); }
    function box(x, y, w, h, c, r) { fill(c); doc.roundedRect(x, y, w, h, r || 2.5, r || 2.5, 'F'); }
    function frame(x, y, w, h) { stroke(RULE); doc.setLineWidth(.3); doc.roundedRect(x, y, w, h, 2.5, 2.5, 'S'); }
    function foot() {
      stroke(RULE); doc.setLineWidth(.2); doc.line(mx, PH - 12, PW - mx, PH - 12);
      txt('People Ops decision report - ' + D.COMPANY.en + ' - ' + R.mode, mx, PH - 7, { size: 7.5, c: INK3 });
      txt('Facts from the game records: what you did and what came next. Not a rating of the player.', PW - mx - 12, PH - 7, { size: 7.5, c: INK3, align: 'right' });
      txt(String(page), PW - mx, PH - 7, { size: 7.5, c: INK2, align: 'right' });
    }
    function head(title, sub) { fill(GOLD); doc.rect(mx, 14, 3, 11, 'F'); txt(title, mx + 7, 21.5, { b: 1, size: 20 }); if (sub) txt(sub, mx + 7, 28, { size: 9.5, c: INK2 }); }
    function next(title, sub) { foot(); doc.addPage(); page++; head(title, sub); }
    function money(v) { return latin(E.money(v)); }
    function twid(s, size) { doc.setFont('helvetica', 'normal'); doc.setFontSize(size); return doc.getTextWidth(latin(s)); }
    /* the appendix is laid out first, so every number can link to the page its decisions are on */
    var full = R.level !== 'none', J = R.journal, MAIN = full ? 7 : 2, rowsPP = [], perPage = [], y0 = 40, cur = [], used = 0, lim = PH - 18 - y0 - 6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
    J.forEach(function (j, i) { var ls = doc.splitTextToSize(latin(j.x), 150), hh = ls.length * 3.8 + 1.6; if (used + hh > lim && cur.length) { perPage.push(cur); cur = []; used = 0; } cur.push({ j: j, ls: ls, hh: hh, i: i + 1 }); used += hh; });
    if (cur.length || !perPage.length) perPage.push(cur);
    var pageOfN = {}; perPage.forEach(function (rows, k) { rows.forEach(function (r) { pageOfN[r.j.n] = MAIN + 1 + k; }); });
    var APP = MAIN + 1;
    function refPage(refs) { var p = null; (refs || []).forEach(function (r) { if (p == null && r.n != null && pageOfN[r.n]) p = pageOfN[r.n]; }); return p || (refs && refs.length ? APP : null); }
    function linkTo(p, x, y, w, h) { if (p) doc.link(x, y, w, h, { pageNumber: p }); }

    /* 1. cover: who, what counted, how it was played, and the outcome band */
    fill(INK); doc.rect(0, 0, PW, 58, 'F');
    txt('PEOPLE OPS', mx, 17, { size: 9, c: GOLD, b: 1 });
    txt('Decision report', mx, 32, { size: 28, b: 1, c: '#FFFFFF' });
    txt(D.COMPANY.en + '  -  ' + R.mode + '  -  ' + R.weeks + ' week' + (R.weeks === 1 ? '' : 's') + ' played  -  ' + U.mins8(R.realMs) + ' of real time', mx, 42, { size: 11, c: '#DCE4E2' });
    var now = new Date(), dstr = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2), P = R.play;
    txt('Made ' + dstr + '  -  weeks auto-run: ' + P.auto + (P.firstAuto ? ' (from week ' + P.firstAuto + ')' : '') + '  -  actions on people: ' + P.pplActs + (R.cut && R.cut.why === 'clock' ? '  -  the clock ran out in week ' + R.cut.week + '; the report stops there' : '') + (R.opens ? '  -  page reopened ' + R.opens + ' time' + (R.opens === 1 ? '' : 's') : ''), mx, 50, { size: 9, c: '#AFC0BD' });
    var Lv = U.LVL8[R.level], lc = { none: '#879899', early: '#C47F0A', full: '#2E8B57' }[R.level];
    box(mx, 64, PW - 2 * mx, 13, PAPER); fill(lc); doc.roundedRect(mx + 4, 67.5, 34, 6, 3, 3, 'F'); txt(Lv[0].toUpperCase(), mx + 21, 71.6, { size: 7.5, b: 1, c: '#FFFFFF', align: 'center' });
    txt((R.level === 'none' ? 'Not enough play to read yet: the lenses start from week 5.' : U.levelNote8(R)) + (R.final ? '' : ' Figures your heads have not reported stay hidden until the game ends.'), mx + 43, 72, { size: 9.5, c: INK2, w: PW - 2 * mx - 48 });
    var O = R.outcome, tiles = [[O.obj.en || 'Objective', Math.round(O.obj.start * 100) + '%', Math.round(O.obj.end * 100) + '%', O.obj.met ? 'met' : 'start to now'], ['Cash', money(O.cash[0]), money(O.cash[1]), 'start to now'], ['Profit, 4 weeks', money(O.profit[0]), money(O.profit[1]), 'first 4 weeks to last 4']];
    if (O.coh) tiles.push(['Cohesion', String(O.coh[0]), String(O.coh[1]), 'average across teams']);
    tiles.push(['Lost to failed tasks', null, money(O.lost), 'leaked cash and lost work']);
    var tw = (PW - 2 * mx - (tiles.length - 1) * 5) / tiles.length;
    tiles.forEach(function (t, i) {
      var x = mx + i * (tw + 5), y = 84; box(x, y, tw, 34, '#FFFFFF'); frame(x, y, tw, 34); fill(i === 0 ? GOLD : INK2); doc.rect(x, y, tw, 1.4, 'F');
      txt(t[0], x + 4, y + 7.5, { size: 8.5, c: INK2, w: tw - 8 }); txt(t[3], x + 4, y + 11.5, { size: 7, c: INK3, w: tw - 8 });
      if (t[1] != null) { txt(t[1], x + 4, y + 20, { size: 10.5, c: INK2 }); txt('to', x + 4, y + 24.5, { size: 7.5, c: INK3 }); txt(t[2], x + 4, y + 30.5, { size: 13, b: 1 }); }
      else txt(t[2], x + 4, y + 26, { size: 15, b: 1 });
    });
    var yy = 128; txt('Key people who left', mx, yy, { b: 1, size: 11 }); yy += 6;
    if (!O.exits.length) { txt(O.allExits ? 'None of the ' + O.allExits + ' who left was a key person.' : 'Nobody left.', mx, yy, { size: 9.5, c: INK2 }); yy += 6; }
    O.exits.slice(0, 4).forEach(function (x) { var s = x.name + ', ' + x.pos + ', week ' + x.w + '. ' + (x.outside ? 'Resigned: ' + x.outside + '. ' : x.why === 'contract' ? 'Contract ended. ' : x.why === 'released' ? 'Let go. ' : 'Resigned. ') + (x.top ? 'Top quarter by output. ' : '') + (x.only.length ? 'Only one holding ' + x.only.map(function (k) { return D.SKILL[k].en; }).join(', ') + '. ' : '') + (x.contact ? 'Contact with you in the 4 weeks before.' : 'No contact with you in the 4 weeks before.'); wrap(s, PW - 2 * mx - 6, 9).forEach(function (l, k) { txt((k ? '   ' : '-  ') + l, mx, yy, { size: 9 }); yy += 4.6; }); yy += 1; });
    if (O.market.length) { yy += 2; txt('Outside your control', mx, yy, { b: 1, size: 11 }); yy += 6; wrap(O.market.map(function (m) { return 'W' + m.w + ' ' + m.x; }).join('   -   '), PW - 2 * mx, 9).slice(0, 4).forEach(function (l) { txt(l, mx, yy, { size: 9, c: INK2 }); yy += 4.6; }); }
    if (full) { yy = Math.min(yy + 4, PH - 52); txt('In short', mx, yy, { b: 1, size: 11 }); yy += 5.5; R.lenses.forEach(function (L) { if (!L.ok) return; txt(L.en + ':', mx, yy, { size: 8.5, b: 1 }); txt(L.note, mx + 46, yy, { size: 8.5, c: INK2, w: PW - 2 * mx - 46 }); yy += 4.3; }); }
    txt('Every decision is listed from page ' + APP + '. Blue page numbers in this report link to it.', mx, PH - 17, { size: 8.5, c: LINK });
    linkTo(APP, mx, PH - 20, 110, 5);

    if (full) {
      /* 2. the decision map: lenses down, weeks across */
      next('Decision map', 'Weeks across, the six lenses down. One dot per decision: size is what it moved directly, colour is who decided.');
      var M = R.map, W = Math.max(1, M.weeks), lx = mx + 52, top = 46, gw = PW - mx - lx, cw = gw / W, rh = 18, SZ = [0, 1.1, 1.8, 2.7];
      var c = M.counts;
      [['You', U.WHO8.you.c, 'f', c.you - c.up], ['Passed up to you', U.WHO8.up.c, 'r', c.up], ['Your heads', U.WHO8.head.c, 'h', c.heads]].forEach(function (lg, i) {
        var x = mx + 7 + i * 50, y = 37; fill(lg[2] === 'h' ? '#FFFFFF' : lg[1]); stroke(lg[2] === 'r' ? INK : lg[1]); doc.setLineWidth(lg[2] === 'h' ? .7 : lg[2] === 'r' ? .5 : .1); doc.circle(x, y - 1.2, 1.8, lg[2] === 'h' ? 'S' : 'FD'); txt(lg[0] + '  ' + lg[3], x + 4, y, { size: 9, c: INK2 });
      });
      [[1, 'Small'], [2, 'Medium'], [3, 'Large']].forEach(function (z, i) { var x = mx + 165 + i * 24; fill(INK3); doc.circle(x, 35.8, SZ[z[0]], 'F'); txt(z[1], x + 4, 37, { size: 8.5, c: INK2 }); });
      for (var i = 0; i < W; i++) { if (i % 2 === 0) { fill(PAPER); doc.rect(lx + i * cw, top, cw, 6 * rh, 'F'); } if (cw >= 7 || i % Math.ceil(7 / cw) === 0) txt((cw >= 12 ? 'W' : '') + (i + 1), lx + i * cw + cw / 2, top - 2, { size: 7, c: INK2, align: 'center' }); }
      E.LENS9.forEach(function (L, r) {
        var y = top + r * rh; txt(L.en, lx - 3, y + rh / 2 + 1.3, { size: 9, c: INK2, align: 'right' }); stroke(RULE); doc.setLineWidth(.2); doc.line(lx, y + rh, PW - mx, y + rh);
        for (var wk = 1; wk <= W; wk++) {
          var cell = M.dots.filter(function (d) { return d.l === L.id && d.w === wk; }).sort(function (a, b) { return b.size - a.size; }); if (!cell.length) continue;
          var sp = 3.4, per = Math.max(1, Math.floor((cw - 1) / sp)), rows = Math.max(1, Math.floor((rh - 1) / sp)), cap = per * rows, shown = cell.slice(0, cap), nc = Math.min(per, shown.length), nr = Math.ceil(shown.length / per);
          shown.forEach(function (d, j) {
            var cx = lx + (wk - 1) * cw + cw / 2 + (j % per - (nc - 1) / 2) * sp, cy = y + rh / 2 + (Math.floor(j / per) - (nr - 1) / 2) * sp, rr = shown.length > 1 ? Math.min(1.55, SZ[d.size]) : SZ[d.size];
            var col = U.WHO8[d.who].c; if (d.who === 'head') { fill('#FFFFFF'); stroke(col); doc.setLineWidth(.5); doc.circle(cx, cy, rr, 'FD'); } else { fill(col); stroke(d.who === 'up' ? INK : '#FFFFFF'); doc.setLineWidth(d.who === 'up' ? .45 : .15); doc.circle(cx, cy, rr, 'FD'); }
            if (d.n != null && pageOfN[d.n]) linkTo(pageOfN[d.n], cx - rr, cy - rr, rr * 2, rr * 2);
          });
          if (cell.length > cap) txt('+' + (cell.length - cap), lx + wk * cw - .5, y + rh - 1, { size: 6, c: INK2, align: 'right' });
        }
      });
      txt(latin(E.EFF9_NOTE) + ' Hollow dots: decided by a head. Each dot links to its line in the appendix.', mx, top + 6 * rh + 8, { size: 8.5, c: INK3, w: PW - 2 * mx });
      /* 3 to 5. six lens cards, two to a page */
      var LW = (PW - 2 * mx - 8) / 2;
      function dial(d, x, y, w) {
        var tot = d.ln + d.rn; txt(d.l, x, y, { size: 9, b: 1 }); txt(d.r, x + w, y, { size: 9, b: 1, align: 'right' });
        fill('#E5EBEA'); doc.roundedRect(x, y + 2.5, w, 2.6, 1.3, 1.3, 'F');
        if (tot) { fill(INK); doc.rect(x + w * d.rn / tot - .6, y + 1.3, 1.2, 5, 'F'); } else txt('Nothing to place yet', x + w / 2, y + 9.5, { size: 7.5, c: INK3, align: 'center' });
        txt(String(d.ln), x, y + 12, { size: 13, b: 1 }); txt(String(d.rn), x + w, y + 12, { size: 13, b: 1, align: 'right' });
        wrap(d.lsub, w / 2 - 4, 7.5).slice(0, 2).forEach(function (l, k) { txt(l, x, y + 16 + k * 3.3, { size: 7.5, c: INK3 }); });
        wrap(d.rsub, w / 2 - 4, 7.5).slice(0, 2).forEach(function (l, k) { txt(l, x + w, y + 16 + k * 3.3, { size: 7.5, c: INK3, align: 'right' }); });
        var pl = refPage(d.lrefs), pr = refPage(d.rrefs); if (pl) { txt('p.' + pl, x + 12, y + 12, { size: 7.5, c: LINK }); linkTo(pl, x, y + 7.5, 22, 6); } if (pr) { txt('p.' + pr, x + w - 12, y + 12, { size: 7.5, c: LINK, align: 'right' }); linkTo(pr, x + w - 22, y + 7.5, 22, 6); }
        return y + 24;
      }
      function lensCard(L, x, y) {
        var w = LW, yy2 = y + 8, inner = w - 10;
        box(x, y, w, PH - 18 - y - 4, '#FFFFFF'); frame(x, y, w, PH - 18 - y - 4);
        txt(L.en, x + 5, yy2, { b: 1, size: 13 }); txt(L.opp, x + w - 5, yy2, { size: 7.5, c: INK3, align: 'right', w: 70 }); yy2 += 7;
        if (!L.ok) { txt('Not enough yet: ' + L.opp + '.', x + 5, yy2 + 4, { size: 9.5, c: INK3 }); return; }
        if (L.dial) yy2 = dial(L.dial, x + 5, yy2, inner);
        if (L.id === 'time' && L.weeks.length) {
          var n = L.weeks.length, slot = inner / n, bw = Math.max(1.2, slot - Math.min(2, slot * .3)), hgt = 22;
          L.weeks.forEach(function (o, i) { var bx = x + 5 + i * slot, by = yy2 + hgt; U.TMIX9.forEach(function (k) { var v = o.v[k[0]] || 0; if (!v) return; var hh2 = v / 20 * hgt; by -= hh2; fill(k[2]); doc.rect(bx, by + .2, bw, Math.max(0, hh2 - .4), 'F'); }); if (slot >= 5 || i % Math.ceil(5 / slot) === 0) txt(String(o.w), bx + bw / 2, yy2 + hgt + 3.5, { size: 6.5, c: INK2, align: 'center' }); });
          yy2 += hgt + 6; var lx2 = x + 5; U.TMIX9.forEach(function (k) { var lw = twid(k[1], 7) + 4; if (lx2 + lw > x + w - 4) { lx2 = x + 5; yy2 += 3.8; } fill(k[2]); doc.rect(lx2, yy2 - 2.2, 2.4, 2.4, 'F'); txt(k[1], lx2 + 3.4, yy2, { size: 7, c: INK2 }); lx2 += lw + 2; }); yy2 += 5;
        }
        if (L.id === 'deleg' && L.reach.length) { var mr = Math.max.apply(null, L.reach.map(function (q) { return q.v; }).concat([1])), sl = Math.min(8, inner / L.reach.length); txt('Items that reached you, by week', x + 5, yy2, { size: 7.5, c: INK3 }); L.reach.forEach(function (q, i) { var bh = Math.max(.4, q.v / mr * 10); fill(INK2); doc.rect(x + 5 + i * sl, yy2 + 12 - bh, sl - 1, bh, 'F'); }); yy2 += 16; }
        if (L.id === 'judge') {
          var tot = 0; L.outs.forEach(function (o) { tot += o.n; }); txt('Warning outcomes: ' + L.nWarn + (L.open ? ', ' + L.open + ' still open' : ''), x + 5, yy2, { size: 7.5, c: INK3 }); yy2 += 2;
          var bx2 = x + 5; L.outs.forEach(function (o) { if (!o.n || !tot) return; var ww = inner * o.n / tot; fill(U.WOUT9C[o.id]); doc.rect(bx2, yy2, Math.max(.3, ww - .5), 4, 'F'); bx2 += ww; }); if (!tot) { fill('#E5EBEA'); doc.rect(x + 5, yy2, inner, 4, 'F'); } yy2 += 8;
          var cx2 = x + 5; L.outs.forEach(function (o) { var s = o.en + ' ' + o.n, lw = twid(s, 7) + 4; if (cx2 + lw > x + w - 4) { cx2 = x + 5; yy2 += 3.8; } fill(U.WOUT9C[o.id]); doc.rect(cx2, yy2 - 2.2, 2.4, 2.4, 'F'); txt(s, cx2 + 3.4, yy2, { size: 7, c: INK2 }); var p2 = refPage(o.refs); if (p2) linkTo(p2, cx2, yy2 - 3, lw, 4); cx2 += lw + 2; }); yy2 += 5;
        }
        if (L.id === 'rel') {
          var B = L.bars; [['Results-oriented', B.res], ['People-oriented', B.ppl]].forEach(function (q, i) { var bx3 = x + 5 + i * (inner / 2 + 2), bw3 = inner / 2 - 4; txt(q[0], bx3, yy2, { size: 8.5, b: 1 });
            [['Blocks', q[1].n, B.acts], ['Focus ticks', q[1].f, B.ticks]].forEach(function (z, k) { var yb = yy2 + 3.5 + k * 5; txt(z[0], bx3, yb + 2.2, { size: 7, c: INK2 }); fill('#E5EBEA'); doc.rect(bx3 + 18, yb, bw3 - 34, 2.6, 'F'); fill(INK2); doc.rect(bx3 + 18, yb, (bw3 - 34) * (z[2] ? z[1] / z[2] : 0), 2.6, 'F'); txt(z[1] + ' of ' + z[2], bx3 + bw3, yb + 2.2, { size: 7, c: INK2, align: 'right' }); }); });
          yy2 += 15; txt('Focus ticked, week by week: ' + L.strip.map(function (q) { return 'W' + q.w + ' ' + (q.f.length ? q.f.map(function (f) { return D.FOCUS_NAME[f] || f; }).join('+') : '-'); }).join(', '), x + 5, yy2, { size: 7, c: INK2, w: inner }); yy2 += wrap('Focus ticked, week by week: ' + L.strip.map(function (q) { return 'W' + q.w + ' ' + (q.f.length ? q.f.map(function (f) { return D.FOCUS_NAME[f] || f; }).join('+') : '-'); }).join(', '), inner, 7).length * 3.2 + 2;
        }
        if (L.id === 'fair') {
          var ST = { never: 'never opened', seen: 'opened, left off', on: 'turned on' }; txt('Policies that start off:', x + 5, yy2, { size: 7.5, c: INK3 }); yy2 += 3.6;
          wrap(L.pols.map(function (p) { return p.en + ': ' + ST[p.st] + (p.st === 'on' ? ' (week ' + p.w + ')' : '') + (p.prob ? ' - ' + p.prob : ''); }).join('; ') + '.', inner, 7).slice(0, 6).forEach(function (l) { txt(l, x + 5, yy2, { size: 7, c: INK2 }); yy2 += 3.2; }); yy2 += 2;
        }
        L.facts.forEach(function (f) {
          var p3 = refPage(f.refs), ls = wrap(f.t, inner - (p3 ? 12 : 4), 8.5); if (yy2 + ls.length * 3.8 > PH - 30) return;
          fill(GOLD); doc.circle(x + 6, yy2 - 1.1, .8, 'F'); ls.forEach(function (l, k) { txt(l, x + 9, yy2 + k * 3.8, { size: 8.5 }); });
          if (p3) { txt('p.' + p3, x + w - 5, yy2, { size: 7.5, c: LINK, align: 'right' }); linkTo(p3, x + 5, yy2 - 3, inner, ls.length * 3.8 + 1); }
          yy2 += ls.length * 3.8 + 1.8;
        });
        wrap(L.note, inner, 8.5).slice(0, 3).forEach(function (l) { txt(l, x + 5, yy2 + 1, { size: 8.5, c: INK2, i: 1 }); yy2 += 3.8; });
      }
      for (var pi = 0; pi < 3; pi++) {
        var a = R.lenses[pi * 2], b = R.lenses[pi * 2 + 1];
        next('Six lenses (' + (pi + 1) + ' of 3)', 'Each lens reads what you did. A dial is a style, not a grade: both ends can win. Counts sit under each end.');
        lensCard(a, mx, 36); lensCard(b, mx + LW + 8, 36);
      }
      /* 6. key moments and hands-off weeks */
      next('Biggest swings, up and down', 'Ranked by what each decision moved directly. What you knew, what you did, what came next.');
      var colW = (PW - 2 * mx - 10) / 2, my = 40;
      [['Up', R.moments.up], ['Down', R.moments.down]].forEach(function (col, ci) {
        var x = mx + ci * (colW + 10), y = my; txt(col[0], x, y, { b: 1, size: 11 }); y += 6;
        if (!col[1].length) txt('None yet.', x, y, { size: 9, c: INK3 });
        col[1].forEach(function (m) { var ls = wrap('W' + m.w + '  ' + m.x, colW, 9, 1).slice(0, 3); ls.forEach(function (l, k) { txt(l, x, y + k * 4.2, { size: 9, b: 1 }); }); y += ls.length * 4.2; wrap(m.knew + ' ' + m.next, colW, 8.5).slice(0, 3).forEach(function (l) { txt(l, x, y, { size: 8.5, c: INK2 }); y += 3.9; }); var p4 = pageOfN[m.n]; if (p4) { txt('p.' + p4, x + colW, y - 3.9, { size: 7.5, c: LINK, align: 'right' }); linkTo(p4, x + colW - 12, y - 7, 12, 4.5); } y += 3; });
      });
      var hy = 120; txt('Hands-off weeks', mx, hy, { b: 1, size: 11 }); txt('Weeks you auto-ran, or ran with no decision and no block of your own, and what moved in them.', mx + 36, hy, { size: 8.5, c: INK3 }); hy += 6;
      if (!R.hands.length) txt('None: every week had a decision or a block of yours.', mx, hy, { size: 9, c: INK2 });
      R.hands.forEach(function (x) { if (hy > PH - 20) return; var s = 'W' + x.w + '  ' + x.kind + ':  ' + (x.cash != null ? 'cash ' + (x.cash >= 0 ? '+' : '-') + latin(E.money(Math.abs(x.cash))) + '. ' : '') + (x.moved.join('. ') || 'Nothing else moved that you were told about.'); wrap(s, PW - 2 * mx, 8.5).slice(0, 2).forEach(function (l) { txt(l, mx, hy, { size: 8.5 }); hy += 3.9; }); hy += 1; });
    }
    /* method: how the report reads the game */
    next('How this report reads the game', 'Facts from the game records only. No score, no grade, nothing about what another route would have done.');
    var ty = 40; txt('Each kind of decision sits on one lens', mx, ty, { b: 1, size: 10.5 }); ty += 5;
    R.lensTable.forEach(function (x) { var ls = wrap(x.kinds.join(', '), PW - 2 * mx - 52, 8); txt(x.en, mx, ty, { size: 8.5, b: 1 }); ls.forEach(function (l, k) { txt(l, mx + 52, ty + k * 3.6, { size: 8, c: INK2 }); }); ty += Math.max(1, ls.length) * 3.6 + 1.6; });
    ty += 3; txt('Blocks that serve the objective and the focus', mx, ty, { b: 1, size: 10.5 }); ty += 5;
    var tie = Object.keys(E.TIE9).map(function (k) { var nm = k.indexOf('own:') === 0 ? (D.CEO_TASKS.filter(function (c) { return 'own:' + c.id === k; })[0] || {}).name : ({ one: '1:1', coffee: 'Coffee chat', walk: 'Walk the floor', recog: 'Recognition', coach: 'Coaching', review: 'Performance review', promo: 'Promotion review', probation: 'Probation review', interview: 'Interview', pay: 'Pay talk', retain: 'Retention talk', mediate: 'Mediation', grieve: 'Complaint', union: 'Union talks', townhall: 'Town hall', embed: 'Write into policy', fix: 'Put a problem right', diag: 'Dig in', paycheck: 'Payroll check', visit: 'Branch visit', rollout: 'Branch roll-out', prep: 'Event prep' }[k] || k);
      return nm + ': ' + E.TIE9[k][0].map(function (o) { return (D.OBJECTIVE[o] || {}).en || o; }).join('/') + ' | ' + E.TIE9[k][1].map(function (f) { return D.FOCUS_NAME[f] || f; }).join('/'); });
    wrap(tie.join(';  '), PW - 2 * mx, 7.5).slice(0, 12).forEach(function (l) { txt(l, mx, ty, { size: 7.5, c: INK2 }); ty += 3.4; });
    ty += 3; txt('When each lens shows', mx, ty, { b: 1, size: 10.5 }); ty += 5;
    wrap('Analysis levels: weeks 1 to 4 not enough play to read; weeks 5 to 11 an early read; week 12 the full report. Each lens also needs its own opportunities, counted from what the game created: 4 weeks (Time & Energy); 10 items that could be handed on (Delegation & Leverage); 4 warnings (Diagnosis & Judgment); 8 weeks and 2 promotion or recognition requests (Developing People); 4 weeks and 2 relationship incidents (Relationships & Culture); 4 process events (Fair Process & Risk). ' + E.EFF9_NOTE + ' A warning is checked when there was a 1:1, coffee chat, walk, skip-level chat or meeting report on that person or team in the 4 weeks before the action; with no action in 3 weeks, or once it escalates, it counts as no response.', PW - 2 * mx, 8.5).forEach(function (l) { txt(l, mx, ty, { size: 8.5, c: INK2 }); ty += 3.9; });
    /* appendix: every decision, numbered; the numbers in the report land here */
    perPage.forEach(function (rows, k) {
      next('Every decision' + (perPage.length > 1 ? ' (' + (k + 1) + ' of ' + perPage.length + ')' : ''), 'From the game records. Lens: where the decision sits. Size: what it moved directly. Seconds: time on screen, idle time included.');
      var yy3 = y0; [['#', 0], ['Week', 9], ['Lens', 23], ['Decision', 60], ['By', 214], ['Size', 230], ['Seconds', 246]].forEach(function (cc) { txt(cc[0], mx + cc[1], yy3, { size: 8, b: 1, c: INK2 }); }); stroke(RULE); doc.line(mx, yy3 + 1.6, PW - mx, yy3 + 1.6); yy3 += 6;
      if (!rows.length) txt('No decisions yet.', mx, yy3 + 2, { c: INK3 });
      rows.forEach(function (r) {
        var j = r.j; txt(String(r.i), mx, yy3, { size: 8, c: INK3 }); txt('W' + j.w + ' ' + D.DAYS[j.d], mx + 9, yy3, { size: 8, c: INK2 }); txt((E.LENS9_OF[j.l] || {}).en || '', mx + 23, yy3, { size: 7.5, c: INK2, w: 36 });
        r.ls.forEach(function (l, q) { txt(l, mx + 60, yy3 + q * 3.8, { size: 8 }); });
        txt(j.who, mx + 214, yy3, { size: 8, c: j.who === 'you' ? INK2 : U.WHO8.up.c }); txt(['', 'small', 'medium', 'large'][j.size] || '', mx + 230, yy3, { size: 8, c: INK2 }); txt(j.tk == null ? '' : String(j.tk), mx + 246, yy3, { size: 8, c: INK2 });
        yy3 += r.hh;
      });
    });
    foot();
    return doc;
  };
  U.reportPdf8 = U.reportPdf9;

  /*V9-UI*/
})();
