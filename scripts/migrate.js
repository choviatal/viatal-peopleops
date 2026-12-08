'use strict';
/* Applies db/migrations in order. Safe to run more than once. */
const db = require('../lib/db');
if (!db.configured()) { console.log('migrate: no DATABASE_URL yet, skipped (it runs on the next deploy)'); process.exit(0); }
db.migrate(console.log).then(() => db.end()).then(() => console.log('migrate: done')).catch((e) => { console.error('migrate failed:', e.message); process.exit(1); });
