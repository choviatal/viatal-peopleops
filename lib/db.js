'use strict';
/* One small pool per server instance. Every query is parameterised. */
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

let pool = null;
let ready = null;

function connString() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
}
function configured() { return Boolean(connString()); }

function getPool() {
  if (!pool) {
    const cs = connString();
    const local = /@(localhost|127\.0\.0\.1)|host=\/|^postgres(ql)?:\/\/[^@]*@\/|\?host=\//.test(cs) || process.env.PO_DB_LOCAL === '1';
    pool = new Pool({ connectionString: cs, max: 3, idleTimeoutMillis: 10000, ssl: local ? false : { rejectUnauthorized: true } });
  }
  return pool;
}

async function migrate(log) {
  const dir = path.join(__dirname, '..', 'db', 'migrations');
  const files = fs.readdirSync(dir).filter((f) => /^\d+_.+\.sql$/.test(f)).sort();
  const c = await getPool().connect();
  try {
    for (const f of files) {
      await c.query(fs.readFileSync(path.join(dir, f), 'utf8'));
      await c.query('INSERT INTO po_migrations (name) VALUES ($1) ON CONFLICT (name) DO NOTHING', [f]);
      if (log) log('migration ' + f + ' applied');
    }
  } finally { c.release(); }
  return files;
}

/* The build applies migrations; a server instance checks once more, in case the database was attached after the build. */
function ensure() {
  if (!ready) ready = migrate().catch((e) => { ready = null; throw e; });
  return ready;
}

async function q(text, params) { await ensure(); return getPool().query(text, params); }

async function tx(fn) {
  await ensure();
  const c = await getPool().connect();
  try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; }
  catch (e) { try { await c.query('ROLLBACK'); } catch (_) { /* already gone */ } throw e; }
  finally { c.release(); }
}

async function end() { if (pool) { const p = pool; pool = null; ready = null; await p.end(); } }

module.exports = { q, tx, migrate, configured, end };
