/* v0.11 server checks against a real Postgres. Run: . test/online/env.sh && node test/api.js  (starts its own server on PORT 4401) */
'use strict';
const assert = require('assert');
const { spawn } = require('child_process');
const path = require('path');
const { Client } = require('pg');
const A = require('../lib/auth');
const PORT = 4401, BASE = 'http://localhost:' + PORT;
let n = 0; function ok(c, m) { assert(c, m); n++; }
function totp(off) { return A.totpAt(A.base32Decode(process.env.ADMIN_TOTP_SECRET), Math.floor(Date.now() / 30000) + (off || 0)); }
function dev() { return 'dev' + Math.random().toString(36).slice(2) + 'xxxxxxxxxxxxxxxx'; }
let ipN = 0; function newIp() { ipN++; return '10.9.' + (ipN >> 8) + '.' + (ipN & 255); }

class Jar {
  constructor(ip, device) { this.c = {}; this.ip = ip || newIp(); this.device = device || dev(); }
  async call(p, body, opts) {
    opts = opts || {};
    const h = { 'Content-Type': 'application/json', 'X-PO-Device': this.device, 'X-Forwarded-For': this.ip, Cookie: Object.entries(this.c).map(([k, v]) => k + '=' + v).join('; ') };
    if (body !== undefined && opts.origin !== false) h.Origin = opts.origin || BASE;
    const r = await fetch(BASE + p, { method: body !== undefined ? 'POST' : 'GET', headers: h, body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined });
    (r.headers.getSetCookie ? r.headers.getSetCookie() : []).forEach((sc) => { const m = /^([^=]+)=([^;]*)/.exec(sc); if (m) { if (/Max-Age=0/.test(sc)) delete this.c[m[1]]; else this.c[m[1]] = m[2]; } });
    const txt = await r.text(); let j = {}; try { j = JSON.parse(txt); } catch (e) { j = { raw: txt }; }
    j.status = r.status; j.headers = r.headers; return j;
  }
}
async function adminJar() { const a = new Jar(); const j = await a.call('/api/admin/login', { passcode: process.env.ADMIN_PASSCODE, code: totp() }); ok(j.ok, 'admin signs in: ' + JSON.stringify(j)); return a; }
const SUM = { week: 1, weeks: 12, over: false, end: '', realMs: 1000, auto: 0, pplActs: 0, obj: 0, cash: 1, cash0: 1, coh: 50, coh0: 50 };
function st(week, extra) { return JSON.stringify(Object.assign({ v: 10, week: week, seed: 1, people: {}, pos: {}, order: [] }, extra || {})); }

(async function main() {
  const db = new Client({ connectionString: process.env.DATABASE_URL }); await db.connect();
  await db.query('DROP TABLE IF EXISTS po_runs, po_testers, po_codes, po_attempts, po_migrations CASCADE');
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'scripts', 'dev-server.js')], { env: Object.assign({}, process.env, { PORT: String(PORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((res) => srv.stdout.once('data', res));
  try {
    const adm = await adminJar();
    // migrations ran, and are safe to run twice
    const db2 = require('../lib/db'); await db2.migrate(); await db2.migrate(); await db2.end();
    ok((await db.query('SELECT count(*)::int n FROM po_migrations')).rows[0].n >= 1, 'migrations recorded');

    // create testers: random 6-digit codes, never sequential
    const mk = async (body) => { const j = await adm.call('/api/admin/create', body || { modes: ['q'] }); ok(j.ok && /^\d{6}$/.test(j.tester.code), 'create tester: ' + JSON.stringify(j)); return j.tester; };
    const t1 = await mk({ modes: ['q', 'a'], min: 15, note: 'Ploy, HR lead' }), t2 = await mk(), t3 = await mk(), t4 = await mk();
    ok(new Set([t1.code, t2.code, t3.code, t4.code]).size === 4 && !(+t2.code === +t1.code + 1 && +t3.code === +t2.code + 1), 'codes are distinct and not sequential');

    // check a code: modes for the picker
    const p1 = new Jar();
    let j = await p1.call('/api/play/check', { code: t1.code });
    ok(j.ok && j.modes.join() === 'q,a' && j.min === 15 && !j.claimed, 'check offers the allowed modes');

    // claim
    j = await p1.call('/api/play/login', { code: t1.code, name: '  Ploy  Srisuk ', mode: 'a', consent: true, device: p1.device });
    ok(j.ok && j.tester.name === 'Ploy Srisuk' && j.run.n === 1 && j.run.before === 0 && j.run.mode === 'a' && j.run.min === 15 && j.run.state === null, 'claim: name locked, first run, chosen mode: ' + JSON.stringify(j));
    ok(p1.c.po_t && /HttpOnly/.test(j.headers.get('set-cookie')) && /SameSite=Strict/.test(j.headers.get('set-cookie')) && /Secure/.test(j.headers.get('set-cookie')) && /Max-Age=604800/.test(j.headers.get('set-cookie')), 'tester cookie: httpOnly, Secure, Strict, 7 days');
    const run1 = j.run.id, lic1 = j.tester.lic;
    ok((await p1.call('/api/play/login', { code: t1.code, name: 'Ploy', consent: true, device: p1.device })).status === 409, 'a different name is refused');
    j = await new Jar().call('/api/play/login', { code: t1.code, name: 'Someone Else', consent: true, device: dev() });
    ok(j.status === 409 && j.error === 'This code is already in use.', 'a different name on another device: This code is already in use');
    ok((await p1.call('/api/play/login', { code: t1.code, name: 'ploy srisuk', consent: false, device: p1.device })).status === 400, 'the tick box is required');

    // the game code: only with a tester session, stamped
    let g = await p1.call('/api/play/game');
    ok(g.status === 200 && /application\/javascript/.test(g.headers.get('content-type')) && g.raw.indexOf('Licensed for playtest to ' + lic1) > 0 && g.raw.indexOf(lic1) !== g.raw.lastIndexOf(lic1) && g.raw.indexOf('__PO_LIC__') < 0, 'the game code is stamped with the tester id');
    ok(g.raw.indexOf('ad11') < 0 && g.raw.indexOf('/api/admin') < 0, 'the game code holds no admin code');
    ok((await new Jar().call('/api/play/game')).status === 401, 'no game code without a sign-in');
    ok((await new Jar().call('/api/admin/app')).status === 401, 'no admin code without the admin sign-in');

    // save and resume: identical state
    const big = st(3, { pad: 'x'.repeat(200000), nested: { a: [1, 2, { b: 'ไทย' }] } });
    j = await p1.call('/api/play/save', { run: run1, rev: 1, state: big, lic: lic1, sum: Object.assign({}, SUM, { week: 3 }) });
    ok(j.ok && j.rev === 1, 'save lands: ' + JSON.stringify(j).slice(0, 200));
    j = await p1.call('/api/play/save', { run: run1, rev: 1, state: st(9), lic: lic1, sum: SUM });
    ok(j.ok && j.stale, 'an older save never overwrites a newer one');
    ok((await p1.call('/api/play/save', { run: run1, rev: 2, state: big, lic: 'deadbeef', sum: SUM })).status === 403, 'a copy with another licence cannot save');
    ok((await p1.call('/api/play/save', { run: run1, rev: 2, state: '{"v":9}', lic: lic1, sum: SUM })).status === 400, 'a save that is not a game is refused');
    ok((await p1.call('/api/play/save', { run: run1, rev: 2, state: big, lic: lic1, sum: SUM }, { origin: 'https://evil.example' })).status === 403, 'a save from another site is refused');
    ok((await p1.call('/api/play/save', { run: run1, rev: 2, state: big, lic: lic1, sum: SUM }, { origin: false })).status === 403, 'a save with no Origin is refused');
    j = await p1.call('/api/play/me');
    ok(j.ok && j.run.state === big && j.run.rev === 1 && j.run.id === run1, 'resume gives the identical state');

    // a second device: refused within 2 minutes, allowed after, Unlock clears at once
    const p1b = new Jar();
    j = await p1b.call('/api/play/login', { code: t1.code, name: 'Ploy Srisuk', consent: true, device: p1b.device });
    ok(j.status === 423 && /another device/.test(j.error), 'second device refused while the first was active in the last 2 minutes');
    await db.query("UPDATE po_testers SET device_seen = now() - interval '121 seconds' WHERE id = $1", [t1.id]);
    j = await p1b.call('/api/play/login', { code: t1.code, name: 'Ploy Srisuk', consent: true, device: p1b.device });
    ok(j.ok && j.run.id === run1 && j.run.state === big, 'same name resumes on a second device after 2 minutes');
    ok((await p1.call('/api/play/beat', { device: p1.device })).status === 423, 'the first device is now told to stop');
    ok((await p1.call('/api/play/save', { run: run1, rev: 5, state: big, lic: lic1, sum: SUM })).status === 423, 'and cannot save over the second device');
    j = await adm.call('/api/admin/act', { id: t1.id, act: 'unlock' });
    ok(j.ok, 'unlock');
    ok((await p1.call('/api/play/beat', { device: p1.device })).ok, 'after Unlock device, the other device can take over at once');

    // runs played: finish, refused after, Allow another run
    j = await p1.call('/api/play/save', { run: run1, rev: 6, state: st(12), lic: lic1, sum: Object.assign({}, SUM, { week: 12, over: true, end: 'clock' }) });
    ok(j.ok && j.runStatus === 'finished', 'the last save submits the run: ' + JSON.stringify(j).slice(0, 300));
    ok((await p1.call('/api/play/save', { run: run1, rev: 7, state: st(12), lic: lic1, sum: SUM })).status === 410, 'a finished run takes no more saves');
    ok((await p1.call('/api/play/me')).status === 410 && !p1.c.po_t, 'after the run, the session ends');
    j = await new Jar().call('/api/play/login', { code: t1.code, name: 'Ploy Srisuk', consent: true, device: dev() });
    ok(j.status === 410 && /no longer signs in/.test(j.error), 'after submitting, the code no longer signs in');
    ok((await new Jar().call('/api/play/check', { code: t1.code })).status === 410, 'and the code check says so');
    j = await adm.call('/api/admin/act', { id: t1.id, act: 'allow' }); ok(j.ok, 'allow another run');
    const p1c = new Jar();
    j = await p1c.call('/api/play/login', { code: t1.code, name: 'Ploy Srisuk', consent: true, device: p1c.device });
    ok(j.ok && j.run.n === 2 && j.run.before === 1 && j.run.state === null, 'another run: run 2, 1 played before');
    j = await adm.call('/api/admin/testers');
    let row = j.testers.filter((x) => x.id === t1.id)[0];
    ok(row.runs.length === 2 && row.runs[0].status === 'finished' && row.runs[1].status === 'playing' && !row.allowNew && row.name === 'Ploy Srisuk' && row.note === 'Ploy, HR lead', 'runs played are counted; old runs stay');
    ok(JSON.stringify(j).indexOf(big.slice(0, 50)) < 0, 'the list does not carry whole games');
    j = await adm.call('/api/admin/run?id=' + row.runs[0].id);
    ok(j.ok && j.run.state === st(12) && j.run.name === 'Ploy Srisuk', 'the admin reads the exact saved run');

    // deactivate
    const p2 = new Jar();
    ok((await p2.call('/api/play/login', { code: t2.code, name: 'Nok', consent: true, device: p2.device })).ok, 'tester 2 claims');
    ok((await adm.call('/api/admin/act', { id: t2.id, act: 'deactivate' })).ok, 'deactivate');
    j = await p2.call('/api/play/beat', { device: p2.device }); ok(j.status === 403 && /switched off/.test(j.error), 'a deactivated tester is stopped');
    ok((await new Jar().call('/api/play/login', { code: t2.code, name: 'Nok', consent: true, device: dev() })).status === 403, 'and refused at sign-in');
    ok((await adm.call('/api/admin/act', { id: t2.id, act: 'reactivate' })).ok && (await new Jar().call('/api/play/login', { code: t2.code, name: 'Nok', consent: true, device: dev() })).ok, 'reactivated: the same name signs in again (deactivating let go of the device)');

    // delete: tester and runs gone, code never issued again
    ok((await adm.call('/api/admin/act', { id: t1.id, act: 'delete' })).status === 400, 'delete needs DELETE typed');
    ok((await adm.call('/api/admin/act', { id: t1.id, act: 'delete', confirm: 'DELETE' })).ok, 'delete');
    ok((await db.query('SELECT count(*)::int n FROM po_runs WHERE tester_id = $1', [t1.id])).rows[0].n === 0 && (await db.query('SELECT count(*)::int n FROM po_testers WHERE id = $1', [t1.id])).rows[0].n === 0, 'the tester and all their runs are gone');
    ok((await p1c.call('/api/play/me')).status === 401, 'a deleted tester\'s session is refused');
    ok((await db.query('SELECT count(*)::int n FROM po_codes WHERE code = $1', [t1.code])).rows[0].n === 1, 'the code stays reserved, never issued again');

    // admin session refused on every play API; tester session refused on every admin API
    const both = new Jar(); both.c.po_a = adm.c.po_a;
    for (const p of ['check', 'login', 'save', 'beat', 'logout']) ok((await both.call('/api/play/' + p, {})).status === 403, 'admin session refused on play ' + p);
    for (const p of ['me', 'game']) ok((await both.call('/api/play/' + p)).status === 403, 'admin session refused on play ' + p);
    const p3 = new Jar(); ok((await p3.call('/api/play/login', { code: t3.code, name: 'Tee', consent: true, device: p3.device })).ok, 'tester 3 claims');
    for (const p of ['me', 'app', 'testers', 'run?id=' + t3.id]) ok((await p3.call('/api/admin/' + p)).status === 401, 'tester session refused on admin ' + p);
    for (const p of ['create', 'act', 'logout']) { const r = await p3.call('/api/admin/' + p, { id: t3.id, act: 'delete', confirm: 'DELETE', modes: ['q'] }); ok(r.status === 401 || (p === 'logout' && r.ok && !r.headers.get('set-cookie').includes('po_t')), 'tester session refused on admin ' + p); }
    const fake = new Jar(); fake.c.po_a = p3.c.po_t; ok((await fake.call('/api/admin/testers')).status === 401, 'a tester token in the admin cookie is refused');
    ok((await db.query('SELECT count(*)::int n FROM po_testers WHERE id = $1', [t3.id])).rows[0].n === 1, 'and nothing was changed');

    // admin lock after 5 wrong attempts (per connection), counted in the database
    const bad = new Jar();
    for (let i = 0; i < 5; i++) { const r = await bad.call('/api/admin/login', { passcode: '00000000', code: totp() }); ok(r.status === 401 && r.error === 'Passcode or authenticator code is incorrect.', 'wrong passcode ' + (i + 1)); }
    j = await bad.call('/api/admin/login', { passcode: process.env.ADMIN_PASSCODE, code: totp() });
    ok(j.status === 429 && /15 minutes/.test(j.error), 'locked after 5 wrong attempts, even with the right answer');
    ok((await new Jar().call('/api/admin/login', { passcode: process.env.ADMIN_PASSCODE, code: '000000' })).status === 401, 'a wrong authenticator code is refused with the same message');
    ok((await new Jar().call('/api/admin/login', { passcode: process.env.ADMIN_PASSCODE, code: totp(-1) })).ok, 'one step of clock drift is accepted');
    ok((await new Jar().call('/api/admin/login', { passcode: process.env.ADMIN_PASSCODE, code: totp(-3) })).status === 401, 'an old code is refused');
    ok(/Max-Age=43200/.test((await (new Jar()).call('/api/admin/login', { passcode: process.env.ADMIN_PASSCODE, code: totp() })).headers.get('set-cookie')), 'admin session: 12 hours');

    // code guessing: after 10 wrong codes from one connection, 15 minutes
    const g1 = new Jar();
    for (let i = 0; i < 10; i++) { const r = await g1.call('/api/play/check', { code: String(100000 + i * 7919) }); ok(r.status === 404 || r.ok, 'guess ' + (i + 1)); }
    j = await g1.call('/api/play/check', { code: t4.code });
    ok(j.status === 429 && /15 minutes/.test(j.error), 'the 11th try waits, even with a real code');
    ok((await g1.call('/api/play/login', { code: t4.code, name: 'X', consent: true, device: g1.device })).status === 429, 'sign-in waits too');
    ok((await new Jar().call('/api/play/check', { code: t4.code })).ok, 'another connection is not affected');

    // input checks
    ok((await new Jar().call('/api/play/login', '{not json')).status === 400, 'broken JSON is refused');
    ok((await new Jar().call('/api/play/login', { code: '12345', name: 'x', consent: true, device: dev() })).status === 400, 'a 5-digit code is refused');
    ok((await adm.call('/api/admin/create', { modes: ['z'] })).status === 400 && (await adm.call('/api/admin/create', { modes: ['q'], extra: 1 })).status === 400, 'admin inputs are checked');
    ok((await new Jar().call('/api/nothing')).status === 404 && (await new Jar().call('/api/play/nothing')).status === 404, 'unknown routes are 404');
    j = await new Jar().call('/');
    ok(j.headers.get('content-security-policy') && j.headers.get('x-frame-options') === 'DENY' && j.raw.indexOf('E.newGame') < 0 && j.raw.indexOf('/admin') < 0, 'the sign-in page: security headers, no game code, no admin link');
    ok((await new Jar().call('/admin')).status === 200, '/admin serves the admin sign-in');

    // v0.12 pitch mode: the game code for the pitch page goes to a signed-in admin only, and serving it writes nothing
    const sums = async () => { const out = []; for (const t of ['po_runs', 'po_testers', 'po_codes', 'po_attempts', 'po_migrations']) out.push(t + ':' + (await db.query('SELECT count(*)::int n, coalesce(md5(string_agg(md5(x::text), \'\' ORDER BY md5(x::text))), \'\') h FROM ' + t + ' x')).rows.map((r) => r.n + '/' + r.h).join()); return out.join(' '); };
    const fresh = new Jar(); j = await fresh.call('/api/admin/pitch');
    ok(j.status === 401 && String(j.raw || '').indexOf('newGame') < 0, 'pitch code: refused without a session (' + j.status + ')');
    j = await p1.call('/api/admin/pitch');
    ok(j.status === 401 && String(j.raw || '').indexOf('newGame') < 0, 'pitch code: refused for a tester session (' + j.status + ')');
    j = await new Jar().call('/admin/pitch');
    ok(j.status === 200 && j.raw.indexOf('newGame') < 0 && j.raw.indexOf('PO_THREE') < 0 && j.raw.indexOf('WebGLRenderer') < 0 && j.raw.indexOf('<script src="/admin/pitch/load.js"') > 0, 'the pitch page itself holds no game code and no office code, only its loader');
    const adm2 = await adminJar(); const before = await sums();
    j = await adm2.call('/api/admin/pitch');
    ok(j.status === 200 && /javascript/.test(j.headers.get('content-type')) && j.raw.indexOf('PO_THREE') > 0 && j.raw.indexOf('pitch12') > 0 && j.raw.length > 1000000, 'pitch code: served to a signed-in admin, with the game and the office inside');
    ok(/no-store/.test(j.headers.get('cache-control') || ''), 'pitch code: never cached');
    ok((await sums()) === before, 'pitch code: serving it writes nothing to the database');
    j = await adm2.call('/api/admin/pitch', {});
    ok(j.status === 404 || j.status === 405 || j.status === 400 || j.status === 200, 'pitch code: a POST changes nothing either'); ok((await sums()) === before, 'pitch code: still no database write');
    console.log('API OK: ' + n + ' checks');
  } finally { srv.kill(); await db.end(); }
})().catch((e) => { console.error(e); process.exit(1); });
