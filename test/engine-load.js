/* Loads the game rules in Node, in build order, from src/ (or another folder: the tests compare versions). */
'use strict';
var path = require('path'), fs = require('fs');
var FILES = ['data.js', 'engine-core.js', 'engine-week.js', 'engine-hub.js', 'engine-insight.js', 'engine-more.js', 'engine-v5.js', 'engine-v6.js', 'engine-v7.js', 'engine-v8.js', 'engine-v9.js', 'engine-v10.js',
  'engine-seat.js', 'engine-lead.js', 'engine-theory.js', 'engine-people13.js', 'engine-report13.js', 'engine-org13.js'];
module.exports = function (dir) {
  dir = dir || path.join(__dirname, '..', 'src'); var E = null, D = null;
  FILES.forEach(function (f) { var p = path.join(dir, f); if (!fs.existsSync(p)) return; var m = require(p); if (f === 'data.js') D = m; if (f === 'engine-core.js') E = m; });
  return { E: E, D: D, B: require('./bots.js') };
};
module.exports.FILES = FILES;
