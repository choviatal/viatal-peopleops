/* People Ops v0.10 - screens, part 11c: the comment fixes, icons and names. Loaded last. */
(function () {
  'use strict';
  var D = window.PO_DATA, E = window.PO, U = window.PO_UI, UI = U.UI, IC = U.IC, h = U.h;
  var esc = h.esc, baht = h.baht, ico = h.ico, dlg = h.dlg, toast = h.toast, save = h.save, rich = h.rich;
  function render() { U.render(); }
  function first(n) { return String(n).split(' ')[0]; }
    /* ---------- Task 8: fixes on the Dashboard and the warning card (8, 9, 10, 11, 13) ---------- */
  U.skillsBtn10 = function () { return '<button class="mini10" data-act="skills10" data-tip="Open the list by skill" aria-label="Open the list of skill gaps">List</button>'; };
  U.compTip10 = function () { return h.infoBtn('compliance10', 'Compliance risk, 0 to 100. Compliance tasks that land push it down. Tasks that fail push it up, and it creeps up a little every week by itself. Above 60, inspections go badly. Above 78, each week carries a 1 in 4 chance of a ' + h.full(120000) + ' penalty.'); };
  /* skill gaps by skill: the same rule as the tile (a doer below what the task needs); a level reads ? until the person has been seen */
  U.skillGaps10 = function (S) {
    var by = {}, out = [];
    S.order.forEach(function (id) {
      var q = S.pos[id], hd = E.holder(S, id); if (id === 'ceo' || !hd || !E.working(hd)) return;
      q.tasks.forEach(function (t) {
        var d = E.doerOf(S, q, t), req = t.req + (t.skill === 'dig' ? S.digitalBar : 0); if (!d || E.sk(d, t.skill) >= req) return;
        var dq = E.posOf(S, d), g = by[t.skill]; if (!g) { g = by[t.skill] = { id: t.skill, en: D.SKILL[t.skill].en, rows: [], worst: 0 }; out.push(g); }
        g.rows.push({ pid: d.id, name: d.name, dept: dq ? dq.dept : q.dept, seat: q.title, task: t.name, has: E.sk(d, t.skill), req: req, seen: E.loadKnown(S, d), gap: req - E.sk(d, t.skill) });
      });
    });
    out.forEach(function (g) { g.rows.sort(function (a, b) { return (b.seen - a.seen) || (b.gap - a.gap) || (a.name < b.name ? -1 : 1); }); g.rows.forEach(function (r) { if (r.seen) g.worst = Math.max(g.worst, r.gap); }); });
    out.sort(function (a, b) { return (b.worst - a.worst) || (b.rows.length - a.rows.length) || (a.en < b.en ? -1 : 1); });
    return out;
  };
  U.dialogs.skills10 = function (S, d) {
    var G = U.skillGaps10(S), n = 0; G.forEach(function (g) { n += g.rows.length; });
    var body = G.length ? G.map(function (g) {
      var open = d.open === g.id;
      return '<div class="sk10"><button class="sk10-r" data-act="sk10Open" data-id="' + g.id + '" aria-expanded="' + open + '">' + ico(open ? IC.down : IC.next, 14) + '<b>' + esc(g.en) + '</b><span class="sk10-n">' + g.rows.length + ' gap' + (g.rows.length === 1 ? '' : 's') + '</span>' +
        (g.worst ? '<span class="pill bad">biggest: ' + g.worst + ' short</span>' : '<span class="pill">levels not seen</span>') + '</button>' +
        (open ? '<table class="tbl sk10-t"><thead><tr><th>Person</th><th>Team</th><th>Seat</th><th>Task</th><th class="num">Has</th><th class="num">Needs</th></tr></thead><tbody>' + g.rows.map(function (r) {
          var u = S.depts[r.dept] ? h.unit(r.dept) : null;
          return '<tr data-pid="' + r.pid + '"><td data-label="Person"><b>' + esc(r.name) + '</b></td><td data-label="Team">' + (u ? '<span><span class="grp-dot" style="display:inline-block;background:' + u.color + '"></span> ' + esc(u.en) + '</span>' : '') + '</td><td data-label="Seat">' + esc(r.seat) + '</td><td data-label="Task">' + esc(r.task) + '</td>' +
            '<td class="num" data-label="Has"' + (r.seen ? '' : ' data-tip="Not seen yet: a 1:1 or a walk shows it"') + '>' + (r.seen ? r.has : '?') + '</td><td class="num" data-label="Needs">' + r.req + '</td></tr>';
        }).join('') + '</tbody></table>' : '') + '</div>';
    }).join('') : '<div class="empty">No task needs more skill than its doer has.</div>';
    return dlg('Skills', n + ' gap' + (n === 1 ? '' : 's') + ', by skill, biggest first', body + '<p class="small muted">A level reads ? until you have seen the person: a 1:1 or a walk shows it.</p>', '', true);
  };
  U.ACT.skills10 = function () { var G = U.skillGaps10(U.state); UI.dlg = { type: 'skills10', open: G.length === 1 ? G[0].id : null }; E.look10(U.state, { k: 'page', id: 'skills', x: 'Opened the list of skill gaps', ms: 3000, subj: 'grow' }); render(); };
  U.ACT.sk10Open = function (d) { UI.dlg.open = UI.dlg.open === d.id ? null : d.id; render(); };
  var warnCard10 = U.warnCard9;
  U.warnCard9 = function (S, w) {   /* 13: which team a warning is about, small, under the text */
    var out = warnCard10.apply(this, arguments), sj = w.subj || {}, p = sj.pids && sj.pids[0] ? S.people[sj.pids[0]] : null, q = p ? E.posOf(S, p) : null;
    var dept = sj.dept && S.depts[sj.dept] ? sj.dept : q && S.depts[q.dept] ? q.dept : null, u = dept ? h.unit(dept) : null;
    if (!u) return out;
    return out.replace('</p><p class="small muted">The cause is not known yet', '</p><p class="small wteam10"><span class="grp-dot" style="display:inline-block;background:' + u.color + '"></span> ' + esc(u.en) + '</p><p class="small muted">The cause is not known yet');
  };

    /* ---------- Task 9 (15): the own-work line with no weekly need ---------- */
  U.ownFreeRows10 = function (S, own) {
    if (S.legacy9) return '';   /* the old company the early checks play has no networking rule */
    return (D.OWN_FREE10 || []).map(function (f) {
      var n = (own && own[f.id]) || 0, c = D.OWN_CHIP10[f.id];
      return '<div class="own-row v5 free10"><span class="on-n" data-tip="' + esc(f.why) + '"><b>' + esc(f.name) + '</b><span class="oplus">' +
        '<i class="c10-up' + (n >= 1 ? ' on good' : '') + '" data-tip="' + esc(f.buff + ' Your ' + D.SKILL[f.skill].en + ' raises the chance of a lead.') + '">▲ <b>1+</b> <span class="c10-t">' + esc(c.buff) + '</span></i>' +
        '<i class="c10-dn' + (n >= 3 ? ' on bad' : '') + '" data-tip="' + esc(f.risk) + '">▼ <b>3+</b> <span class="c10-t">' + esc(c.risk) + '</span></i></span></span>' +
        '<span class="mono" data-tip="Blocks planned this week. This line has no weekly need.">' + n + '<br><span class="small muted">no weekly need</span></span><span class="meter-gap"></span>' +
        '<button class="icon-btn sm add" data-act="book" data-t="own" data-task="' + f.id + '" data-tip="Add a block" aria-label="Add a block of ' + esc(f.name) + '">' + ico(IC.plus, 16) + '</button></div>';
    }).join('');
  };

    /* ---------- Task 11: one icon set with the HRIS (applied again here, after every file has added its own icons), and the menu glyphs ---------- */
  U.icons10();
  (function () {
    var P = window.PO_ICONS, T = { dashboard: 'home', calendar: 'calendar', org: 'org', directory: 'directory', roster: 'directory', recruit: 'hire', 'company-hub': 'company', results: 'reports' };
    U.TABS.forEach(function (t) { if (T[t.id]) t.icon = P.shared[T[t.id]]; });
    if (U.GROUPS9) { U.GROUPS9.people.icon = IC.people; U.GROUPS9.company.icon = IC.building; }
  })();

  /*V10-UI*/
})();
