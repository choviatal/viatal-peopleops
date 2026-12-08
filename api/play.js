'use strict';
/* Tester API: check a code, sign in, resume, save, heartbeat, the game code. An admin session is refused everywhere here. */
const { randomUUID } = require('crypto');
const { z } = require('zod');
const db = require('../lib/db');
const A = require('../lib/auth');
const H = require('../lib/http');
const { stamped } = require('../lib/bundle');
const { HttpError } = H;

const LOCK_MS = 2 * 60 * 1000;            /* another device may take over after 2 minutes of silence */
const GUESS_MAX = 10, GUESS_MS = 15 * 60 * 1000;
const MODES = ['q', 'y', 'a'];

const Code = z.string().regex(/^\d{6}$/);
const Device = z.string().regex(/^[A-Za-z0-9_-]{16,64}$/);
const Name = z.string().transform((s) => s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)).pipe(z.string().min(1));

function nameKey(s) { return String(s || '').normalize('NFC').toLowerCase(); }
function deviceOf(req) { const d = Device.safeParse(String(req.headers['x-po-device'] || '')); return d.success ? d.data : null; }

async function guessBlocked(ip) {
  const r = await db.q("SELECT count(*)::int AS n FROM po_attempts WHERE kind = 'code' AND ip = $1 AND at > now() - make_interval(secs => $2)", [ip, GUESS_MS / 1000]);
  return r.rows[0].n >= GUESS_MAX;
}
async function wrongCode(ip) {
  await db.q("INSERT INTO po_attempts (kind, ip) VALUES ('code', $1)", [ip]);
  await db.q("DELETE FROM po_attempts WHERE at < now() - interval '1 day'");
}
const BLOCKED = 'Too many wrong codes from this connection. Wait 15 minutes and try again.';
const DEACT = 'This code has been switched off. Ask the person who invited you.';
const DONE = 'Your run is finished and saved. Thank you for playing. This code no longer signs in.';
const TAKEN = 'This code is already in use.';
const OTHER = 'This code is open on another device right now. Close it there, or wait 2 minutes and try again.';

async function testerByCode(code) { return (await db.q('SELECT * FROM po_testers WHERE code = $1', [code])).rows[0] || null; }
async function activeRun(tid) { return (await db.q("SELECT * FROM po_runs WHERE tester_id = $1 AND status = 'playing' ORDER BY n DESC LIMIT 1", [tid])).rows[0] || null; }
async function runCount(tid) { return (await db.q('SELECT count(*)::int AS n FROM po_runs WHERE tester_id = $1', [tid])).rows[0].n; }
function otherDevice(t, dev) { return t.device_id && t.device_id !== dev && t.device_seen && Date.now() - new Date(t.device_seen).getTime() < LOCK_MS; }

function payload(t, run) {
  return { ok: true, tester: { lic: t.id.slice(0, 8), name: t.name },
    run: { id: run.id, n: run.n, before: run.n - 1, mode: run.mode, min: run.assess_min, rev: run.rev, state: run.state || null } };
}

async function noAdmin(req) {
  const c = H.cookies(req);
  if (c[A.ADMIN_COOKIE] && await A.readAdmin(c[A.ADMIN_COOKIE])) throw new HttpError(403, 'This browser is signed in as admin. The admin cannot play. Sign out of admin first.');
}
async function session(req) {
  const tok = H.cookies(req)[A.TESTER_COOKIE];
  const s = await A.readTester(tok);
  if (!s || !s.sub || !s.run) throw new HttpError(401, 'Please sign in with your code.');
  const t = (await db.q('SELECT * FROM po_testers WHERE id = $1', [s.sub])).rows[0];
  const clear = [H.cookie(A.TESTER_COOKIE, '', 0)];
  if (!t) { const e = new HttpError(401, 'This code no longer exists.'); e.cookies = clear; throw e; }
  if (!t.active) { const e = new HttpError(403, DEACT); e.cookies = clear; throw e; }
  const run = (await db.q('SELECT * FROM po_runs WHERE id = $1 AND tester_id = $2', [s.run, t.id])).rows[0];
  if (!run) { const e = new HttpError(401, 'Please sign in with your code.'); e.cookies = clear; throw e; }
  return { s, t, run };
}

const routes = {
  /* a code typed on the login page: tells the page which modes to offer. Wrong codes count towards the limit. */
  async check(req, res) {
    if (req.method !== 'POST' || !H.sameOrigin(req)) throw new HttpError(403, 'Request blocked');
    const ip = H.ip(req);
    if (await guessBlocked(ip)) throw new HttpError(429, BLOCKED);
    const b = z.object({ code: Code }).safeParse(await H.body(req));
    if (!b.success) { await wrongCode(ip); throw new HttpError(404, 'No such code. Check the 6 digits from your invite.'); }
    const t = await testerByCode(b.data.code);
    if (!t) { await wrongCode(ip); throw new HttpError(404, 'No such code. Check the 6 digits from your invite.'); }
    if (!t.active) throw new HttpError(403, DEACT);
    const run = await activeRun(t.id);
    if (!run && (await runCount(t.id)) > 0 && !t.allow_new) throw new HttpError(410, DONE);
    H.json(res, 200, { ok: true, claimed: Boolean(t.name), modes: run ? [run.mode] : t.modes, min: run ? run.assess_min : t.assess_min, resume: Boolean(run && run.state) });
  },

  async login(req, res) {
    if (req.method !== 'POST' || !H.sameOrigin(req)) throw new HttpError(403, 'Request blocked');
    const ip = H.ip(req);
    if (await guessBlocked(ip)) throw new HttpError(429, BLOCKED);
    const b = z.object({ code: Code, name: Name, mode: z.enum(['q', 'y', 'a']).optional(), consent: z.literal(true), device: Device }).safeParse(await H.body(req));
    if (!b.success) throw new HttpError(400, 'Fill in the code, your name and the tick box.');
    const { code, name, device } = b.data;
    const out = await db.tx(async (c) => {
      const t = (await c.query('SELECT * FROM po_testers WHERE code = $1 FOR UPDATE', [code])).rows[0];
      if (!t) return { wrong: true };
      if (!t.active) throw new HttpError(403, DEACT);
      if (t.name && nameKey(t.name) !== nameKey(name)) throw new HttpError(409, TAKEN);
      let run = (await c.query("SELECT * FROM po_runs WHERE tester_id = $1 AND status = 'playing' ORDER BY n DESC LIMIT 1", [t.id])).rows[0];
      const count = (await c.query('SELECT count(*)::int AS n FROM po_runs WHERE tester_id = $1', [t.id])).rows[0].n;
      if (!run && count > 0 && !t.allow_new) throw new HttpError(410, DONE);
      if (otherDevice(t, device)) throw new HttpError(423, OTHER);
      if (!run) {
        const mode = b.data.mode && t.modes.indexOf(b.data.mode) >= 0 ? b.data.mode : t.modes[0];
        run = (await c.query('INSERT INTO po_runs (id, tester_id, n, mode, assess_min) VALUES ($1, $2, $3, $4, $5) RETURNING *', [randomUUID(), t.id, count + 1, mode, t.assess_min])).rows[0];
      }
      const named = t.name || name;
      await c.query('UPDATE po_testers SET name = $2, claimed_at = coalesce(claimed_at, now()), allow_new = false, device_id = $3, device_seen = now() WHERE id = $1', [t.id, named, device]);
      t.name = named;
      return { t, run };
    });
    if (out.wrong) { await wrongCode(ip); throw new HttpError(404, 'No such code. Check the 6 digits from your invite.'); }
    const tok = await A.testerToken({ sub: out.t.id, run: out.run.id });
    H.json(res, 200, payload(out.t, out.run), [H.cookie(A.TESTER_COOKIE, tok, A.TESTER_SECONDS)]);
  },

  /* coming back with the cookie: same checks as a sign-in, without typing the code */
  async me(req, res) {
    const { t, run } = await session(req);
    const dev = deviceOf(req); if (!dev) throw new HttpError(400, 'Bad request');
    if (run.status !== 'playing') { const e = new HttpError(410, DONE); e.cookies = [H.cookie(A.TESTER_COOKIE, '', 0)]; throw e; }
    if (otherDevice(t, dev)) throw new HttpError(423, OTHER);
    await db.q('UPDATE po_testers SET device_id = $2, device_seen = now() WHERE id = $1', [t.id, dev]);
    H.json(res, 200, payload(t, run));
  },

  async beat(req, res) {
    if (req.method !== 'POST' || !H.sameOrigin(req)) throw new HttpError(403, 'Request blocked');
    const { t, run } = await session(req);
    const dev = deviceOf(req); if (!dev) throw new HttpError(400, 'Bad request');
    if (otherDevice(t, dev)) throw new HttpError(423, OTHER);
    await db.q('UPDATE po_testers SET device_id = $2, device_seen = now() WHERE id = $1', [t.id, dev]);
    H.json(res, 200, { ok: true, runStatus: run.status });
  },

  async save(req, res) {
    if (req.method !== 'POST' || !H.sameOrigin(req)) throw new HttpError(403, 'Request blocked');
    const { t, run } = await session(req);
    const dev = deviceOf(req); if (!dev) throw new HttpError(400, 'Bad request');
    if (otherDevice(t, dev)) throw new HttpError(423, OTHER);
    const b = z.object({
      run: z.string().uuid(), rev: z.number().int().min(1).max(1e9), state: z.string().min(2).max(3 * 1024 * 1024), lic: z.string().max(40),
      sum: z.object({ week: z.number().int().min(0).max(80), weeks: z.number().int().min(1).max(80), over: z.boolean(), end: z.string().max(20), realMs: z.number().min(0).max(1e10),
        auto: z.number().int().min(0).max(80), pplActs: z.number().int().min(0).max(1e6), obj: z.number().min(0).max(1000), cash: z.number(), cash0: z.number(), coh: z.number(), coh0: z.number() }).strict()
    }).strict().parse(await H.body(req));
    if (b.run !== run.id) throw new HttpError(409, 'This save belongs to another run.');
    if (b.lic !== t.id.slice(0, 8)) throw new HttpError(403, 'This copy of the game is not yours.');
    if (run.status !== 'playing') throw new HttpError(410, DONE);
    let st; try { st = JSON.parse(b.state); } catch (e) { throw new HttpError(400, 'Bad request'); }
    if (!st || typeof st !== 'object' || st.v !== 10 || typeof st.week !== 'number') throw new HttpError(400, 'Bad request');
    const fin = b.sum.over;
    const r = await db.q("UPDATE po_runs SET state = $3, rev = $4, summary = $5, saved_at = now(), status = CASE WHEN $6 THEN 'finished' ELSE status END, finished_at = CASE WHEN $6 THEN now() ELSE finished_at END WHERE id = $1 AND tester_id = $2 AND rev < $4 AND status = 'playing' RETURNING rev, status",
      [run.id, t.id, b.state, b.rev, JSON.stringify(b.sum), fin]);
    /* a submitted run lets go of the device at once */
    await db.q('UPDATE po_testers SET device_id = $2, device_seen = CASE WHEN $3 THEN NULL ELSE now() END WHERE id = $1', [t.id, dev, Boolean(r.rows[0] && r.rows[0].status === 'finished')]);
    if (!r.rows[0]) return H.json(res, 200, { ok: true, rev: run.rev, stale: true });
    H.json(res, 200, { ok: true, rev: r.rows[0].rev, runStatus: r.rows[0].status });
  },

  async logout(req, res) {
    if (req.method !== 'POST' || !H.sameOrigin(req)) throw new HttpError(403, 'Request blocked');
    const s = await A.readTester(H.cookies(req)[A.TESTER_COOKIE]);
    const dev = deviceOf(req);
    if (s && s.sub && dev) await db.q('UPDATE po_testers SET device_seen = NULL WHERE id = $1 AND device_id = $2', [s.sub, dev]);
    H.json(res, 200, { ok: true }, [H.cookie(A.TESTER_COOKIE, '', 0)]);
  },

  /* the game itself, only for a signed-in tester, stamped with their id */
  async game(req, res) {
    const { t } = await session(req);
    H.text(res, 200, stamped('game.js', t.id.slice(0, 8), t.name), 'application/javascript; charset=utf-8');
  }
};

module.exports = H.handle(async (req, res) => {
  if (!db.configured() || !A.sessionsConfigured()) throw new HttpError(503, 'The playtest is not set up yet.');
  await noAdmin(req);
  const { r } = H.route(req);
  const fn = Object.prototype.hasOwnProperty.call(routes, r) ? routes[r] : null;
  if (!fn) throw new HttpError(404, 'Not found');
  await fn(req, res);
});
module.exports.routes = routes;
