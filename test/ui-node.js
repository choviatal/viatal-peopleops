/* Loads the game's screens in node behind a stub page, so the rules tests can read the final icon table (PO_UI.IC). */
'use strict';
var fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
function stub() { return new Proxy(function () {}, { get: function (t, k) { if (k === Symbol.toPrimitive) return function () { return ''; }; if (k === 'length') return 0; return stub(); }, apply: function () { return stub(); }, construct: function () { return stub(); } }); }
var keep = { si: global.setInterval, st: global.setTimeout, ct: global.clearTimeout };
global.window = global;
global.document = { addEventListener: function () {}, getElementById: function () { return null; }, querySelector: function () { return null; }, querySelectorAll: function () { return []; }, documentElement: { style: {} }, body: null, createElement: function () { return stub(); }, visibilityState: 'visible' };
global.addEventListener = function () {}; global.localStorage = { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} };
global.location = { hash: '' }; global.history = { replaceState: function () {} };
global.matchMedia = function () { return { matches: false, addEventListener: function () {} }; }; global.requestAnimationFrame = function () {}; global.innerWidth = 1440;
global.setInterval = function () { return 0; }; global.setTimeout = function () { return 0; }; global.clearTimeout = function () {};
var bjs = fs.readFileSync(path.join(ROOT, 'build.js'), 'utf8');   /* the offline file's list: CORE, then the device gate, then the rest */
var order = bjs.slice(bjs.indexOf('var CORE = ['), bjs.indexOf('];', bjs.indexOf('var CORE = ['))).match(/'[a-z0-9-]+\.js'/g).map(function (s) { return s.slice(1, -1); }).concat(['ui-gate10.js', 'ui-v10b.js']);
order.forEach(function (f) { require(path.join(ROOT, 'src', f)); });
global.setInterval = keep.si; global.setTimeout = keep.st; global.clearTimeout = keep.ct;
module.exports = global.PO_UI;
