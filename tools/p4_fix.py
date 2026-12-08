from patchlib import rep, done
rep('engine-week.js', "      if (b) { if (b.t !== 'cont') applyBlock(S, b, d * 4 + s); c.stress = clamp(c.stress + (b.t === 'relax' ? 0 : 1.5), 0, 100); }",
    "      if (b) {\n        if (b.t !== 'cont') {\n          /* v0.5: what you did each day, for the week-run view */\n          if (!S.dayLog || S.dayLog.w !== S.week) S.dayLog = { w: S.week, d: [[], [], [], [], []] };\n          S.dayLog.d[d].push({ t: b.t, l: E.describeBlock(S, b).label });\n          applyBlock(S, b, d * 4 + s);\n        }\n        c.stress = clamp(c.stress + (b.t === 'relax' ? 0 : 1.5), 0, 100);\n      }", tag='daylog')
rep('ui-v5.js', """      if (st === 'todo' && !evs && !ls.length) return '<div class="rp-day todo"><div class="rp-dh"><b>' + dn + '</b></div></div>';
      return '<div class="rp-day ' + st + '"><div class="rp-dh"><b>' + dn + '</b>' + evs + '</div>' + (ls.length ? '<ul class="rp-l">' + ls.map(rpLi).join('') + '</ul>' : st === 'done' ? '<div class="rp-none">Quiet day</div>' : '') + '</div>';""",
    """      var seen = {}, did = (S.dayLog && S.dayLog.w === wk ? S.dayLog.d[i] || [] : []).filter(function (x) { if (seen[x.l]) return false; seen[x.l] = 1; return true; });
      var blocks = did.length ? '<div class="rp-blocks">' + did.map(function (x) { return '<span class="' + (x.t === 'event' ? 'event' : '') + '">' + ico(IC[D.BLOCK_IC[x.t]] || IC.cal, 12) + esc(x.l) + '</span>'; }).join('') + '</div>' : '';
      if (st === 'todo' && !evs && !ls.length) return '<div class="rp-day todo"><div class="rp-dh"><b>' + dn + '</b></div></div>';
      return '<div class="rp-day ' + st + '"><div class="rp-dh"><b>' + dn + '</b>' + evs + '</div>' + blocks + (ls.length ? '<ul class="rp-l">' + ls.map(rpLi).join('') + '</ul>' : st === 'done' && !did.length ? '<div class="rp-none">Nothing booked</div>' : '') + '</div>';""", tag='rp blocks')
rep('ui-v5.js', "ico(IC.brief, 13) + esc(first(o.name)) + ' ' + (o.ok ? '✓' : '✗')", "ico(IC.brief, 13) + ({ strategy: 'Strategy', clients: 'Clients', bank: 'Bank', mgmt: 'Meeting' }[o.id] || esc(first(o.name))) + ' ' + (o.ok ? '✓' : '✗')", tag='own chip names')
rep('ui-v5.js', """ico(IC.buff, 12) + '+' + (ct.need + 1) + ' ' + esc(tx.buff) + '</i>""", """ico(IC.buff, 12) + '<b>' + (ct.need + 1) + '</b> ' + esc(tx.buff) + '</i>""", tag='buff chip')
rep('ui-v5.js', """ico(IC.warn, 12) + '+' + (ct.need + 2) + ' ' + esc(tx.risk.split(':')[0]) + '</i>""", """ico(IC.warn, 12) + '<b>' + (ct.need + 2) + '+</b> ' + esc(tx.risk.split(':')[0]) + '</i>""", tag='risk chip')
rep('ui-v5.js', "    function stat(label, val, sub, series, good, extra, k, state) {\n      return '<div class=\"stat' + (k ? ' foc'", "    function stat(label, val, sub, series, good, extra, k, state, wide) {\n      return '<div class=\"stat' + (wide ? ' wide' : '') + (k ? ' foc'", tag='stat wide')
rep('ui-v5.js', "col('cash'), true, '', 'cash', cashState) +", "col('cash'), true, '', 'cash', cashState, true) +", tag='cash wide')
rep('ui-v5.js', "col('head'), true, '', 'vacancies') +\n      stat('Cohesion'", "col('head'), true, '', 'vacancies', '', true) +\n      stat('Cohesion'", tag='people wide')
rep('ui-v5.js', "'productivity', okRate == null ? '' : okRate >= .93 ? 'good' : okRate >= .85 ? 'warn' : 'bad') +", "'productivity', okRate == null ? '' : okRate >= .93 ? 'good' : okRate >= .85 ? 'warn' : 'bad', true) +", tag='tasks wide')
done()
