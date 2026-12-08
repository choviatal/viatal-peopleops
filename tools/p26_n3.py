"""v0.6 note 3: own work past the need is high risk, high reward. Every block over the need is a roll at the reward,
so more blocks give a chance of a bigger one; two or more over adds a risk that grows with each block. The CEO's level
in the linked skill moves both (Strategy: Strategic Thinking, Key clients: Client Care, Bank: Financial Acumen,
Management meeting: Leadership)."""
from patchlib import rep, after, before, region, done

# the rules: replace E.ownPlus and E.ownExtra in engine-v5 (kept in place so every caller sees the new ones)
rep('engine-v5.js', """  E.ownPlus = function (S, id, blocks) {
    var ct = D.CEO_TASKS.filter(function (x) { return x.id === id; })[0]; if (!ct) return null;
    var over = blocks - ct.need;
    return { need: ct.need, blocks: blocks, met: blocks >= ct.need, buff: over >= 1, risk: over >= 2, riskP: over >= 2 ? Math.min(.7, .3 + .15 * (over - 2)) : 0, text: D.OWN_PLUS[id] };
  };""", """  /* v0.6 note 3: each block over the need is one roll at the reward (more blocks: a chance of a bigger one).
     Two or more over adds a risk that grows with every block. Your level in the linked skill moves both. */
  E.ownPlus = function (S, id, blocks) {
    var ct = D.CEO_TASKS.filter(function (x) { return x.id === id; })[0]; if (!ct) return null;
    var c = ceo(S), over = Math.max(0, blocks - ct.need), L = sk(c, ct.skill);
    var p = clamp(.3 + .08 * (L - 2) - (c.stress > 75 ? .06 : 0), .12, .7);
    var riskP = over >= 2 ? clamp(.18 + .14 * (over - 2) - .05 * (L - 2), .04, .75) : 0;
    return { need: ct.need, blocks: blocks, met: blocks >= ct.need, over: over, buff: over >= 1, risk: over >= 2, p: p, winP: over ? 1 - Math.pow(1 - p, over) : 0, riskP: riskP, skill: ct.skill, level: L, text: D.OWN_PLUS[id] };
  };""", tag='ownPlus')

region_old_start = "  E.ownExtra = function (S, res) {"
region_old_end = "  /* ---------- N4: stress costs you blocks next week ---------- */"
import io, os
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'engine-v5.js')
import patchlib
t = patchlib._read('engine-v5.js')
a = t.index(region_old_start); b = t.index(region_old_end)
old = t[a:b]
new = """  E.ownExtra = function (S, res) {
    var c = ceo(S); S.ownBuff = {};
    (res || []).forEach(function (r) {
      var o = E.ownPlus(S, r.id, r.blocks); r.buff = false; r.risk = false; r.wins = 0; r.extra = !!(o && o.over);
      if (!o || !o.over) return;
      var wins = 0; for (var k = 0; k < o.over; k++) if (rnd(S) < o.p) wins++;
      r.wins = wins; r.buff = wins > 0;
      if (wins) S.ownBuff[r.id] = wins;
      var x = wins > 1 ? ' (' + wins + ' of ' + o.over + ' extra blocks paid off)' : '';
      if (!wins) log(S, 'info', 'Extra time on ' + D.OWN_SHORT[r.id] + ': nothing extra came of it this week.', { ic: 'brief' });
      else if (r.id === 'strategy') { E.unitOrder(S).forEach(function (d) { S.depts[d].align = clamp(S.depts[d].align + 1.2 * wins, 0, 100); }); if (wins > 1) S.meters.uncertainty = clamp(S.meters.uncertainty - 2 * (wins - 1), 0, 100); log(S, 'good', 'Extra strategy time: every team is clearer on the direction' + (wins > 1 ? ', and people worry less' : '') + '.' + x, { ic: 'brief' }); }
      else if (r.id === 'clients') {
        var h = S.history.slice(-4), av = 0; h.forEach(function (y) { av += y.sales; });
        var amt = Math.max(60000, Math.round((h.length ? av / h.length : 200000) * .5 / 10000) * 10000) * wins;
        S.backlogTHB += amt; r.deal = amt;
        var top = E.activeClients ? E.activeClients(S).slice().sort(function (p1, p2) { return p2.mo - p1.mo; }).slice(0, 2) : [];
        top.forEach(function (k2) { k2.sat = clamp(k2.sat + 3 * wins, 0, 100); });
        log(S, 'good', 'Your extra time with clients brought in ' + (wins > 1 ? wins + ' deals worth ' : 'a deal worth ') + money(amt) + (top.length ? ', and your biggest accounts feel looked after' : '') + '.' + x, { ic: 'brief', amt: amt });
      }
      else if (r.id === 'bank') { S.meters.bank = clamp(S.meters.bank + 4 * wins, 0, 100); log(S, 'good', 'Extra time with the bank: your credit line is now ' + money(E.credit(S)) + '.' + x, { ic: 'brief' }); }
      else if (r.id === 'mgmt') log(S, 'good', 'Extra management time: hand-offs between teams run smoother next week.' + x, { ic: 'brief' });
      if (!o.risk || rnd(S) >= o.riskP) return;
      r.risk = true;
      if (r.id === 'strategy') { addUnc(S, 5); log(S, 'bad', 'You reworked the direction again. People are no longer sure what the plan is.', { ic: 'brief', nofix: 1 }); }
      else if (r.id === 'clients') { deptMembers(S, 'sales').forEach(function (p) { if (working(p)) bump(p, 'morale', -2.5); }); log(S, 'bad', 'Sales feel you are going around them with their clients.', { ic: 'brief', nofix: 1 }); }
      else if (r.id === 'bank') { S.meters.compliance = clamp(S.meters.compliance + 7, 0, 100); addUnc(S, 2); log(S, 'bad', 'So many bank meetings raised questions. They want a closer look at your books: compliance risk is up.', { ic: 'brief', nofix: 1 }); }
      else if (r.id === 'mgmt') { S.mgmtDrag = S.week + 1; log(S, 'bad', 'Too many management meetings: your managers lose working hours next week.', { ic: 'brief', nofix: 1 }); }
    });
  };
  /* risk in words (v0.6 notes 3 and 10: no exact rates on screen) */
  E.riskWord = function (p) { return p <= 0 ? { word: 'No risk', cls: 'good' } : p < .15 ? { word: 'Low risk', cls: 'good' } : p < .3 ? { word: 'Some risk', cls: 'warn' } : p < .45 ? { word: 'High risk', cls: 'bad' } : { word: 'Very high risk', cls: 'bad' }; };

"""
_new = t[:a] + new + t[b:]
# write through patchlib's cache so done() writes everything at once
import patchlib
patchlib._cache['engine-v5.js'] = _new

# a bigger management buff when more than one extra block paid off
rep('engine-core.js', "if (S.ownBuff && S.ownBuff.mgmt && t.link !== 'pooled') add('Extra management time last week', .02);",
    "if (S.ownBuff && S.ownBuff.mgmt && t.link !== 'pooled') add('Extra management time last week', .02 * Math.min(3, +S.ownBuff.mgmt || 1));", tag='mgmt buff')

# data: short names and the new reward texts
rep('data.js', "    clients: { buff: 'Chance of one extra deal', risk: 'Account managers feel bypassed: Sales morale down' },",
    "    clients: { buff: 'Chance of extra deals, key accounts happier', risk: 'Account managers feel bypassed: Sales morale down' },", tag='clients text')
after('data.js', "    mgmt: { buff: 'Hand-offs fail less', risk: 'Managers lose working hours: their load up' }\n  };\n",
      "  D.OWN_SHORT = { strategy: 'strategy', clients: 'client relationships', bank: 'the bank', mgmt: 'management meetings' };\n", tag='short names')

# calendar row: words, not rates; the skill that moves the odds
rep('ui-v5.js', """'<span class="oplus"><i class="' + (o.buff ? 'on good' : '') + '" data-tip="One block over the need: ' + esc(tx.buff) + '">' + ico(IC.buff, 12) + '<b>' + (ct.need + 1) + '</b> ' + esc(tx.buff) + '</i><i class="' + (o.risk ? 'on bad' : '') + '" data-tip="Two or more over the need: a ' + (o.risk ? pc(o.riskP) : '30% or higher') + ' risk. ' + esc(tx.risk) + '">' + ico(IC.warn, 12) + '<b>' + (ct.need + 2) + '+</b> ' + esc(tx.risk.split(':')[0]) + '</i></span></span>' +""",
    """'<span class="oplus"><i class="' + (o.buff ? 'on good' : '') + '" data-tip="' + esc('Each block over the need is a try at: ' + tx.buff + '. More blocks, a chance of a bigger reward. Your ' + D.SKILL[ct.skill].en + ' (level ' + o.level + ') moves the odds.' + (o.over ? ' Now, with ' + o.over + ' over: ' + E.oddsWord(o.winP).word.toLowerCase() + '.' : ' Each block: ' + E.oddsWord(o.p).word.toLowerCase() + '.')) + '">' + ico(IC.buff, 12) + '<b>' + (ct.need + 1) + '+</b> ' + esc(tx.buff) + (o.over ? ' <em class="ow">' + esc(E.oddsWord(o.winP).word) + '</em>' : '') + '</i><i class="' + (o.risk ? 'on bad' : '') + '" data-tip="' + esc('Two or more over the need: ' + tx.risk + '. The risk grows with every extra block; a higher ' + D.SKILL[ct.skill].en + ' lowers it.' + (o.risk ? ' Now: ' + E.riskWord(o.riskP).word.toLowerCase() + '.' : '')) + '">' + ico(IC.warn, 12) + '<b>' + (ct.need + 2) + '+</b> ' + esc(tx.risk.split(':')[0]) + (o.risk ? ' <em class="ow">' + esc(E.riskWord(o.riskP).word) + '</em>' : '') + '</i></span></span>' +""", tag='own row')

# week report chip: how many extra blocks paid off
rep('ui-v5.js', "(o.buff ? ' Extra block: ' + esc(D.OWN_PLUS[o.id].buff) + '.' : '')",
    "(o.buff ? ' Extra time paid off' + (o.wins > 1 ? ' ' + o.wins + ' times' : '') + ': ' + esc(D.OWN_PLUS[o.id].buff) + '.' : o.extra ? ' Extra time: nothing came of it this week.' : '')", tag='chip')
done()
