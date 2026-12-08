'use strict';
/* The game and admin code are sent only to a signed-in person, stamped with who they are. */
const fs = require('fs');
const path = require('path');
const cache = {};
function load(name) {
  if (!cache[name] || process.env.PO_DEV === '1') cache[name] = fs.readFileSync(path.join(__dirname, '..', 'bundles', name), 'utf8');
  return cache[name];
}
/* The licence stamp: a header line, and the id written into the code where the bundle marks it, so a copy shows whose it was. */
function stamped(name, lic, who) {
  const safe = String(lic).replace(/[^A-Za-z0-9-]/g, '');
  const head = '/*! People Ops. VIATAL Co., Ltd. Licensed for playtest to ' + safe + ' (' + String(who || '').replace(/[^\p{L}\p{N} .'-]/gu, '').slice(0, 60) + '). Not for copying or sharing. */\n';
  return head + load(name).split('__PO_LIC__').join(safe);
}
module.exports = { stamped };
