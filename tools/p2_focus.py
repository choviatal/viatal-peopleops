from patchlib import rep, done
rep('data.js', "  D.FOCUS_NAME = {};\n  D.FOCUS.forEach(function (f) { D.FOCUS_NAME[f.id] = f.en; });",
    "  /* a 1:1 can also be about figures that no longer have a tile of their own */\n  D.TOPICS = D.FOCUS.concat([{ id: 'workload', en: 'Workload' }, { id: 'sales', en: 'New deals' }, { id: 'delivery', en: 'Delivery capacity' }]);\n  D.FOCUS_NAME = {}; D.FOCUS_OK = {};\n  D.TOPICS.forEach(function (f) { D.FOCUS_NAME[f.id] = f.en; });\n  D.FOCUS.forEach(function (f) { D.FOCUS_OK[f.id] = 1; });", tag='topics')
rep('engine-more.js', "var out = { dash: D.FOCUS.map(function (f)", "var out = { dash: D.TOPICS.map(function (f)", tag='topicsFor')
rep('engine-insight.js', "else if (D.FOCUS_NAME[key]) { if (S.focus.length >= 2) S.focus.shift(); S.focus.push(key); }", "else if (D.FOCUS_OK[key]) { if (S.focus.length >= 2) S.focus.shift(); S.focus.push(key); }", tag='toggleFocus')
done()
