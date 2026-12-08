'use strict';
/* Sessions and the admin check. Admin passcode and authenticator code follow the viatal.co desk (src/lib/studio/auth.ts). */
const { createHash, createHmac, timingSafeEqual } = require('crypto');
const { SignJWT, jwtVerify } = require('jose');

const TESTER_COOKIE = 'po_t';
const ADMIN_COOKIE = 'po_a';
const TESTER_SECONDS = 7 * 24 * 3600;
const ADMIN_SECONDS = 12 * 3600;
const ISS = 'viatal-peopleops';

/* SESSION_SECRET if it is set; otherwise, as on the viatal.co desk, a key made from the admin passcode and authenticator secret.
   With the second, changing either signs everyone out (testers sign in again with code and name; their runs are kept). */
function key() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return createHash('sha256').update('po-session-v1|' + s).digest();
  const p = process.env.ADMIN_PASSCODE, t = process.env.ADMIN_TOTP_SECRET;
  if (p && t) return createHash('sha256').update('po-session-v1|derived|' + p.trim() + '|' + t.trim()).digest();
  return null;
}
function adminConfigured() { return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_TOTP_SECRET && key()); }
function sessionsConfigured() { return Boolean(key()); }

async function sign(aud, claims, seconds) {
  const k = key(); if (!k) throw new Error('SESSION_SECRET is not set');
  return new SignJWT(claims).setProtectedHeader({ alg: 'HS256' }).setIssuer(ISS).setAudience(aud).setIssuedAt().setExpirationTime(Math.floor(Date.now() / 1000) + seconds).sign(k);
}
async function verify(aud, token) {
  const k = key(); if (!k || !token) return null;
  try { const { payload } = await jwtVerify(token, k, { issuer: ISS, audience: aud, algorithms: ['HS256'] }); return payload; } catch (e) { return null; }
}
const testerToken = (claims) => sign('po-tester', claims, TESTER_SECONDS);
const adminToken = () => sign('po-admin', { adm: 1 }, ADMIN_SECONDS);
const readTester = (t) => verify('po-tester', t);
const readAdmin = (t) => verify('po-admin', t);

function sha256(v) { return createHash('sha256').update(v).digest(); }
function checkPasscode(input) {
  const expected = process.env.ADMIN_PASSCODE;
  if (!expected || typeof input !== 'string') return false;
  return timingSafeEqual(sha256(input.trim()), sha256(expected.trim()));
}
function base32Decode(secret) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  const out = []; let bits = 0; let value = 0;
  for (const ch of clean) {
    value = (value << 5) | alphabet.indexOf(ch); bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 0xff); bits -= 8; value &= (1 << bits) - 1; }
  }
  return Buffer.from(out);
}
function totpAt(k, counter) {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(counter));
  const hash = createHmac('sha1', k).update(msg).digest();
  const offset = hash[hash.length - 1] & 0x0f;
  return ((hash.readUInt32BE(offset) & 0x7fffffff) % 1000000).toString().padStart(6, '0');
}
/* RFC 6238: 30-second steps, 6 digits, SHA-1, one step of clock drift either side */
function checkTotp(input, now) {
  const secret = process.env.ADMIN_TOTP_SECRET;
  if (!secret || typeof input !== 'string') return false;
  const code = input.replace(/\s/g, '');
  if (!/^\d{6}$/.test(code)) return false;
  const k = base32Decode(secret); const step = Math.floor((now || Date.now()) / 30000);
  let ok = false;
  for (const d of [-1, 0, 1]) if (timingSafeEqual(Buffer.from(totpAt(k, step + d)), Buffer.from(code))) ok = true;
  return ok;
}

module.exports = { TESTER_COOKIE, ADMIN_COOKIE, TESTER_SECONDS, ADMIN_SECONDS, adminConfigured, sessionsConfigured, testerToken, adminToken, readTester, readAdmin, checkPasscode, checkTotp, totpAt, base32Decode };
