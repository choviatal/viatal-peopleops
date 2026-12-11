'use strict';
/* Admin API: sign in (passcode plus authenticator, as on the viatal.co desk), testers, runs, the admin code. A tester session gets nothing here. */
const { randomUUID, randomInt } = require('crypto');
const { z } = require('zod');
const db = require('../lib/db');
const A = require('../lib/auth');
const H = require('../lib/http');
const { stamped } = require('../lib/bundle');
const { HttpError } = H;

const FAIL_MAX = 5, FAIL_MS = 15 * 60 * 1000;
const Modes = z.array(z.enum(['q', 'y', 'a'])).min(1).max(3).transform((a) => ['q', 'y', 'a'].filter((m) => a.indexOf(m) >= 0));
const Min = z.union([z.literal(20), z.literal(15)]);   /* the game's assessment lengths (E.ASSESS_MIN) */

async function locked(ip) {
  const r = await db.q("SELECT count(*)::int AS n FROM po_attempts WHERE kind = 'admin' AND ip = $1 AND at > now() - make_interval(secs => $2)", [ip, FAIL_MS / 1000]);
  return r.rows[0].n >= FAIL_MAX;
}
async function requireAdmin(req) {
  const s = await A.readAdmin(H.cookies(req)[A.ADMIN_COOKIE]);
  if (!s) throw new HttpError(401, 'Your session has ended. Please sign in again.');
  return s;
}
function write(req) { if (req.method !== 'POST' || !H.sameOrigin(req)) throw new HttpError(403, 'Request blocked'); }

async function newCode(c) {
  for (let i = 0; i < 40; i++) {
    const code = String(randomInt(0, 1000000)).padStart(6, '0');
    const r = await c.query('INSERT INTO po_codes (code) VALUES ($1) ON CONFLICT (code) DO NOTHING RETURNING code', [code]);
    if (r.rows[0]) return code;
  }
  throw new HttpError(503, 'Could not find a free code. Try again.');
}

function row(t, runs) {
  const seen = t.device_seen ? new Date(t.device_seen).getTime() : 0;
  return { id: t.id, code: t.code, note: t.note, modes: t.modes, min: t.assess_min, name: t.name, active: t.active, allowNew: t.allow_new,
    device: t.device_id ? t.device_id.slice(0, 6) : '', seen: seen || null, claimedAt: t.claimed_at, createdAt: t.created_at,
    runs: runs.map((r) => ({ id: r.id, n: r.n, mode: r.mode, min: r.assess_min, status: r.status, sum: r.summary, startedAt: r.started_at, savedAt: r.saved_at, finishedAt: r.finished_at })) };
}

const routes = {
  async login(req, res) {
    write(req);
    if (!A.adminConfigured()) throw new HttpError(503, 'Admin sign-in is not set up yet.');
    const ip = H.ip(req);
    if (await locked(ip)) { await H.wait(1500); throw new HttpError(429, 'Too many attempts. Wait 15 minutes and try again.'); }
    const b = await H.body(req);
    /* both are checked every time, so a wrong answer never shows which part was wrong */
    const passOk = A.checkPasscode(b && b.passcode);
    const codeOk = A.checkTotp(b && b.code);
    if (!passOk || !codeOk) {
      await db.q("INSERT INTO po_attempts (kind, ip) VALUES ('admin', $1)", [ip]);
      await H.wait(1200);
      throw new HttpError(401, 'Passcode or authenticator code is incorrect.');
    }
    await db.q("DELETE FROM po_attempts WHERE kind = 'admin' AND ip = $1", [ip]);
    H.json(res, 200, { ok: true }, [H.cookie(A.ADMIN_COOKIE, await A.adminToken(), A.ADMIN_SECONDS)]);
  },
  async logout(req, res) { write(req); H.json(res, 200, { ok: true }, [H.cookie(A.ADMIN_COOKIE, '', 0)]); },
  async me(req, res) { await requireAdmin(req); H.json(res, 200, { ok: true }); },
  async app(req, res) { await requireAdmin(req); H.text(res, 200, stamped('admin.js', 'admin', 'admin'), 'application/javascript; charset=utf-8'); },
  /* pitch mode: the game with a ready-made company, for showing a prospect. Admin only; it reads and writes nothing in the database. */
  async pitch(req, res) { await requireAdmin(req); H.text(res, 200, stamped('pitch.js', 'pitch', 'pitch mode'), 'application/javascript; charset=utf-8'); },

  async testers(req, res) {
    await requireAdmin(req);
    const ts = (await db.q('SELECT * FROM po_testers ORDER BY created_at DESC')).rows;
    const rs = (await db.q('SELECT id, tester_id, n, mode, assess_min, status, summary, started_at, saved_at, finished_at FROM po_runs ORDER BY n')).rows;
    const by = {}; rs.forEach((r) => { (by[r.tester_id] = by[r.tester_id] || []).push(r); });
    H.json(res, 200, { ok: true, now: Date.now(), testers: ts.map((t) => row(t, by[t.id] || [])) });
  },

  async create(req, res) {
    write(req); await requireAdmin(req);
    const b = z.object({ modes: Modes, min: Min.default(20), note: z.string().max(120).default('').transform((s) => s.replace(/[\u0000-\u001f\u007f]/g, ' ').trim()) }).strict().parse(await H.body(req));
    const t = await db.tx(async (c) => {
      const code = await newCode(c);
      return (await c.query('INSERT INTO po_testers (id, code, note, modes, assess_min) VALUES ($1, $2, $3, $4, $5) RETURNING *', [randomUUID(), code, b.note, b.modes, b.min])).rows[0];
    });
    H.json(res, 200, { ok: true, tester: row(t, []) });
  },

  async act(req, res) {
    write(req); await requireAdmin(req);
    const b = z.object({ id: z.string().uuid(), act: z.enum(['deactivate', 'reactivate', 'unlock', 'allow', 'delete', 'modes']), confirm: z.string().max(10).optional(), modes: Modes.optional(), min: Min.optional() }).strict().parse(await H.body(req));
    const t = (await db.q('SELECT * FROM po_testers WHERE id = $1', [b.id])).rows[0];
    if (!t) throw new HttpError(404, 'That tester no longer exists.');
    if (b.act === 'deactivate') await db.q('UPDATE po_testers SET active = false, device_seen = NULL WHERE id = $1', [t.id]);
    else if (b.act === 'reactivate') await db.q('UPDATE po_testers SET active = true WHERE id = $1', [t.id]);
    else if (b.act === 'unlock') await db.q('UPDATE po_testers SET device_seen = NULL WHERE id = $1', [t.id]);
    else if (b.act === 'allow') {
      const open = (await db.q("SELECT 1 FROM po_runs WHERE tester_id = $1 AND status = 'playing'", [t.id])).rows[0];
      if (open) throw new HttpError(409, 'This tester is still playing a run.');
      await db.q('UPDATE po_testers SET allow_new = true WHERE id = $1', [t.id]);
    } else if (b.act === 'modes') {
      if (!b.modes) throw new HttpError(400, 'Bad request');
      await db.q('UPDATE po_testers SET modes = $2, assess_min = coalesce($3, assess_min) WHERE id = $1', [t.id, b.modes, b.min || null]);
    } else if (b.act === 'delete') {
      if (b.confirm !== 'DELETE') throw new HttpError(400, 'Type DELETE to confirm.');
      await db.q('DELETE FROM po_testers WHERE id = $1', [t.id]);   /* its runs go with it (ON DELETE CASCADE); the code is never issued again */
    }
    H.json(res, 200, { ok: true });
  },

  async run(req, res, query) {
    await requireAdmin(req);
    const id = z.string().uuid().parse(query.get('id'));
    const r = (await db.q('SELECT r.*, t.name, t.code FROM po_runs r JOIN po_testers t ON t.id = r.tester_id WHERE r.id = $1', [id])).rows[0];
    if (!r) throw new HttpError(404, 'That run no longer exists.');
    H.json(res, 200, { ok: true, run: { id: r.id, n: r.n, mode: r.mode, min: r.assess_min, status: r.status, sum: r.summary, state: r.state, name: r.name, code: r.code } });
  }
};

module.exports = H.handle(async (req, res) => {
  if (!db.configured() || !A.sessionsConfigured()) throw new HttpError(503, 'The playtest is not set up yet.');
  const { r, query } = H.route(req);
  const fn = Object.prototype.hasOwnProperty.call(routes, r) ? routes[r] : null;
  if (!fn) throw new HttpError(404, 'Not found');
  await fn(req, res, query);
});
module.exports.routes = routes;
