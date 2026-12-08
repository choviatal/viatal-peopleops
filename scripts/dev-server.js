'use strict';
/* Local stand-in for Vercel: serves public/, applies the rewrites and headers from vercel.json, runs the two API functions.
   PORT (default 4400). Needs DATABASE_URL, SESSION_SECRET, ADMIN_PASSCODE, ADMIN_TOTP_SECRET in the environment. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const V = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
const fns = { '/api/play': require('../api/play.js'), '/api/admin': require('../api/admin.js') };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
function rx(src) {
  let out = '', i = 0;
  while (i < src.length) {
    if (src.startsWith('(.*)', i)) { out += '(.*)'; i += 4; }
    else if (src[i] === ':') { const m = /^:([a-z]+)/.exec(src.slice(i)); out += '(?<' + m[1] + '>[^/]+)'; i += m[0].length; }
    else { out += src[i].replace(/[.+?^${}()|[\]\\*]/g, '\\$&'); i++; }
  }
  return new RegExp('^' + out + '$');
}
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://local');
  let p = u.pathname;
  V.headers.forEach((hh) => { if (rx(hh.source).test(p)) hh.headers.forEach((x) => res.setHeader(x.key, x.value)); });
  for (const w of V.rewrites) {
    const m = rx(w.source).exec(p);
    if (m) { let d = w.destination; Object.entries(m.groups || {}).forEach(([k, v]) => { d = d.replace(':' + k, encodeURIComponent(v)); }); const du = new URL(d, 'http://local'); p = du.pathname; du.searchParams.forEach((v, k) => u.searchParams.set(k, v)); break; }
  }
  if (fns[p]) { req.url = p + '?' + u.searchParams.toString(); return fns[p](req, res); }
  let f = path.join(ROOT, 'public', decodeURIComponent(p));
  if (!f.startsWith(path.join(ROOT, 'public'))) { res.statusCode = 403; return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.statusCode = 404; return res.end('Not found'); }
  res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).pipe(res);
});
const port = +process.env.PORT || 4400;
server.listen(port, '127.0.0.1', () => console.log('dev server http://127.0.0.1:' + port));
