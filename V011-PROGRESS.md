# People Ops v0.11 progress (online playtest)

Prompt: project doc claude/people-ops-vercel-deploy-prompt-v1.md, pasted 8 Dec 2026. Cho's answers 8 Dec 16:13 to 16:19.

| Item | State | Note |
|---|---|---|
| Conflicts round | done | 1 consent text (Where, How long, plus "The game is VIATAL's. Do not copy or share it."); 2 save points off for testers. Both as recommended. |
| Cho 16:13 | done | Testers: code plus name only, no authenticator. Submitted run closes the code. Statuses: Not claimed, Online now, Playing (not submitted), Submitted, Deactivated, with device and last heard. |
| Cho 16:17 | done | Anti-copy: no game code before sign-in, minified, stamped with the tester id (header, in code, in the save check, in the saved game). |
| Cho 16:19 | done | Offline v0.10 stays intact: ui-v10.js split in three (ui-v10, ui-gate10, ui-v10b) in the same order; the offline file's code matches the published v0.10 line for line. |
| Server | done | api/play.js, api/admin.js, lib/, db/migrations/001_init.sql, vercel.json (sin1, CSP, rewrites) |
| Tests | done | test/api.js 96 checks on Postgres 16; test/online.py desk and phone; offline gate unchanged |

Rulings
- Ruling: one SESSION_SECRET signs both sessions (different audiences); the desk derives its key from the passcode, but here changing the passcode must not sign testers out. Cost if wrong: none.
- Ruling: lock counters are per connection (IP), as on the desk; a global lock would let anyone lock Cho out. Cost if wrong: a guesser using many addresses gets more tries.
- Ruling: a submitted run, Deactivate and sign-out let go of the device at once. Cost if wrong: none.
- Ruling: Assessment lengths offered are the game's own (20 or 15 minutes). Cost if wrong: none.
- Ruling: the report on the admin page is checked against the tester's by data and words; chart drawing sizes follow the page width. Cost if wrong: none.
- Ruling: the admin browser cannot play: play APIs refuse any request carrying a valid admin cookie. Cost if wrong: Cho plays from another browser or his phone.
- Ruling: consent "How long" says "until VIATAL deletes it" (not "the admin"), to keep the admin page unnamed on the tester page.
- Ruling: SESSION_SECRET is optional. The Vercel connector may not create env vars (403), so without it the key is made from ADMIN_PASSCODE and ADMIN_TOTP_SECRET, as on the desk. Cost: changing either signs everyone out; runs are kept.
