"""v0.6 note 6: two or three traits at even odds, each one good, bad or double-edged on its own draw (overall shares kept:
42% good, 26% bad, 32% double-edged), so any mix can happen; within a tone the personality dials still lean the pick;
pairs that contradict each other never come together. Uses exactly one random number per trait, as before."""
from patchlib import rep, after, before, region, done

region('engine-core.js', "  function traitsFromDials(S, d) {", "  function randomDials(S) {", r"""  /* v0.6: pairs that cannot live in one person */
  var TRAIT_CLASH = [['calm', 'hothead'], ['calm', 'worrier'], ['gogetter', 'slacker'], ['dedicated', 'slacker'], ['carrier', 'slacker'], ['meticulous', 'slacker'],
    ['friendly', 'private'], ['nosy', 'private'], ['gossip', 'private'], ['easygoing', 'stickler'], ['easygoing', 'worrier'], ['dedicated', 'restless'],
    ['straight', 'politician'], ['straight', 'krengjai'], ['krengjai', 'hothead'], ['krengjai', 'ego']];
  var TONE_W = [['good', .42], ['bad', .26], ['mixed', .32]];
  function clashes(a, b) { return TRAIT_CLASH.some(function (x) { return (x[0] === a && x[1] === b) || (x[1] === a && x[0] === b); }); }
  function traitsFromDials(S, d) {
    /* one random number per trait, as before, so the rest of the game draws the same numbers */
    var r = D.TRAITS.map(function () { return rnd(S); }), n = r[0] < .5 ? 2 : 3, out = [];
    for (var k = 0; k < n; k++) {
      var tr = r[1 + k], tone = tr < TONE_W[0][1] ? 'good' : tr < TONE_W[0][1] + TONE_W[1][1] ? 'bad' : 'mixed';
      var pool = D.TRAITS.filter(function (t) { return out.indexOf(t.id) < 0 && !out.some(function (o) { return clashes(o, t.id); }); });
      var inTone = pool.filter(function (t) { return t.tone === tone; }); if (inTone.length) pool = inTone;
      if (!pool.length) break;
      var ws = pool.map(function (t) { return Math.exp(1.5 * scoreTrait(t, d)); }), sum = 0; ws.forEach(function (w) { sum += w; });
      var x = r[4 + k] * sum, j = 0; while (j < pool.length - 1 && x > ws[j]) { x -= ws[j]; j++; }
      out.push(pool[j].id);
    }
    return out;
  }
  E.traitClash = clashes; E.drawTraits = traitsFromDials;
""", tag='traits draw')
done()
