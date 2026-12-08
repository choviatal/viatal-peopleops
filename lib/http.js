'use strict';
/* Small helpers shared by the two API functions. Works on Vercel and on the local dev server. */
class HttpError extends Error { constructor(status, message, extra) { super(message); this.status = status; this.extra = extra; } }

const SEC = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive'
};

function headers(res, extra) { const h = Object.assign({}, SEC, extra || {}); for (const k of Object.keys(h)) res.setHeader(k, h[k]); }

function json(res, status, body, cookies) {
  headers(res, { 'Content-Type': 'application/json; charset=utf-8' });
  if (cookies && cookies.length) res.setHeader('Set-Cookie', cookies);
  res.statusCode = status;
  res.end(JSON.stringify(body));
}

function text(res, status, body, type, cookies) {
  headers(res, { 'Content-Type': type });
  if (cookies && cookies.length) res.setHeader('Set-Cookie', cookies);
  res.statusCode = status;
  res.end(body);
}

const MAX = 3 * 1024 * 1024;
async function body(req) {
  if (req.body !== undefined && req.body !== null && !(req.body instanceof Buffer) && typeof req.body === 'object') return req.body;
  let raw = '';
  if (typeof req.body === 'string') raw = req.body;
  else if (req.body instanceof Buffer) raw = req.body.toString('utf8');
  else {
    raw = await new Promise((ok, no) => {
      const parts = []; let n = 0;
      req.on('data', (c) => { n += c.length; if (n > MAX) { no(new HttpError(413, 'Too large')); req.destroy(); } else parts.push(c); });
      req.on('end', () => ok(Buffer.concat(parts).toString('utf8')));
      req.on('error', no);
    });
  }
  if (raw.length > MAX) throw new HttpError(413, 'Too large');
  if (!raw) return {};
  try { return JSON.parse(raw); } catch (e) { throw new HttpError(400, 'Bad request'); }
}

function cookies(req) {
  const out = {}; const h = req.headers.cookie || '';
  h.split(';').forEach((p) => { const i = p.indexOf('='); if (i > 0) { const k = p.slice(0, i).trim(); try { out[k] = decodeURIComponent(p.slice(i + 1).trim()); } catch (e) { /* skip a broken cookie */ } } });
  return out;
}

function cookie(name, value, maxAge) {
  const secure = process.env.PO_INSECURE_COOKIES === '1' ? '' : '; Secure';
  return name + '=' + encodeURIComponent(value) + '; Path=/; HttpOnly; SameSite=Strict' + secure + '; Max-Age=' + maxAge;
}

/* same rule as the viatal.co desk: a write must carry an Origin header naming this host */
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return false;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  try { return new URL(origin).host === host; } catch (e) { return false; }
}

function ip(req) {
  const f = req.headers['x-forwarded-for'];
  if (f) return String(f).split(',')[0].trim().slice(0, 64);
  return String(req.headers['x-real-ip'] || (req.socket && req.socket.remoteAddress) || 'unknown').slice(0, 64);
}

function route(req) {
  const u = new URL(req.url, 'http://x');
  return { r: (u.searchParams.get('r') || u.pathname.replace(/^\/api\/(play|admin)\/?/, '')).replace(/\/+$/, ''), query: u.searchParams };
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function handle(fn) {
  return async function (req, res) {
    try { await fn(req, res); }
    catch (e) {
      if (e instanceof HttpError) return json(res, e.status, Object.assign({ ok: false, error: e.message }, e.extra || {}), e.cookies);
      if (e && e.name === 'ZodError') return json(res, 400, { ok: false, error: 'Bad request' });
      console.error('[po] server error', e && e.message);
      return json(res, 500, { ok: false, error: 'Something went wrong on the server. Try again.' });
    }
  };
}

module.exports = { HttpError, json, text, body, cookies, cookie, sameOrigin, ip, route, wait, handle };
