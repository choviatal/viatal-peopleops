# People Ops (VIATAL)

A CEO people-management sim. One source builds three things:

| Build | Command | What it is |
|---|---|---|
| Offline v0.10 | `node build.js` | `dist/people-ops-v0.10.html`, one file, device login (4-digit codes) and device admin (PIN). Unchanged from the published v0.10. |
| Online game | `node build.js online` | `public/index.html` (sign-in only) and `bundles/game.js`, sent by `/api/play/game` after a tester signs in |
| Online admin | same command | `public/admin/` (sign-in only) and `bundles/admin.js`, sent by `/api/admin/app` after the admin signs in |

Online: Vercel (region `sin1`), Neon Postgres (Singapore), Node functions in `api/`. Migrations in `db/migrations/` run during the Vercel build (`scripts/vercel-build.js`) and once more when a server starts.

Environment (names in `.env.example`): `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_PASSCODE`, `ADMIN_TOTP_SECRET`.

Tests
- `node test/actions.js` rules; `node test/headless.js 30` bots; `python3 test/browser.py all` offline walkthrough (desktop and phone)
- `. test/online/env.sh && node test/api.js` server checks against a real Postgres (local values only)
- `. test/online/env.sh && python3 test/online.py all` online walkthrough, tester and admin, desktop and phone
