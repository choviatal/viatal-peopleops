'use strict';
/* Vercel build: the online pages and bundles, then the database migrations. */
const { execFileSync } = require('child_process');
execFileSync(process.execPath, ['build.js', 'online'], { stdio: 'inherit', cwd: require('path').join(__dirname, '..') });
execFileSync(process.execPath, ['scripts/migrate.js'], { stdio: 'inherit', cwd: require('path').join(__dirname, '..') });
