"""v0.6 note 12: presets that fill the week in one go: 1:1 with every direct report (topic, repeat), a walk in every team, own work up to its minimum."""
from patchlib import rep, after, before, region, done

before('engine-v6.js', "  /*V6-RULES*/", r"""  /* ---------- Note 12: presets that fill the week in one go, spread across the days ---------- */
  function dayLoad(S, d) { var n = 0; for (var k = 0; k < 4; k++) if (S.cal[d * 4 + k]) n++; return n; }
  /* the emptiest day first; within a day the first free block, where the people involved are free if possible */
  function spreadPut(S, b) {
    var min = E.minIndex(S), map = E.slotMap(S, b);
    for (var pass = 0; pass < 2; pass++) {
      var best = -1, bestN = 99;
      for (var d = 0; d < 5; d++) {
        var n = dayLoad(S, d);
        for (var k = 0; k < 4; k++) { var i = d * 4 + k; if (i < min || S.cal[i] || map[i] !== (pass ? 'busy' : 'free') || E.canPlace(S, b, i).err) continue; if (n < bestN) { bestN = n; best = i; } break; }
      }
      if (best >= 0 && E.setBlock(S, best, b)) return best;
    }
    return -1;
  }
  E.PRESETS = {
    ones: { title: '1:1 with all your direct reports', short: '1:1 with all my team', ic: 'one' },
    walks: { title: 'Walk the floor in every team', short: 'Walk every team', ic: 'walk' },
    own: { title: 'Your own work at its minimum', short: 'Own work at minimum', ic: 'own' }
  };
  /* what a preset would book now, and who or what it leaves out (and why) */
  E.presetPlan = function (S, kind, opt) {
    opt = opt || {}; var out = [], skip = [];
    if (kind === 'ones') E.directReports(S).forEach(function (p) {
      if (!working(p)) { skip.push({ label: p.name, why: 'off this week' }); return; }
      if (S.cal.some(function (c) { return c && c.t === 'one' && c.pid === p.id; })) { skip.push({ label: p.name, why: 'already booked' }); return; }
      var b = { t: 'one', pid: p.id }; if (opt.topic) b.topic = copy(opt.topic); out.push({ b: b, label: p.name });
    });
    else if (kind === 'walks') E.unitOrder(S).forEach(function (d) {
      if (!S.depts[d]) return;
      if (S.cal.some(function (c) { return c && c.t === 'walk' && c.dept === d; })) { skip.push({ label: E.unit(S, d).en, why: 'already booked' }); return; }
      out.push({ b: { t: 'walk', dept: d }, label: E.unit(S, d).en });
    });
    else if (kind === 'own') { var have = E.ownPlanned(S); D.CEO_TASKS.forEach(function (ct) { for (var k = have[ct.id] || 0; k < ct.need; k++) out.push({ b: { t: 'own', task: ct.id }, label: ct.name }); if ((have[ct.id] || 0) >= ct.need) skip.push({ label: ct.name, why: 'already at ' + ct.need }); }); }
    return { items: out, skip: skip };
  };
  /* book it; with a repeat, each block repeats on its own (a weekly 1:1 becomes that person's series, with the topic) */
  E.applyPreset = function (S, kind, opt) {
    opt = opt || {};
    var plan = E.presetPlan(S, kind, opt), put = [], miss = [];
    plan.items.forEach(function (x) { var at = spreadPut(S, x.b); if (at >= 0) put.push(at); else miss.push(x.label); });
    if (opt.every) put.forEach(function (at) { E.addRepeat(S, at, opt.every); });
    return { ok: true, put: put, miss: miss, skip: plan.skip };
  };

""", tag='n12 rules')

rep('ui-cal.js', "      body = trail + (bl || evs ? '<h4>Waiting on you</h4><div class=\"pick-grid\">' + bl + evs + '</div>' : '') + grid;",
    "      body = trail + (bl || evs ? '<h4>Waiting on you</h4><div class=\"pick-grid\">' + bl + evs + '</div>' : '') + (P.i == null && U.presetsHtml ? U.presetsHtml(S) : '') + grid;", tag='presets in pick')

before('ui-v6.js', "  /*V6-UI*/", r"""  /* ---------- Note 12: presets, at the top of "Book your time" ---------- */
  var PRE_SUB = { ones: 'Topic and repeat for everyone', walks: 'One block per team', own: 'Up to what each task needs' };
  U.presetsHtml = function (S) {
    return '<h4>Presets</h4><div class="pick-grid presets">' + Object.keys(E.PRESETS).map(function (k) {
      var pr = E.PRESETS[k], n = E.presetPlan(S, k).items.length;
      return '<button class="pick preset" style="border-left-color:var(--gold)" data-act="presetOpen" data-k="' + k + '"' + (n ? '' : ' disabled') + '>' + ico(IC[pr.ic] || IC.cal, 17) + '<span>' + esc(pr.short) + '<small>' + (n ? n + ' block' + (n > 1 ? 's' : '') + ' · ' + PRE_SUB[k] : 'Nothing left to book') + '</small></span></button>';
    }).join('') + '</div>';
  };
  U.ACT.presetOpen = function (d) { UI.pick = { i: null, step: 'preset', preset: d.k, every: 0, topic: null, k: null }; UI.dlg = { type: 'pick' }; render(); };
  U.ACT.presetEvery = function (d) { UI.pick.every = d.v === '0' ? 0 : +d.v; render(); };
  U.ACT.presetTopic = function (d) { UI.pick.topic = d.v ? { k: 'dash', v: d.v, label: d.label } : null; render(); };
  U.ACT.presetBook = function () {
    var S = U.state, P = UI.pick, r = E.applyPreset(S, P.preset, { every: P.every, topic: P.topic });
    toast('Booked ' + r.put.length + (r.miss.length ? '. No room for: ' + r.miss.join(', ') : '') + (P.every ? '. Repeats ' + E.EVERY[P.every].toLowerCase() + '.' : '.'));
    UI.pick = null; UI.dlg = null; save(); render();
  };
  var pick12 = U.dialogs.pick;
  U.dialogs.pick = function (S, d) {
    var P = UI.pick; if (!P || P.step !== 'preset') return pick12(S, d);
    var pr = E.PRESETS[P.preset], plan = E.presetPlan(S, P.preset, P), n = plan.items.length;
    var list = '<div class="rows preset-list">' + plan.items.map(function (x) { var p = x.b.pid ? S.people[x.b.pid] : null; return '<div class="row static">' + (p ? h.avatar(p) : '<span class="hic">' + ico(IC[D.BLOCK_IC[x.b.t]] || IC.cal, 16) + '</span>') + '<span class="row-m"><b>' + esc(x.label) + '</b>' + (p ? '<small>' + esc(E.posOf(S, p).title) + '</small>' : '') + '</span></div>'; }).join('') +
      plan.skip.map(function (x) { return '<div class="row static off"><span class="hic">' + ico(IC.x || IC.cal, 14) + '</span><span class="row-m"><b>' + esc(x.label) + '</b><small>' + esc(x.why) + '</small></span></div>'; }).join('') + '</div>';
    var topic = P.preset === 'ones' ? '<h4>Talk about</h4><div class="chips topic-chips"><button class="chip' + (!P.topic ? ' on' : '') + '" data-act="presetTopic" data-v="">Nothing special</button>' +
      D.TOPICS.map(function (t) { return '<button class="chip' + (P.topic && P.topic.v === t.id ? ' on' : '') + '" data-act="presetTopic" data-v="' + t.id + '" data-label="' + esc(t.en) + '">' + esc(t.en) + '</button>'; }).join('') + '</div>' : '';
    var often = '<h4>How often</h4><div class="seg preset-every">' + [['0', 'Once'], ['1', 'Every week'], ['2', 'Every 2 weeks']].map(function (x) { return '<button data-act="presetEvery" data-v="' + x[0] + '" aria-pressed="' + (String(P.every || 0) === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
    var body = '<p class="small muted">Spread across the week: the emptiest day first' + (P.preset === 'ones' ? ', at a time they are free where possible' : '') + '. Whatever does not fit is named after booking.</p>' + list + topic + often;
    return dlg(esc(pr.title), n + ' block' + (n === 1 ? '' : 's'), body, '<button class="btn" data-act="pickBack">‹ Back</button><button class="btn" data-act="closeDlg">Cancel</button><button class="btn primary" data-act="presetBook"' + (n ? '' : ' disabled') + '>Book ' + n + '</button>', true);
  };
  var back12 = U.ACT.pickBack;
  U.ACT.pickBack = function (d) { if (UI.pick && UI.pick.step === 'preset') { UI.pick = { i: null, step: 'what', k: null, grp: 'direct' }; render(); return; } back12(d); };

""", tag='n12 ui')
done()
