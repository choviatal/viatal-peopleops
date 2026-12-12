/* Builds People Ops.
   node build.js            -> dist/people-ops-v0.10.html   the offline single file (v0.10: device login and device admin), unchanged.
                               Since v0.13 it is built from offline-v0.10/, its own frozen copy of the v0.10 files: the live game in src/ moves on, the offline file never changes.
   node build.js online     -> public/ (sign-in pages, no game code) and bundles/ (game and admin code, sent only after sign-in)
   PO_SRC and PO_OUT build a backup copy of the offline file for a before-and-after check. */
'use strict';
var fs = require('fs'), path = require('path');
var OFFLINE_BUILD = process.argv[2] !== 'online';
var SRC = process.env.PO_SRC ? path.resolve(process.env.PO_SRC) : path.join(__dirname, OFFLINE_BUILD ? 'offline-v0.10' : 'src'), OUT = process.env.PO_OUT ? path.resolve(process.env.PO_OUT) : path.join(__dirname, 'dist', 'people-ops-v0.10.html');
function rd(f) { if (process.env.PO_SRC && !fs.existsSync(path.join(SRC, f))) return ''; return fs.readFileSync(path.join(SRC, f), 'utf8'); }   /* an older backup may lack a newer file */
var CORE = ['icons.js', 'data.js', 'engine-core.js', 'engine-week.js', 'engine-hub.js', 'engine-insight.js', 'engine-more.js', 'engine-v5.js', 'engine-v6.js', 'engine-v7.js', 'engine-v8.js', 'engine-v9.js', 'engine-v10.js', 'ui-core.js', 'ui-cal.js', 'ui-views.js', 'ui-hub.js', 'ui-more.js', 'ui-v5.js', 'ui-v6.js', 'ui-v7.js', 'ui-v8.js', 'ui-v9.js', 'ui-v10.js'];
var OFFLINE = CORE.concat(['ui-gate10.js', 'ui-v10b.js']);
/* v0.13 (Build 9): the live game's own rule files, right after the v0.10 rules and before the screens. The offline list never gets them. */
var ENGINE13 = ['engine-lead.js', 'engine-theory.js', 'engine-people13.js', 'engine-report13.js', 'engine-org13.js'].filter(function (f) { return fs.existsSync(path.join(__dirname, 'src', f)); });
var UI13 = ['ui-people13.js'].filter(function (f) { return fs.existsSync(path.join(__dirname, 'src', f)); });
var LIVE = CORE.slice(0, CORE.indexOf('engine-v10.js') + 1).concat(ENGINE13, CORE.slice(CORE.indexOf('engine-v10.js') + 1));
/* v0.12 (Build 8): the living office, the window shell, the new dashboard and the calendar palette. Online lists only: the offline file never gets them. */
var V12 = ['report12.js', 'office-scene.js', 'ui-shell12.js', 'ui-dash12.js', 'ui-cal12.js'];
var ONLINE_GAME = LIVE.concat(['ui-v10b.js', 'online-common.js']).concat(V12, UI13).concat(['online-play.js']);
var ONLINE_ADMIN = LIVE.concat(['ui-v10b.js', 'online-common.js', 'report12.js', 'online-admin.js']);
var ONLINE_PITCH = LIVE.concat(['ui-v10b.js', 'online-common.js']).concat(V12, UI13).concat(['online-pitch.js']);
function cat(list) { var js = list.map(function (f) { return '/* ===== ' + f + ' ===== */\n' + rd(f); }).join('\n'); if (/<\/script/i.test(js)) throw new Error('script close tag inside JS'); return js; }
var FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link href="https://fonts.googleapis.com/css2?family=Bai+Jamjuree:wght@600;700&family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans+Thai:wght@400;500;600&display=swap" rel="stylesheet">\n';
function page(title, css, body) {
  return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="robots" content="noindex, nofollow">\n<title>' + title + '</title>\n' + FONTS + '<style>\n' + css + '\n</style>\n</head>\n<body>\n' + body + '\n</body>\n</html>\n';
}

if (process.argv[2] !== 'online') {
  var html = page('People Ops v0.10', rd('style.css'), '<div id="root"></div>\n<script>\n' + cat(OFFLINE) + '\n</script>\n<script>PO_UI.start();</script>').replace('<meta name="robots" content="noindex, nofollow">\n', '');
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, html);
  console.log('built ' + path.relative(__dirname, OUT), (html.length / 1024).toFixed(0) + ' KB');
} else {
  (async function () {
    var terser = require('terser');
    var dev = process.env.PO_NOMIN === '1';
    async function min(js) { if (dev) return js; var r = await terser.minify(js, { compress: { passes: 2 }, mangle: { toplevel: true }, format: { comments: false } }); return r.code; }
    var pub = path.join(__dirname, 'public'), bun = path.join(__dirname, 'bundles');
    fs.rmSync(pub, { recursive: true, force: true }); fs.rmSync(bun, { recursive: true, force: true });
    fs.mkdirSync(path.join(pub, 'admin'), { recursive: true }); fs.mkdirSync(bun, { recursive: true });
    /* the pages get the stylesheet without comments; the tester page also without the admin page's one class name */
    var css = (rd('style.css') + '\n' + rd('online.css') + '\n' + rd('office.css')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*\n/g, '\n');
    var cssTester = css.replace(/\.g-admin, /g, '');
    /* the sign-in pages carry no game code: it arrives from /api/play/game after sign-in */
    fs.writeFileSync(path.join(pub, 'index.html'), page('People Ops playtest', cssTester, '<div id="root"></div>\n<script src="/login.js"></script>'));
    fs.writeFileSync(path.join(pub, 'login.js'), await min(rd('online-login.js')));
    fs.writeFileSync(path.join(pub, 'admin', 'index.html'), page('Sign in', css, '<div id="root"></div>\n<script src="/admin/signin.js"></script>'));
    fs.writeFileSync(path.join(pub, 'admin', 'signin.js'), await min(rd('online-signin.js')));
    /* the pitch page: a loader only; the pitch code comes from /api/admin/pitch, to a signed-in admin */
    fs.mkdirSync(path.join(pub, 'admin', 'pitch'), { recursive: true });
    fs.writeFileSync(path.join(pub, 'admin', 'pitch', 'index.html'), page('People Ops', css, '<div id="root"></div>\n<script src="/admin/pitch/load.js"></script>'));
    fs.writeFileSync(path.join(pub, 'admin', 'pitch', 'load.js'), await min(rd('online-pitchload.js')));
    /* three.js (pinned in package.json, MIT), bundled once and put in front of the game code: never from a CDN */
    var three = require('esbuild').buildSync({ entryPoints: [path.join(SRC, 'office-three.entry.js')], bundle: true, minify: true, format: 'iife', write: false, legalComments: 'inline', target: 'es2019' }).outputFiles[0].text;
    /* the pitch run is played by the test suite's own bot players: the same file, wrapped for the browser */
    var bots = '(function () { var module = { exports: {} }; function require(p) { return /data\\.js$/.test(p) ? window.PO_DATA : window.PO; }\n' + fs.readFileSync(path.join(__dirname, 'test', 'bots.js'), 'utf8') + '\nwindow.PO_BOTS = module.exports; })();\n';
    var g = three + '\n' + await min(cat(ONLINE_GAME)), a = await min(cat(ONLINE_ADMIN));
    var pi = three + '\n' + await min(cat(ONLINE_PITCH.slice(0, -1)) + '\n' + bots + '/* ===== online-pitch.js ===== */\n' + rd('online-pitch.js'));
    if (g.indexOf('__PO_LIC__') < 0) throw new Error('the licence mark is missing from the game code');
    fs.writeFileSync(path.join(bun, 'game.js'), g);
    fs.writeFileSync(path.join(bun, 'admin.js'), a);
    fs.writeFileSync(path.join(bun, 'pitch.js'), pi);
    console.log('built public/ and bundles/: game ' + (g.length / 1024).toFixed(0) + ' KB, admin ' + (a.length / 1024).toFixed(0) + ' KB, pitch ' + (pi.length / 1024).toFixed(0) + ' KB (three.js ' + (three.length / 1024).toFixed(0) + ' KB of each)');
  })().catch(function (e) { console.error(e); process.exit(1); });
}
