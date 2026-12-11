/* Records what today's rules do, before a build changes them: reference hashes (same seed, same game), a mid-run save, and bot figures.
   node test/baseline.js write <tag>   writes test/fixtures/<tag>-ref.json and <tag>-save-week5.json
   node test/baseline.js stats         prints the bot figures only */
'use strict';
var fs = require('fs'), path = require('path'), crypto = require('crypto');
var L = require('./engine-load.js')(), E = L.E, B = L.B;
function sha(x) { return crypto.createHash('sha1').update(x).digest('hex').slice(0, 16); }
function week(S, bot) { bot(S); var w = S.week, g = 0; while (!S.over && S.week === w && g++ < 12) { var r = E.runDay(S); if (r.pending) { var it = S.inbox.filter(function (x) { return x.id === r.pending; })[0]; if (it) E.respondEvent(S, it.id, bot === B.nothing ? 'skip' : 'attend'); } } }
function play(seed, bot, len, obj, until) { var S = E.newGame(seed); E.setLength(S, len); E.setObjective(S, obj); var g = 0; while (!S.over && g++ < 80 && (!until || S.week < until)) week(S, bot); return S; }
function clean(S) { var C = JSON.parse(JSON.stringify(S)); delete C.rt8; delete C.assess; delete C.playerSeat;   /* playerSeat: new in v0.13, always the CEO seat */ Object.keys(C.jSeen || {}).forEach(function (k) { delete C.jSeen[k].t; }); (C.journal || []).forEach(function (j) { delete j.tk; delete j.at; }); return C; }
module.exports = { play: play, week: week, clean: clean, sha: sha, E: E, B: B };
if (require.main === module) {
  var mode = process.argv[2] || 'stats', tag = process.argv[3] || 'v012', fx = path.join(__dirname, 'fixtures');
  if (mode === 'write') {
    var ref = []; for (var s = 1; s <= 20; s++) { var S = play(s * 7919 + 13, B.sensible, 12, 'people'), C = clean(S); ref.push({ seed: s * 7919 + 13, week: S.week, state: sha(JSON.stringify(C)), report: sha(JSON.stringify(E.report10(C))) }); }
    fs.writeFileSync(path.join(fx, tag + '-ref.json'), JSON.stringify(ref, null, 1));
    var mid = play(4242, B.sensible, 12, 'revenue', 5); fs.writeFileSync(path.join(fx, tag + '-save-week5.json'), JSON.stringify(mid));
    console.log('wrote', tag + '-ref.json (20 seeds),', tag + '-save-week5.json', (JSON.stringify(mid).length / 1024).toFixed(0) + ' KB, week', mid.week);
  }
  var eff = { 1: [], 6: [], 12: [] }, left = 0, out = 0, cash = 0, n = 20;
  for (var k = 1; k <= n; k++) {
    var G = E.newGame(k * 7919 + 13); E.setLength(G, 52); E.setObjective(G, 'revenue'); var gg = 0;
    while (!G.over && gg++ < 80) { if (eff[G.week]) { var ps = Object.keys(G.people).map(function (id) { return G.people[id]; }).filter(function (p) { return p.id !== 'ceo' && E.working(p); }); eff[G.week].push(ps.reduce(function (a, p) { return a + E.effortMult(G, p); }, 0) / ps.length); } week(G, B.sensible); }
    left += (G.feed || []).filter(function (f) { return f.t === 'move' && f.mv && (f.mv.k === 'resign' || f.mv.k === 'quit' || f.mv.k === 'left'); }).length; cash += G.cash; out += E.objective(G).pct;
  }
  function avg(a) { return a.length ? (a.reduce(function (x, y) { return x + y; }, 0) / a.length).toFixed(4) : '-'; }
  console.log('sensible bot, 20 seeds, 1-year Revenue game: average effort week 1', avg(eff[1]), 'week 6', avg(eff[6]), 'week 12', avg(eff[12]), '| cash at end', Math.round(cash / n), '| objective progress', (out / n * 100).toFixed(1) + '%', '| leavers logged', (left / n).toFixed(1));
}
